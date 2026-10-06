import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { createEmailEventsRouter, EMAIL_EVENT_OUTCOMES, type EmailEvent } from "../src/email-events.js";

const secret = "a-private-email-event-test-secret-at-least-32-characters";
const sample = (type: string = "email.bounced") => ({
  event_id: "provider-event-1",
  type,
  data: { recipient: "Customer@Example.test", message_id: "message-123" },
});

function post(router: ReturnType<typeof createEmailEventsRouter>, body: unknown, token = secret) {
  return router.request("/", {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

test("email event route fails closed when unconfigured or unauthenticated", async () => {
  let calls = 0;
  const noSecret = createEmailEventsRouter({ secret: "", record: async () => { calls++; return true; } });
  assert.equal((await post(noSecret, sample())).status, 503);

  const protectedRoute = createEmailEventsRouter({ secret, record: async () => { calls++; return true; } });
  assert.equal((await post(protectedRoute, sample(), "wrong-token")).status, 401);
  assert.equal((await protectedRoute.request("/", { method: "POST", body: JSON.stringify(sample()) })).status, 401);
  assert.equal(calls, 0);
});

test("email event route validates the bounded event contract", async () => {
  const router = createEmailEventsRouter({ secret, record: async () => true });
  assert.equal((await router.request("/", { method: "POST", headers: { authorization: `Bearer ${secret}` }, body: "{" })).status, 400);
  assert.equal((await post(router, sample("email.delivered"))).status, 400);
  assert.equal((await post(router, { ...sample(), data: { recipient: "not-an-email" } })).status, 400);
  assert.equal((await post(router, { ...sample(), event_id: "" })).status, 400);
  assert.equal((await router.request("/", {
    method: "POST",
    headers: { authorization: `Bearer ${secret}` },
    body: "x".repeat(32_769),
  })).status, 413);
});

test("bounce, complaint, and unsubscribe keep the existing suppression/history mapping", async () => {
  const seen: EmailEvent[] = [];
  const router = createEmailEventsRouter({ secret, record: async (event) => { seen.push(event); return true; } });
  for (const [type, outcome] of Object.entries(EMAIL_EVENT_OUTCOMES)) {
    const response = await post(router, sample(type));
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { accepted: true, duplicate: false });
    assert.equal(seen.at(-1)?.type, type);
    assert.equal(seen.at(-1)?.data.recipient, "customer@example.test");
    assert.equal(outcome.reason.length > 0, true);
    assert.equal(outcome.status.length > 0, true);
  }
});

test("duplicate event identifiers do not replay suppression or history writes", async () => {
  const db = new PGlite();
  const previousDatabaseUrl = process.env.DATABASE_URL;
  process.env.DATABASE_URL = "postgres://unused/email_event_test";
  const { getPool } = await import("../src/db.js");
  const pool = getPool();
  const originalQuery = pool.query;
  pool.query = ((sql: string, params: unknown[]) => db.query(sql, params)) as typeof pool.query;
  try {
    await db.exec("create role anon; create role authenticated; create role service_role;");
    await db.exec(`
      create table public.suppressed_emails (
        email text primary key,
        reason text not null,
        metadata jsonb
      );
      create table public.email_send_log (
        id bigserial primary key,
        message_id text,
        template_name text not null,
        recipient_email text not null,
        status text not null,
        error_message text,
        metadata jsonb
      );
    `);
    const migration = await readFile(new URL("../sql/008_email_events.sql", import.meta.url), "utf8");
    await db.exec(migration);

    const { recordEmailEvent } = await import("../src/email-events.js");
    const event = {
      event_id: "provider-event-1",
      type: "email.bounced" as const,
      data: { recipient: "customer@example.test", message_id: "message-123" },
    };
    assert.equal(await recordEmailEvent(event), true);
    assert.equal(await recordEmailEvent(event), false);
    assert.deepEqual((await db.query("select email, reason from suppressed_emails")).rows, [
      { email: "customer@example.test", reason: "bounce" },
    ]);
    assert.deepEqual((await db.query("select status, message_id from email_send_log")).rows, [
      { status: "bounced", message_id: "message-123" },
    ]);
    assert.equal((await db.query("select count(*)::int as n from apex_email_events")).rows[0]?.n, 1);
  } finally {
    pool.query = originalQuery;
    await pool.end();
    await db.close();
    previousDatabaseUrl === undefined ? delete process.env.DATABASE_URL : process.env.DATABASE_URL = previousDatabaseUrl;
  }
});

test("email event database failures return a generic retryable response", async () => {
  const router = createEmailEventsRouter({ secret, record: async () => { throw new Error("db detail must not leak"); } });
  const response = await post(router, sample());
  assert.equal(response.status, 500);
  assert.deepEqual(await response.json(), { error: "email_event_processing_failed" });
});
