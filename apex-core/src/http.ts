// Shared HTTP helpers: honest statuses, caller identity, safe table reads.

import { timingSafeEqual } from "node:crypto";
import type { Context } from "hono";
import { authProvider } from "./providers/index.js";
import { env } from "./env.js";
import { query } from "./db.js";
import { CAPABILITIES, type ImplStatus } from "./status.js";

export type Caller = { id: string; email: string | null };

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
  return { id: BOOTSTRAP_OWNER_ID, email: env.ownerEmail };
}

export async function caller(c: Context): Promise<Caller | null> {
  const header = c.req.header("authorization") ?? "";
  const token = header.toLowerCase().startsWith("bearer ") ? header.slice(7) : "";
  if (!token) return null;
  const bootstrap = bootstrapOwner(token);
  if (bootstrap) return bootstrap;
  return authProvider().verify(token);
}

export async function requireCaller(c: Context): Promise<Caller> {
  const user = await caller(c);
  if (!user) {
    throw new HttpError(401, "Unauthorized", "A valid bearer token is required.");
  }
  return user;
}

export class HttpError extends Error {
  status: number;
  detail: string;
  constructor(status: number, message: string, detail = "") {
    super(message);
    this.status = status;
    this.detail = detail;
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
