// Shared HTTP helpers: honest statuses, caller identity, safe table reads.

import { timingSafeEqual } from "node:crypto";
import type { Context } from "hono";
import { authProvider } from "./providers/index.js";
import { env } from "./env.js";
import { query } from "./db.js";
import { CAPABILITIES, type ImplStatus } from "./status.js";
import { resolveIdentity, type AuthSource, type Identity } from "./auth/identity.js";
import {
  bootstrapAlreadyUsed,
  connectionAddresses,
  ownerIpEntriesForDecision,
  recordApprovalAttempt,
} from "./owner-ip.js";
import { canBootstrapOwnerIp, evaluateOwnerApproval } from "./owner-ip-network.js";

export type Caller = { id: string; email: string | null; authSource: AuthSource };

/** Minimum length for the bootstrap owner credential. Shorter = refused. */
const MIN_BOOTSTRAP_LENGTH = 32;

/**
 * Stable identifier for the bootstrap owner. Audit, change and approval rows
 * store actors as UUIDs, so the bootstrap identity needs a real UUID rather than
 * a label; this one is reserved and never issued to a human account.
 */
export const BOOTSTRAP_OWNER_ID = "00000000-0000-4000-8000-000000000001";

function constantTimeMatch(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

/**
 * Bootstrap owner credential: a temporary, server-configured way for the owner
 * to authorize Builder work while the independent identity system does not yet
 * exist. It fails closed — no configured token, no configured owner email, or a
 * token under 32 characters means no bootstrap identity at all. Nothing about
 * the token is echoed back or logged.
 */
function bootstrapOwner(token: string): Caller | null {
  const expected = env.ownerBootstrapToken;
  if (!expected || !env.ownerEmail) return null;
  if (expected.length < MIN_BOOTSTRAP_LENGTH) {
    console.error(
      JSON.stringify({
        level: "error",
        message: "bootstrap_owner_token_rejected",
        detail: `APEX_OWNER_BOOTSTRAP_TOKEN must be at least ${MIN_BOOTSTRAP_LENGTH} characters; bootstrap auth is disabled.`,
      }),
    );
    return null;
  }
  if (!constantTimeMatch(token, expected)) return null;
  return { id: BOOTSTRAP_OWNER_ID, email: env.ownerEmail, authSource: "bootstrap_token" };
}

export async function caller(c: Context): Promise<Caller | null> {
  const header = c.req.header("authorization") ?? "";
  const token = header.toLowerCase().startsWith("bearer ") ? header.slice(7) : "";
  if (!token) return null;
  const bootstrap = bootstrapOwner(token);
  if (bootstrap) return bootstrap;
  // Existing Apex login: the session access token is validated by AuthProvider
  // against the configured issuer. An expired or forged token returns null.
  const verified = await authProvider().verify(token);
  return verified ? { ...verified, authSource: "apex_session" } : null;
}

export async function requireCaller(c: Context): Promise<Caller> {
  const user = await caller(c);
  if (!user) {
    throw new HttpError(401, "Unauthorized", "A valid bearer token is required.");
  }
  return user;
}

/** Verified caller plus the authorization Builder actually enforces. */
export async function requireIdentity(c: Context): Promise<Identity> {
  const user = await requireCaller(c);
  return resolveIdentity(user.id, user.email, user.authSource);
}

/**
 * Approval gate shared by Core approval endpoints. Unlike read-only owner routes,
 * approvals require the existing authenticated Apex owner session plus a trusted
 * source IP. The bootstrap credential is intentionally insufficient.
 */
export async function requireOwnerApproval(
  c: Context,
  actionId: string,
  options: { allowLocalBootstrap?: boolean } = {},
): Promise<Identity> {
  const user = await caller(c).catch(() => null);
  let identity: Identity | null = null;
  if (user) {
    identity = await resolveIdentity(user.id, user.email, user.authSource).catch(() => null);
  }
  const { peerIp, sourceIp } = connectionAddresses(c);
  let decision = evaluateOwnerApproval(identity, sourceIp, []);

  try {
    if (identity?.owner && identity.auth_source === "apex_session") {
      const entries = await ownerIpEntriesForDecision(identity.user_id);
      decision = evaluateOwnerApproval(identity, sourceIp, entries);
      if (!decision.allowed && options.allowLocalBootstrap) {
        const bootstrapUsed = await bootstrapAlreadyUsed(identity.user_id);
        if (canBootstrapOwnerIp({
          authenticated: identity.authenticated,
          owner: identity.owner,
          authSource: identity.auth_source,
          peerIp,
          sourceIp,
          allowlistEmpty: entries.length === 0,
          bootstrapUsed,
        })) {
          decision = { allowed: true, reason: "initial_local_bootstrap" };
        }
      }
    }
    await recordApprovalAttempt({ identity, sourceIp, actionId, allowed: decision.allowed, reason: decision.reason });
  } catch (error) {
    console.error(JSON.stringify({ at: new Date().toISOString(), level: "error", message: "owner_approval_audit_failed", action_id: actionId, detail: error instanceof Error ? error.message : String(error) }));
    throw new HttpError(503, "approval_audit_unavailable", "Core could not safely record this approval attempt, so no approval was accepted.");
  }

  if (!identity) throw new HttpError(401, "Unauthorized", "A valid owner session is required.");
  if (!identity.owner || identity.auth_source !== "apex_session") {
    throw new HttpError(403, "owner_session_required", "This approval requires an authenticated owner session.");
  }
  if (!decision.allowed) {
    const detail = decision.reason === "allowlist_empty"
      ? "No trusted network is enrolled. Use the one-time local Core bootstrap first; no action was taken."
      : decision.reason === "source_ip_unavailable"
        ? "Core could not verify your network address; no approval was accepted."
        : "You're on a new network. Approve it from a trusted network or re-enroll; no action was taken.";
    throw new HttpError(403, "owner_approval_denied", detail);
  }
  return identity;
}

/**
 * Owner gate for privileged Builder actions. Authorization is decided here,
 * server-side, from the verified credential and authoritative role data. The
 * console can only display the outcome.
 */
export async function requireOwnerIdentity(c: Context, action: string): Promise<Identity> {
  const identity = await requireIdentity(c);
  if (!identity.owner || identity.builder_approval !== "allowed") {
    throw new HttpError(403, "owner_only", `${action} requires a verified owner. ${identity.detail}`);
  }
  return identity;
}

export class HttpError extends Error {
  status: number;
  detail: string;
  constructor(status: number, message: string, detail = "") {
    super(message);
    this.detail = detail;
    this.status = status;
  }
}

/** 501 response that names the real state instead of faking a result. */
export function notImplemented(c: Context, group: string) {
  const entry = CAPABILITIES.find((g) => g.group === group);
  const status: ImplStatus = entry?.status ?? "NOT_IMPLEMENTED";
  return c.json(
    {
      error: "not_implemented",
      group,
      status,
      note: entry?.note ?? "This endpoint has not been built.",
      guidance: "Do not treat this response as data. Nothing was created, sent or changed.",
    },
    501,
  );
}

const IDENT = /^[a-z_][a-z0-9_]*$/;

/**
 * Paged read of a whitelisted table. Identifiers are validated rather than
 * interpolated blindly, and the order column is probed so a missing
 * created_at degrades instead of throwing.
 */
export async function listTable(
  table: string,
  opts: { limit?: number; offset?: number; where?: string; params?: unknown[]; orderBy?: string } = {},
) {
  if (!IDENT.test(table)) throw new HttpError(400, "Invalid table");
  const limit = Math.min(Math.max(opts.limit ?? 50, 1), 200);
  const offset = Math.max(opts.offset ?? 0, 0);
  const params = [...(opts.params ?? []), limit, offset];
  const orderCol = opts.orderBy ?? (await hasColumn(table, "created_at") ? "created_at" : null);
  const order = orderCol && IDENT.test(orderCol) ? `order by ${orderCol} desc nulls last` : "";
  const where = opts.where ? `where ${opts.where}` : "";
  const rows = await query(
    `select * from public.${table} ${where} ${order} limit $${params.length - 1} offset $${params.length}`,
    params,
  );
  return { rows, limit, offset, count: rows.length };
}

const columnCache = new Map<string, boolean>();

export async function hasColumn(table: string, column: string): Promise<boolean> {
  const key = `${table}.${column}`;
  const cached = columnCache.get(key);
  if (cached !== undefined) return cached;
  const rows = await query<{ exists: boolean }>(
    `select exists (
       select 1 from information_schema.columns
       where table_schema = 'public' and table_name = $1 and column_name = $2
     ) as exists`,
    [table, column],
  );
  const exists = Boolean(rows[0]?.exists);
  columnCache.set(key, exists);
  return exists;
}
