import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

 test("Postgres leases recover interrupted jobs and fence stale workers; memories stay isolated", async () => {
  // Execute production SQL against embedded PostgreSQL, without any live data.
  const db = new PGlite();
  process.env.DATABASE_URL = "postgres://unused/isolated_test";
  const { getPool } = await import("../src/db.js");
  const pool = getPool();
  const original = pool.query;
  pool.query = ((sql: string, params: unknown[]) => db.query(sql, params)) as typeof pool.query;
  try {
    for (const name of ["001_apex_core.sql", "002_yui_memory_portable.sql", "006_memory_ownership.sql", "007_job_leases.sql", "008_owned_scheduler.sql"]) {
      const sql = (await readFile(new URL(`../sql/${name}`, import.meta.url), "utf8")).replace(/^CREATE EXTENSION.*;\s*$/gmi, "");
      await db.exec(sql);
    }

    const { dispatchAutomationJob, AUTOMATION_SCHEDULES } = await import("../src/automation.js");
    const { postgresQueue } = await import("../src/queue.js");
    const queue = postgresQueue();

    const defaultSchedules = await db.query<{ schedule_key: string; enabled: boolean }>(
      "select schedule_key, enabled from public.apex_schedules order by schedule_key",
    );
    assert.deepEqual(defaultSchedules.rows, [
      { schedule_key: "demand-alerts", enabled: false },
      { schedule_key: "prospect-autopilot", enabled: false },
    ]);
    assert.deepEqual((await db.query("select * from public.enqueue_due_apex_schedules(false, 5)")).rows, []);
    assert.deepEqual((await db.query("select * from public.enqueue_due_apex_schedules(true, 5)")).rows, [], "disabled rows must not enqueue");

    await db.query("update public.apex_schedules set enabled = true, next_run_at = now() - interval '1 second' where schedule_key = 'demand-alerts'");
    const tickResults = await Promise.all(Array.from({ length: 4 }, () =>
      db.query("select * from public.enqueue_due_apex_schedules(true, 5)"),
    ));
    assert.equal(tickResults.reduce((count, result) => count + result.rows.length, 0), 1, "concurrent ticks enqueue a due schedule once");
    assert.equal((await db.query<{ count: string }>("select count(*)::text as count from public.apex_jobs where kind = 'automation.dispatch'")).rows[0].count, "1");

    let fetchCalls = 0;
    const disabledByFeature = await dispatchAutomationJob({ schedule_key: "demand-alerts" }, {
      featureEnabled: false,
      scheduleEnabled: async () => { throw new Error("must not check DB when feature is off"); },
      baseUrl: "http://apex-frontend:3000",
      fetcher: async () => { fetchCalls += 1; return Response.json({ success: true }); },
    });
    assert.deepEqual(disabledByFeature, { status: "skipped", reason: "scheduler-disabled" });

    const pendingJob = await queue.enqueue("automation.dispatch", { schedule_key: "demand-alerts" });
    const disabledByRow = await dispatchAutomationJob({ schedule_key: "demand-alerts" }, {
      featureEnabled: true,
      scheduleEnabled: async () => false,
      baseUrl: "http://apex-frontend:3000",
      secret: "a-private-test-secret-at-least-32-characters",
      fetcher: async () => { fetchCalls += 1; return Response.json({ success: true }); },
    });
    assert.deepEqual(disabledByRow, { status: "skipped", reason: "schedule-disabled", schedule: "demand-alerts" });
    assert.equal(fetchCalls, 0, "disabled pending automation jobs do not call a hook");
    assert.ok(pendingJob.id);

    await assert.rejects(dispatchAutomationJob({ schedule_key: "https://attacker.example/" }, {
      featureEnabled: true,
      scheduleEnabled: async () => true,
      baseUrl: "http://apex-frontend:3000",
      secret: "a-private-test-secret-at-least-32-characters",
    }), /not allowlisted/);

    let calledUrl = "";
    let calledAuthorization = "";
    const sent = await dispatchAutomationJob({ schedule_key: "prospect-autopilot" }, {
      featureEnabled: true,
      scheduleEnabled: async () => true,
      baseUrl: "http://apex-frontend:3000",
      secret: "a-private-test-secret-at-least-32-characters",
      fetcher: async (input, init) => {
        fetchCalls += 1;
        calledUrl = String(input);
        calledAuthorization = new Headers(init?.headers).get("authorization") ?? "";
        return Response.json({ success: true, ran: true });
      },
    });
    assert.deepEqual(sent, { status: "dispatched", schedule: "prospect-autopilot", result: { success: true, ran: true } });
    assert.equal(calledUrl, "http://apex-frontend:3000/api/public/hooks/prospect-autopilot");
    assert.equal(calledAuthorization, "Bearer a-private-test-secret-at-least-32-characters");
    assert.deepEqual(Object.keys(AUTOMATION_SCHEDULES).sort(), ["demand-alerts", "prospect-autopilot"]);

    const { id } = await queue.enqueue("system.health_probe", {});
    const [first] = await queue.claim("system.health_probe", 1);
    assert.equal(first.id, id);
    assert.equal((await queue.claim("system.health_probe", 1)).length, 0);
    assert.equal(await queue.renew(id, first.leaseToken), true);
    await db.query("update apex_jobs set lease_until = now() - interval '1 second' where id = $1", [id]);
    const [second] = await queue.claim("system.health_probe", 1);
    assert.notEqual(second.leaseToken, first.leaseToken);
    await assert.rejects(queue.complete(id, { stale: true }, first.leaseToken), /lease was lost/);
    assert.equal((await db.query<{status:string}>("select status from apex_jobs where id=$1", [id])).rows[0].status, "running");
    await queue.complete(id, { recovered: true }, second.leaseToken);
    assert.equal((await db.query<{status:string}>("select status from apex_jobs where id=$1", [id])).rows[0].status, "done");
    const terminal = await queue.enqueue("system.health_probe", {});
    await db.query("update apex_jobs set max_attempts = 1 where id=$1", [terminal.id]);
    await queue.claim("system.health_probe", 1);
    await db.query("update apex_jobs set lease_until = now() - interval '1 second' where id=$1", [terminal.id]);
    assert.equal((await queue.claim("system.health_probe", 1)).length, 0);
    assert.equal((await db.query<{status:string}>("select status from apex_jobs where id=$1", [terminal.id])).rows[0].status, "failed");

    const { remember, recall, runTool } = await import("../src/yui/runtime.js");
    const alice = "00000000-0000-4000-8000-000000000011";
    const bob = "00000000-0000-4000-8000-000000000012";
    for (const userId of [alice, bob]) assert.equal((await remember({ kind: "semantic", subject: "private preference", content: "identical text", source: "user", userId })).stored, true);
    assert.equal((await recall({ userId: alice })).length, 1);
    assert.equal((await recall({})).length, 0);
    await runTool("remember", { subject: "Alice only", content: "private", source: "user" }, alice);
    const result = await runTool("recall_memory", { subject: "Alice only" }, bob);
    assert.deepEqual(result.data, []);
    assert.equal((await runTool("world_snapshot", {}, bob)).ok, false);
    assert.equal((await runTool("register_project", {}, bob)).ok, false);

    await db.exec("create role anon; create role authenticated; create role service_role;");
    await db.exec("create table job_leases (job_name text primary key, locked_until timestamptz not null, paused boolean not null default false, pause_reason text, updated_at timestamptz default now());");
    await db.exec(await readFile(new URL("../../supabase/migrations/20260927223000_owned_job_leases.sql", import.meta.url), "utf8"));
    const claim = async () => (await db.query<{ token: string | null }>("select claim_owned_job('autopilot-test', 180) as token")).rows[0].token;
    const token = await claim();
    assert.ok(token);
    assert.equal(await claim(), null);
    await db.exec("update job_leases set locked_until = now() - interval '1 second'");
    const nextToken = await claim();
    assert.ok(nextToken);
    assert.notEqual(token, nextToken);
    await db.query("select release_owned_job('autopilot-test', $1)", [token]);
    assert.equal(await claim(), null, "stale run must not unlock the next run");
    await db.query("select release_owned_job('autopilot-test', $1)", [nextToken]);
    assert.ok(await claim());
  } finally {
    pool.query = original;
    await pool.end();
    await db.close();
  }
});
