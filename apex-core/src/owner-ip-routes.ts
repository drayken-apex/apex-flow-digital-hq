import { Hono } from "hono";

import { HttpError, requireOwnerApproval, requireOwnerIdentity } from "./http.js";
import {
  approveEnrollmentRequest,
  bootstrapOwnerIp,
  connectionAddresses,
  createEnrollmentRequest,
  ipAddressCidr,
  isLoopbackAddress,
  listOwnerIpEntries,
  revokeOwnerIpEntry,
  type EnrollmentRequest,
} from "./owner-ip.js";
import { ipMatchesCidr, isValidCidr } from "./owner-ip-network.js";
import { query } from "./db.js";

export const ownerIpRouter = new Hono();

function validLabel(value: unknown): string {
  if (typeof value !== "string" || !value.trim() || value.trim().length > 80) {
    throw new HttpError(400, "invalid_network_label", "A label between 1 and 80 characters is required.");
  }
  return value.trim();
}

function validExpiry(value: unknown): string | null {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T.+(?:Z|[+-]\d{2}:\d{2})$/.test(value)) {
    throw new HttpError(400, "invalid_expiry", "expiresAt must be a timezone-aware ISO-8601 timestamp.");
  }
  const parsed = new Date(value);
  if (!Number.isFinite(parsed.getTime()) || parsed.getTime() <= Date.now()) {
    throw new HttpError(400, "invalid_expiry", "expiresAt must be a future ISO-8601 timestamp.");
  }
  return parsed.toISOString();
}

ownerIpRouter.get("/yui/owner/trusted-networks", async (c) => {
  const identity = await requireOwnerIdentity(c, "Read owner network allowlist");
  const { sourceIp } = connectionAddresses(c);
  const [entries, requests] = await Promise.all([
    listOwnerIpEntries(identity.user_id),
    query<EnrollmentRequest>(
      `select id::text, owner_id::text, detected_ip::text, network_cidr::text, label,
              expires_at::text, status, created_at::text
         from public.apex_owner_ip_enrollment_requests
        where owner_id = $1 and status = 'PENDING'
        order by created_at desc limit 50`,
      [identity.user_id],
    ),
  ]);
  return c.json({ detectedIp: sourceIp || null, entries, pendingRequests: requests });
});

/** Preview is read-only: the owner sees the resolved address before requesting trust. */
ownerIpRouter.get("/yui/owner/trusted-networks/preview", async (c) => {
  await requireOwnerIdentity(c, "Preview owner network enrollment");
  const { peerIp, sourceIp } = connectionAddresses(c);
  return c.json({
    detectedIp: sourceIp || null,
    defaultNetwork: sourceIp ? ipAddressCidr(sourceIp) : null,
    localBootstrapAvailable: Boolean(sourceIp && sourceIp === peerIp && isLoopbackAddress(peerIp)),
  });
});

/** The only empty-allowlist exception: seed the Core host loopback, once, from that host. */
ownerIpRouter.post("/yui/owner/trusted-networks/bootstrap", async (c) => {
  const identity = await requireOwnerApproval(c, "owner-ip.bootstrap:first-entry", { allowLocalBootstrap: true });
  const { peerIp } = connectionAddresses(c);
  if (!isLoopbackAddress(peerIp)) {
    throw new HttpError(403, "local_bootstrap_only", "The first trusted network can only be enrolled from 127.0.0.1 or localhost on the Core host.");
  }
  const body = (await c.req.json().catch(() => ({}))) as { label?: unknown };
  const result = await bootstrapOwnerIp({
    ownerId: identity.user_id,
    sourceIp: peerIp,
    label: typeof body.label === "string" && body.label.trim() ? body.label.trim().slice(0, 80) : "Core host bootstrap",
    identity,
    actionId: "owner-ip.bootstrap:first-entry",
  });
  if (!result.allowed) throw new HttpError(409, "bootstrap_not_available", "The one-time local bootstrap has already been used or the allowlist is no longer empty.");
  return c.json({ bootstrapped: true, entryId: result.entry_id, sourceIp: peerIp });
});

/** Requesting trust only stages the candidate; it never mutates the allowlist. */
ownerIpRouter.post("/yui/owner/trusted-networks/requests", async (c) => {
  const identity = await requireOwnerIdentity(c, "Request trusted network enrollment");
  const { sourceIp } = connectionAddresses(c);
  if (!sourceIp) throw new HttpError(403, "source_ip_unavailable", "Core could not detect your network address, so no request was created.");
  const body = (await c.req.json().catch(() => ({}))) as { label?: unknown; network?: unknown; expiresAt?: unknown };
  const label = validLabel(body.label);
  const network = body.network === undefined || body.network === null || body.network === ""
    ? ipAddressCidr(sourceIp)
    : typeof body.network === "string" ? body.network.trim() : "";
  if (!network || !isValidCidr(network) || !ipMatchesCidr(sourceIp, network)) {
    throw new HttpError(400, "invalid_network", "The requested IPv4/IPv6 address or CIDR must be canonical and include the detected source IP.");
  }
  const request = await createEnrollmentRequest({
    ownerId: identity.user_id,
    detectedIp: sourceIp,
    networkCidr: network,
    label,
    expiresAt: validExpiry(body.expiresAt),
    identity,
  });
  return c.json({ request, detectedIp: sourceIp, requiresApprovalFromTrustedIp: true }, 201);
});

ownerIpRouter.post("/yui/owner/trusted-networks/requests/:id/approve", async (c) => {
  const requestId = c.req.param("id");
  const actionId = `owner-ip.enrollment:${requestId}`;
  const identity = await requireOwnerApproval(c, actionId);
  const { sourceIp } = connectionAddresses(c);
  const result = await approveEnrollmentRequest({
    ownerId: identity.user_id,
    requestId,
    sourceIp,
    identity,
    actionId,
  });
  if (!result.allowed) {
    throw new HttpError(403, "network_enrollment_denied", "You're on a new network. Approve this request from an already-trusted network; no allowlist change was made.");
  }
  return c.json({ approved: true, entryId: result.entry_id, requestId });
});

ownerIpRouter.delete("/yui/owner/trusted-networks/:entryId", async (c) => {
  const entryId = c.req.param("entryId");
  const identity = await requireOwnerApproval(c, `owner-ip.revoke:${entryId}`);
  const removed = await revokeOwnerIpEntry(identity.user_id, entryId);
  if (!removed) throw new HttpError(404, "network_entry_not_found", "No matching owner network entry was removed.");
  await query(
    `insert into public.apex_audit_events
       (actor_id, actor_kind, action, target, permission_level, outcome, detail)
     values ($1, 'user', 'owner.ip.entry.revoked', $2, 'OWNER_ONLY', 'ok', $3::jsonb)`,
    [identity.user_id, entryId, JSON.stringify({ source_ip: connectionAddresses(c).sourceIp, action_id: `owner-ip.revoke:${entryId}` })],
  );
  return c.json({ revoked: true, entryId });
});
