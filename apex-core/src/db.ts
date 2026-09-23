// DatabaseProvider: direct Postgres.
//
// This is the single most important piece of independence work. Every read in
// this service goes through here, so moving the database to a machine we own is
// a connection-string change rather than a rewrite.

import { Pool } from "pg";
import { requireDatabaseUrl } from "./env.js";

let pool: Pool | undefined;

export function getPool(): Pool {
  if (!pool) {
    pool = new Pool({
      connectionString: requireDatabaseUrl(),
      max: Number(process.env["APEX_DB_POOL_MAX"] ?? 10),
      ssl: process.env["APEX_DB_SSL"] === "disable" ? undefined : { rejectUnauthorized: false },
    });
  }
  return pool;
}

export async function query<T = Record<string, unknown>>(
  sql: string,
  params: unknown[] = [],
): Promise<T[]> {
  const result = await getPool().query(sql, params as never[]);
  return result.rows as T[];
}

export async function one<T = Record<string, unknown>>(
  sql: string,
  params: unknown[] = [],
): Promise<T | null> {
  const rows = await query<T>(sql, params);
  return rows[0] ?? null;
}

export async function databaseHealth(): Promise<{ ok: boolean; detail: string; latencyMs?: number }> {
  if (!process.env["DATABASE_URL"]) {
    return { ok: false, detail: "DATABASE_URL is not set" };
  }
  const started = Date.now();
  try {
    await query("select 1 as ok");
    return { ok: true, detail: "reachable", latencyMs: Date.now() - started };
  } catch (err) {
    return { ok: false, detail: err instanceof Error ? err.message : String(err) };
  }
}
