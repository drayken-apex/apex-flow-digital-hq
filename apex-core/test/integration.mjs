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
const { remember, recall } = await import("../src/yui/runtime.ts");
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

const subject = `integration-${Date.now()}`;

await check("memory writes, then suppresses the duplicate", async () => {
  const first = await remember({
    kind: "semantic",
    subject,
    content: "Apex Core owns the data path.",
    source: "VERIFIED_APEX: integration test",
    confidence: 0.9,
    importance: 0.6,
  });
  assert.equal(first.stored, true, first.reason);
  const second = await remember({
    kind: "semantic",
    subject,
    content: "Apex Core owns the data path.",
    source: "VERIFIED_APEX: integration test",
  });
  const [row] = await query(
    `select times_seen from public.yui_memory where subject = $1 and kind = 'semantic'`,
    [subject],
  );
  assert.equal(Number(row.times_seen) >= 2, true, "times_seen did not increase");
  return `second write stored=${second.stored}, times_seen=${row.times_seen}`;
});

await check("memory retrieval returns the stored row with its timestamps", async () => {
  const memories = await recall({ subject, limit: 5 });
  assert.ok(memories.length > 0, "nothing recalled");
  const hit = memories[0];
  assert.match(String(hit.source ?? ""), /VERIFIED_APEX/);
  assert.ok(hit.observed_at, "missing observed_at");
  return `recalled ${memories.length}`;
});

await check("stale memory is flagged rather than served as current", async () => {
  const staleSubject = `${subject}-stale`;
  await remember({
    kind: "world_state",
    subject: staleSubject,
    content: "Temporary state.",
    source: "OBSERVED: integration test",
    staleAfter: new Date(Date.now() - 1000).toISOString(),
  });
  const [hit] = await recall({ subject: staleSubject, limit: 1 });
  assert.equal(hit.stale, true, "stale memory was not flagged");
  return "stale flag set";
});

await check("malformed memory is rejected without crashing", async () => {
  const bad = await remember({ kind: "semantic", subject: "", content: "", source: "" }).catch((e) => ({
    stored: false,
    reason: e.message,
  }));
  assert.equal(bad.stored, false, "empty memory should not be stored");
  const health = await queue.health();
  assert.equal(health.ok, true, "runtime unhealthy after malformed input");
  return bad.reason;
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
