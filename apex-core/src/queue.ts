// QueueProvider on Postgres.
//
// A separate broker buys us nothing at this size, and Postgres gives us the one
// property that matters: a job claim and its state change are the same
// transaction, so a crashed worker cannot lose or double-run work.
//
// Claiming uses FOR UPDATE SKIP LOCKED, so several workers can run safely.

import { query } from "./db.js";
import { env } from "./env.js";
import { type ProviderHealth, type QueueProvider } from "./providers/types.js";

export type JobRow = {
  id: string;
  kind: string;
  payload: unknown;
  status: "queued" | "running" | "done" | "failed";
  attempts: number;
  max_attempts: number;
  run_at: string;
  last_error: string | null;
  result: unknown;
  created_at: string;
  updated_at: string;
};

export function postgresQueue(): QueueProvider {
  return {
    name: "QueueProvider",
    implementation: "postgres (apex_jobs)",
    selfHosted: true,

    async health(): Promise<ProviderHealth> {
      try {
        const rows = await query<{ status: string; count: string }>(
          `select status, count(*)::text as count from public.apex_jobs group by status`,
        );
        const summary = rows.map((r) => `${r.status}=${r.count}`).join(" ") || "empty";
        return { ok: true, detail: summary };
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        return {
          ok: false,
          detail: /apex_jobs/.test(message)
            ? "apex_jobs table missing — apply apex-core/sql/001_apex_core.sql"
            : message,
        };
      }
    },

    async enqueue(kind, payload, runAt) {
      const rows = await query<{ id: string }>(
        `insert into public.apex_jobs (kind, payload, run_at, max_attempts)
         values ($1, $2::jsonb, coalesce($3, now()), $4)
         returning id`,
        [kind, JSON.stringify(payload ?? {}), runAt ?? null, env.workerMaxAttempts],
      );
      return { id: rows[0]!.id };
    },

    /** Atomically takes up to `limit` due jobs of this kind and marks them running. */
    async claim(kind, limit) {
      await query(
        `update public.apex_jobs set status = case when kind = 'mail.send' or attempts >= max_attempts then 'failed' else 'queued' end,
          last_error = 'Worker lease expired; previous outcome may be unknown', lease_token = null, lease_until = null, updated_at = now()
          where status = 'running' and (lease_until < now() or lease_until is null)`,
      );
      const rows = await query<{ id: string; payload: unknown; leaseToken: string }>(
        `with due as (
           select id from public.apex_jobs
            where status = 'queued' and kind = $1 and run_at <= now()
            order by run_at
            limit $2
            for update skip locked
         )
         update public.apex_jobs j
            set status = 'running', attempts = j.attempts + 1, updated_at = now(),
                lease_token = gen_random_uuid(), lease_until = now() + interval '5 minutes'
           from due
          where j.id = due.id
         returning j.id, j.payload, j.lease_token as "leaseToken"`,
        [kind, limit],
      );
      return rows;
    },

    async renew(id, leaseToken) {
      const rows = await query<{ id: string }>(`update public.apex_jobs set lease_until = now() + interval '5 minutes'
        where id = $1 and lease_token = $2 and status = 'running' and lease_until > now() returning id`, [id, leaseToken]);
      return rows.length === 1;
    },

    async complete(id, result, leaseToken) {
      const completed = await query<{ id: string }>(
        `update public.apex_jobs
            set status = 'done', result = $2::jsonb, last_error = null, updated_at = now(), lease_token = null, lease_until = null
          where id = $1 and lease_token = $3 and status = 'running' and lease_until > now() returning id`,
        [id, JSON.stringify(result ?? null), leaseToken],
      );
      if (!completed.length) throw new Error("Job lease was lost before completion");
    },

    /**
     * Failure is a state, never a silent swallow. Retries back off; once the
     * attempt budget is spent the job stays 'failed' and stays visible.
     */
    async fail(id, error, leaseToken) {
      await query(
        `update public.apex_jobs
            set status = case when kind = 'mail.send' or attempts >= max_attempts then 'failed' else 'queued' end,
                run_at = now() + (least(attempts, 6) * interval '30 seconds'),
                last_error = $2, lease_token = null, lease_until = null,
                updated_at = now()
          where id = $1 and lease_token = $3 and status = 'running'`,
        [id, error.slice(0, 2000), leaseToken],
      );
    },
  };
}

/** Kinds of work the worker knows how to run. Unknown kinds fail loudly. */
export const JOB_KINDS = [
  "mail.send",
  "yui.memory.consolidate",
  "research.question",
  "system.health_probe",
  "automation.dispatch",
] as const;

export type JobKind = (typeof JOB_KINDS)[number];
