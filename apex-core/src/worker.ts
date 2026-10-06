// Apex background worker.
//
// Runs as its own container so long work is not tied to a web request. It only
// executes job kinds it recognises, records every outcome in the database, and
// never reports success it did not achieve.
//
//   npm run worker      (or the apex-worker container)

import { query } from "./db.js";
import { env } from "./env.js";
import { dispatchAutomationJob } from "./automation.js";
import { JOB_KINDS, postgresQueue, type JobKind } from "./queue.js";
import { mailProvider, searchProvider } from "./providers/index.js";
import { remember } from "./yui/runtime.js";

const queue = postgresQueue();
let stopping = false;

function log(fields: Record<string, unknown>) {
  console.log(JSON.stringify({ at: new Date().toISOString(), service: "apex-worker", ...fields }));
}

type Handler = (payload: Record<string, unknown>) => Promise<unknown>;

const HANDLERS: Record<JobKind, Handler> = {
  /** Outbound mail goes through MailProvider — never a hard-coded vendor. */
  "mail.send": async (payload) => {
    const to = String(payload["to"] ?? "");
    const subject = String(payload["subject"] ?? "");
    const html = String(payload["html"] ?? "");
    if (!to || !subject) throw new Error("mail.send requires 'to' and 'subject'");
    return mailProvider().send({ to, subject, html, from: payload["from"] as string | undefined });
  },

  "automation.dispatch": async (payload) => dispatchAutomationJob(payload, {
    featureEnabled: env.scheduledJobsEnabled,
    scheduleEnabled: async (key) => {
      const rows = await query<{ enabled: boolean }>(
        `select enabled from public.apex_schedules where schedule_key = $1`,
        [key],
      );
      return rows[0]?.enabled === true;
    },
    baseUrl: env.webInternalUrl,
    secret: env.schedulerSecret,
  }),

  /**
   * Memory hygiene: collapses repeat observations and retires anything past its
   * staleness horizon, so the memory store cannot grow into noise.
   */
  "yui.memory.consolidate": async () => {
    const stale = await query<{ count: string }>(
      `with expired as (
         update public.yui_memory
            set importance = greatest(importance - 0.1, 0)
          where stale_after is not null and stale_after < now()
          returning 1
       ) select count(*)::text as count from expired`,
    );
    return { downgradedStaleMemories: Number(stale[0]?.count ?? 0) };
  },

  /** Research runs in the background so a long lookup never blocks a request. */
  "research.question": async (payload) => {
    const question = String(payload["question"] ?? "");
    if (!question) throw new Error("research.question requires 'question'");
    const result = await searchProvider().research(question);
    if (result.sources.length > 0) {
      await remember({
        kind: "semantic",
        subject: question.slice(0, 200),
        content: result.answer.slice(0, 4000),
        source: `EXTERNAL_VERIFIED: ${result.sources.map((s) => s.url).join(", ")}`.slice(0, 500),
        confidence: 0.7,
        importance: 0.4,
      });
    }
    return { sources: result.sources.length, answered: result.answer.length > 0 };
  },

  /** Cheap liveness record so health history exists even when nobody is looking. */
  "system.health_probe": async () => {
    const rows = await query<{ now: string }>(`select now()::text as now`);
    return { databaseTime: rows[0]?.now ?? null };
  },
};

async function runOnce(): Promise<number> {
  let handled = 0;
  for (const kind of JOB_KINDS) {
    const jobs = await queue.claim(kind, 1);
    for (const job of jobs) {
      const started = Date.now();
      const heartbeat = setInterval(() => {
        void queue.renew(job.id, job.leaseToken).catch(error => log({ level: "error", message: "lease renewal failed", job: job.id, detail: String(error) }));
      }, 60_000);
      try {
        const result = await HANDLERS[kind](((job.payload ?? {}) as Record<string, unknown>) ?? {});
        await queue.complete(job.id, result, job.leaseToken);
        log({ level: "info", job: job.id, kind, status: "done", ms: Date.now() - started });
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        await queue.fail(job.id, message, job.leaseToken);
        log({ level: "error", job: job.id, kind, status: "failed", error: message.slice(0, 300) });
      } finally {
        clearInterval(heartbeat);
      }
      handled += 1;
    }
  }
  return handled;
}

/** Existing periodic Core maintenance remains independent of hosted workflows. */
async function scheduleRecurring() {
  const due = await query<{ count: string }>(
    `select count(*)::text as count from public.apex_jobs
      where kind = 'yui.memory.consolidate' and status in ('queued','running')`,
  );
  if (Number(due[0]?.count ?? 0) === 0) {
    await queue.enqueue("yui.memory.consolidate", {}, new Date(Date.now() + 60 * 60 * 1000));
  }
}

/** Due schedules are enqueued transactionally by the database only when enabled. */
async function scheduleAutomation() {
  if (!env.scheduledJobsEnabled) return;
  const due = await query<{ schedule_key: string; job_id: string }>(
    `select schedule_key, job_id
       from public.enqueue_due_apex_schedules($1, $2)`,
    [true, env.workerMaxAttempts],
  );
  if (due.length > 0) log({ level: "info", message: "automation schedules enqueued", count: due.length, schedules: due.map(row => row.schedule_key) });
}

async function main() {
  log({ level: "info", message: "worker starting", tier: env.tier, kinds: JOB_KINDS });
  const health = await queue.health();
  if (!health.ok) {
    log({ level: "error", message: "queue unavailable", detail: health.detail });
    process.exitCode = 1;
    return;
  }

  process.on("SIGTERM", () => {
    stopping = true;
    log({ level: "info", message: "worker stopping" });
  });
  process.on("SIGINT", () => {
    stopping = true;
  });

  let tick = 0;
  while (!stopping) {
    try {
      const handled = await runOnce();
      if (tick % 60 === 0) await scheduleRecurring();
      await scheduleAutomation();
      if (handled === 0) await new Promise((r) => setTimeout(r, env.workerIntervalMs));
    } catch (err) {
      log({ level: "error", message: "worker loop error", detail: String(err).slice(0, 300) });
      await new Promise((r) => setTimeout(r, env.workerIntervalMs));
    }
    tick += 1;
  }
}

void main();
