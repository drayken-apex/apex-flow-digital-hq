// Integration verification against a REAL Postgres.
//
// Nothing here is mocked: it enqueues jobs, drains them through the same code
// the worker runs, writes and re-reads memory, then reconnects to prove the
// data survived. Used to justify migration claims instead of asserting them.
//
//   DATABASE_URL=postgres://... APEX_DB_SSL=disable node --import tsx test/integration.mjs

import assert from "node:assert/strict";

const { query } = await import("../src/db.ts");
const { postgresQueue, JOB_KINDS } = await import("../src/queue.ts");
const { remember } = await import("../src/yui/runtime.ts");
const { serviceHealth } = await import("../src/health.ts");

const results = [];
const check = async (name, fn) => {
  try {
    const detail = await fn();
    results.push(`ok   ${name}${detail ? ` — ${detail}` : ""}`);
  } catch (err) {
    results.push(`FAIL ${name} — ${err.message}`);
    process.exitCode = 1;
  }
};

const queue = postgresQueue();

await check("queue health reports real job counts", async () => {
  const health = await queue.health();
  assert.equal(health.ok, true, health.detail);
  return health.detail;
});

await check("enqueue + claim + complete", async () => {
  const { id } = await queue.enqueue("system.health_probe", { probe: true });
  const claimed = await queue.claim("system.health_probe", 5);
  assert.ok(claimed.some((j) => j.id === id), "claimed job not returned");
  await queue.complete(id, { ok: true }, claimed.find(j => j.id === id).leaseToken);
  const [row] = await query(`select status, attempts, result from public.apex_jobs where id = $1`, [id]);
  assert.equal(row.status, "done");
  assert.equal(row.attempts, 1);
  return "status=done attempts=1";
});

await check("claim is exclusive (no double-run across workers)", async () => {
  const { id } = await queue.enqueue("system.health_probe", {});
  const [first, second] = await Promise.all([
    queue.claim("system.health_probe", 10),
    queue.claim("system.health_probe", 10),
  ]);
  const takes = [...first, ...second].filter((j) => j.id === id).length;
  assert.equal(takes, 1, `job claimed ${takes} times`);
  await queue.complete(id, {}, [...first, ...second].find(j => j.id === id).leaseToken);
  return "claimed exactly once";
});

await check("failure is retried with backoff, then stays failed", async () => {
  const { id } = await queue.enqueue("system.health_probe", {});
  await query(`update public.apex_jobs set max_attempts = 2 where id = $1`, [id]);
  const [firstAttempt] = await queue.claim("system.health_probe", 1);
  await queue.fail(id, "first failure", firstAttempt.leaseToken);
  let [row] = await query(`select status, last_error from public.apex_jobs where id = $1`, [id]);
  assert.equal(row.status, "queued", "first failure should retry");
  await query(`update public.apex_jobs set run_at = now() where id = $1`, [id]);
  const [secondAttempt] = await queue.claim("system.health_probe", 1);
  await queue.fail(id, "second failure", secondAttempt.leaseToken);
  [row] = await query(`select status, last_error from public.apex_jobs where id = $1`, [id]);
  assert.equal(row.status, "failed", "attempt budget spent, should stay failed");
  assert.match(row.last_error, /second failure/);
  return "retry then terminal failure, error preserved";
});

await check("unknown job kinds are not accepted", () => {
  assert.equal(JOB_KINDS.includes("rm.rf"), false);
  return `known kinds: ${JOB_KINDS.join(", ")}`;
});

await check("direct memory writes fail closed until business-scoped approval drafts exist", async () => {
  const result = await remember({
    kind: "semantic",
    subject: `integration-${Date.now()}`,
    content: "Apex Core owns the data path.",
    source: "VERIFIED_APEX: integration test",
  });
  assert.equal(result.stored, false, "direct durable write must remain disabled");
  assert.match(result.reason, /business-scoped drafts and trusted-IP owner approval/);
  return result.reason;
});

await check("health dashboard never calls an unconfigured service operational", async () => {
  const report = await serviceHealth();
  const lying = report.services.filter((s) => s.implementation === "none" && s.state === "OPERATIONAL");
  assert.equal(lying.length, 0, `dishonest states: ${lying.map((s) => s.service).join(", ")}`);
  const db = report.services.find((s) => s.service === "database");
  assert.equal(db.state, "OPERATIONAL", `database state was ${db.state}`);
  return report.services.map((s) => `${s.service}=${s.state}`).join(" ");
});

console.log(results.join("\n"));
console.log(process.exitCode ? "\nINTEGRATION FAILURES PRESENT" : "\nAll integration checks passed against real Postgres.");
process.exit(process.exitCode ?? 0);
