import { getConnInfo } from "@hono/node-server/conninfo";
import type { Context } from "hono";

import { query, one } from "./db.js";
import { env } from "./env.js";
import { isLoopbackAddress, ipAddressCidr, normalizeIpAddress, resolveClientIp, type IpAllowlistEntry } from "./owner-ip-network.js";
import type { Identity } from "./auth/identity.js";

export type OwnerIpEntry = {
  id: string;
  owner_id: string;
  network_cidr: string;
  label: string;
  created_at: string;
  expires_at: string | null;
};

export type EnrollmentRequest = {
  id: string;
  owner_id: string;
  detected_ip: string;
  network_cidr: string;
  label: string;
  expires_at: string | null;
  status: "PENDING" | "APPROVED" | "REJECTED";
  created_at: string;
};

export function connectionAddresses(c: Context): { peerIp: string; sourceIp: string } {
  let rawPeer = "";
  try {
    rawPeer = getConnInfo(c).remote.address ?? "";
  } catch {
    // Non-Node test adapters and runtimes without socket metadata fail closed.
  }
  const peerIp = normalizeIpAddress(rawPeer);
  return {
    peerIp,
    sourceIp: resolveClientIp(peerIp, c.req.header("cf-connecting-ip"), env.trustedTunnelProxyCidrs),
  };
}

export { isLoopbackAddress, ipAddressCidr };

export async function listOwnerIpEntries(ownerId: string): Promise<OwnerIpEntry[]> {
  return query<OwnerIpEntry>(
    `select id::text, owner_id::text, network_cidr::text, label, created_at::text, expires_at::text
       from public.apex_owner_ip_allowlist
      where owner_id = $1
      order by created_at desc`,
    [ownerId],
  );
}

export async function ownerIpEntriesForDecision(ownerId: string): Promise<IpAllowlistEntry[]> {
  const rows = await query<{ network: string; expires_at: string | null }>(
    `select network_cidr::text as network, expires_at::text
       from public.apex_owner_ip_allowlist where owner_id = $1`,
    [ownerId],
  );
  return rows;
}

export async function bootstrapAlreadyUsed(ownerId: string): Promise<boolean> {
  const row = await one<{ used: boolean }>(
    `select exists(select 1 from public.apex_owner_ip_bootstrap where owner_id = $1) as used`,
    [ownerId],
  );
  return Boolean(row?.used);
}

export async function recordApprovalAttempt(input: {
  identity: Identity | null;
  sourceIp: string;
  actionId: string;
  allowed: boolean;
  reason: string;
}): Promise<void> {
  const identity = input.identity;
  const details = {
    identity: identity
      ? { user_id: identity.user_id, email: identity.email, role: identity.role, auth_source: identity.auth_source }
      : null,
    source_ip: input.sourceIp || null,
    allowed: input.allowed,
    reason: input.reason,
    action_id: input.actionId,
  };
  await query(
    `insert into public.apex_audit_events
       (actor_id, actor_kind, action, target, permission_level, outcome, detail)
     values ($1, 'user', 'owner.approval.attempt', $2, 'OWNER_ONLY', $3, $4::jsonb)`,
    [identity?.user_id ?? null, input.actionId, input.allowed ? "ok" : "denied", JSON.stringify(details)],
  );
}

export async function createEnrollmentRequest(input: {
  ownerId: string;
  detectedIp: string;
  networkCidr: string;
  label: string;
  expiresAt: string | null;
  identity: Identity;
}): Promise<EnrollmentRequest> {
  const row = await one<EnrollmentRequest>(
    `insert into public.apex_owner_ip_enrollment_requests
       (owner_id, detected_ip, network_cidr, label, expires_at)
     values ($1, $2::inet, $3::cidr, $4, $5::timestamptz)
     returning id::text, owner_id::text, detected_ip::text, network_cidr::text, label,
               expires_at::text, status, created_at::text`,
    [input.ownerId, input.detectedIp, input.networkCidr, input.label, input.expiresAt],
  );
  if (!row) throw new Error("network enrollment request was not stored");
  await query(
    `insert into public.apex_audit_events
       (actor_id, actor_kind, action, target, permission_level, outcome, detail)
     values ($1, 'user', 'owner.ip.enrollment.requested', $2, 'OWNER_ONLY', 'ok', $3::jsonb)`,
    [
      input.ownerId,
      row.id,
      JSON.stringify({ identity: { user_id: input.identity.user_id, auth_source: input.identity.auth_source }, source_ip: input.detectedIp, network_cidr: input.networkCidr, action_id: row.id }),
    ],
  );
  return row;
}

export async function bootstrapOwnerIp(input: {
  ownerId: string;
  sourceIp: string;
  label: string;
  identity: Identity;
  actionId: string;
}): Promise<{ allowed: boolean; reason: string; entry_id: string | null }> {
  const row = await one<{ allowed: boolean; reason: string; entry_id: string | null }>(
    `select allowed, reason, entry_id::text from public.apex_owner_ip_bootstrap($1, $2::inet, $3, $4::jsonb, $5)`,
    [
      input.ownerId,
      input.sourceIp,
      input.label,
      JSON.stringify({ user_id: input.identity.user_id, email: input.identity.email, role: input.identity.role, auth_source: input.identity.auth_source }),
      input.actionId,
    ],
  );
  return row ?? { allowed: false, reason: "bootstrap_failed", entry_id: null };
}

export async function approveEnrollmentRequest(input: {
  ownerId: string;
  requestId: string;
  sourceIp: string;
  identity: Identity;
  actionId: string;
}): Promise<{ allowed: boolean; reason: string; entry_id: string | null }> {
  const row = await one<{ allowed: boolean; reason: string; entry_id: string | null }>(
    `select allowed, reason, entry_id::text from public.apex_owner_ip_approve_request($1, $2, $3::inet, $4, $5::jsonb, $6)`,
    [
      input.ownerId,
      input.requestId,
      input.sourceIp,
      input.identity.user_id,
      JSON.stringify({ user_id: input.identity.user_id, email: input.identity.email, role: input.identity.role, auth_source: input.identity.auth_source }),
      input.actionId,
    ],
  );
  return row ?? { allowed: false, reason: "approval_failed", entry_id: null };
}

export async function revokeOwnerIpEntry(ownerId: string, entryId: string): Promise<boolean> {
  const row = await one<{ id: string }>(
    `delete from public.apex_owner_ip_allowlist where owner_id = $1 and id = $2 returning id::text`,
    [ownerId, entryId],
  );
  return Boolean(row);
}
