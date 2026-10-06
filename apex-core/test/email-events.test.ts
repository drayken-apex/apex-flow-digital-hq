import assert from "node:assert/strict";
import test from "node:test";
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
  const noSecret = createEmailEventsRouter({ record: async () => { calls++; return true; } });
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

test("duplicate event identifiers do not replay side effects", async () => {
  const recorded = new Set<string>();
  let effectCount = 0;
  const router = createEmailEventsRouter({
    secret,
    record: async (event) => {
      if (recorded.has(event.event_id)) return false;
      recorded.add(event.event_id);
      effectCount++;
      return true;
    },
  });
  assert.deepEqual(await (await post(router, sample())).json(), { accepted: true, duplicate: false });
  assert.deepEqual(await (await post(router, sample())).json(), { accepted: true, duplicate: true });
  assert.equal(effectCount, 1);
});

test("email event database failures return a generic retryable response", async () => {
  const router = createEmailEventsRouter({ secret, record: async () => { throw new Error("db detail must not leak"); } });
  const response = await post(router, sample());
  assert.equal(response.status, 500);
  assert.deepEqual(await response.json(), { error: "email_event_processing_failed" });
});
