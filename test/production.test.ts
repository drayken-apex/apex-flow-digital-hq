import assert from "node:assert/strict";
import { test } from "node:test";
import { inferenceConfig, inferenceFetch } from "../src/lib/inference.server.ts";
import { authorizeScheduler } from "../src/lib/scheduler-auth.server.ts";
import { normalizeSourcedProspects } from "../src/lib/prospect-source.server.ts";
import { sendSmtpEmail } from "../src/lib/smtp-send.server.ts";

test("inference uses the owned model and never silently consumes Lovable credits", async () => {
  const keys = ["APEX_INFERENCE_URL", "APEX_INFERENCE_MODEL", "APEX_INFERENCE_API_KEY", "AI_GATEWAY_URL", "APEX_ALLOW_LOVABLE_GATEWAY", "LOVABLE_API_KEY"];
  const saved = Object.fromEntries(keys.map(k => [k, process.env[k]]));
  const originalFetch = globalThis.fetch;
  try {
    for (const key of keys) delete process.env[key];
    process.env.LOVABLE_API_KEY = "must-not-be-used";
    assert.throws(inferenceConfig, /unavailable/);
    process.env.APEX_INFERENCE_URL = "http://inference:8000/v1/";
    assert.throws(inferenceConfig, /APEX_INFERENCE_MODEL/);
    process.env.APEX_INFERENCE_MODEL = "owned-model";
    globalThis.fetch = (async (url, init) => {
      assert.equal(url, "http://inference:8000/v1/chat/completions");
      assert.equal(new Headers(init?.headers).has("authorization"), false);
      assert.equal(JSON.parse(String(init?.body)).model, "owned-model");
      return Response.json({ choices: [{ message: { content: "ok" } }] });
    }) as typeof fetch;
    assert.equal((await inferenceFetch({ model: "old-vendor-model", messages: [] })).status, 200);
    process.env.APEX_INFERENCE_URL = "https://ai.gateway.lovable.dev/v1";
    assert.throws(inferenceConfig, /disabled/);
    process.env.APEX_ALLOW_LOVABLE_GATEWAY = "true";
    assert.throws(inferenceConfig, /disabled/);
  } finally {
    globalThis.fetch = originalFetch;
    for (const key of keys) saved[key] === undefined ? delete process.env[key] : process.env[key] = saved[key];
  }
});

test("scheduler hooks stay off by default and require explicit opt-in plus a private secret", () => {
  const previousSecret = process.env.APEX_SCHEDULER_SECRET;
  const previousEnabled = process.env.APEX_SCHEDULED_JOBS_ENABLED;
  const validRequest = () => new Request("http://test", {
    headers: { Authorization: "Bearer a-private-test-secret-at-least-32-characters" },
  });
  try {
    delete process.env.APEX_SCHEDULED_JOBS_ENABLED;
    process.env.APEX_SCHEDULER_SECRET = "a-private-test-secret-at-least-32-characters";
    assert.equal(authorizeScheduler(validRequest()), false, "missing opt-in must keep schedules disabled");

    process.env.APEX_SCHEDULED_JOBS_ENABLED = "false";
    assert.equal(authorizeScheduler(validRequest()), false, "false opt-in must keep schedules disabled");

    process.env.APEX_SCHEDULED_JOBS_ENABLED = "true";
    delete process.env.APEX_SCHEDULER_SECRET;
    assert.equal(authorizeScheduler(validRequest()), false, "missing secret must still deny schedules");

    process.env.APEX_SCHEDULER_SECRET = "a-private-test-secret-at-least-32-characters";
    assert.equal(authorizeScheduler(new Request("http://test", { headers: { apikey: "public-key" } })), false);
    assert.equal(authorizeScheduler(new Request("http://test", { headers: { Authorization: "Bearer wrong" } })), false);
    assert.equal(authorizeScheduler(validRequest()), true, "only explicit opt-in and the matching secret enable schedules");
  } finally {
    previousSecret === undefined ? delete process.env.APEX_SCHEDULER_SECRET : process.env.APEX_SCHEDULER_SECRET = previousSecret;
    previousEnabled === undefined ? delete process.env.APEX_SCHEDULED_JOBS_ENABLED : process.env.APEX_SCHEDULED_JOBS_ENABLED = previousEnabled;
  }
});

test("prospects can be normalized without inference and ungrounded records are rejected", () => {
  const rows = normalizeSourcedProspects({ companies: [
    { name: "Real source", source_url: "https://directory.example/company", website: "javascript:alert(1)", fit_score: 100 },
    { name: "No evidence" },
    { name: "Real source", source_url: "https://directory.example/company" },
  ] }, 10);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].website, null);
  assert.equal(rows[0].fit_score, null);
  assert.match(rows[0].fit_reason!, /not been verified/);
});

test("SMTP honors suppression, idempotency and ambiguous delivery failures", async () => {
  const saved = { host: process.env.APEX_SMTP_HOST, from: process.env.APEX_MAIL_FROM };
  process.env.APEX_SMTP_HOST = "smtp.test";
  process.env.APEX_MAIL_FROM = "owner@example.test";
  const ledger = new Map<string, any>();
  let blocked = false, fail = false, sends = 0;
  const admin = { from(table: string) {
    return {
      insert(row: any) { if (ledger.has(row.idempotency_key)) return Promise.resolve({ error: { code: "23505" } }); ledger.set(row.idempotency_key, row); return Promise.resolve({ error: null }); },
      select() { return { eq(_key: string, value: string) { return {
        maybeSingle: async () => ({ data: blocked ? { email: value } : null, error: null }),
        single: async () => ({ data: ledger.get(value), error: null }),
      }; } }; },
      update(change: any) { return { eq: async (_key: string, value: string) => { Object.assign(ledger.get(value), change); return { error: null }; } }; },
    };
  } };
  const transport = { sendMail: async () => { sends++; if (fail) throw new Error("Connection lost after DATA"); return { accepted: ["customer@example.test"], messageId: "test" }; }, close() {} } as any;
  const message = { to: "customer@example.test", from: "owner@example.test", subject: "Test", html: "Test", text: "Test", label: "test", idempotencyKey: "one" };
  try {
    blocked = true;
    assert.equal((await sendSmtpEmail(message, { admin, transport })).sent, false);
    assert.equal(sends, 0);
    blocked = false;
    await sendSmtpEmail(message, { admin, transport });
    await sendSmtpEmail(message, { admin, transport });
    assert.equal(sends, 1);
    fail = true;
    await assert.rejects(sendSmtpEmail({ ...message, idempotencyKey: "two" }, { admin, transport }), /Connection lost/);
    fail = false;
    await assert.rejects(sendSmtpEmail({ ...message, idempotencyKey: "two" }, { admin, transport }), /uncertain/);
    assert.equal(sends, 2);
  } finally {
    saved.host === undefined ? delete process.env.APEX_SMTP_HOST : process.env.APEX_SMTP_HOST = saved.host;
    saved.from === undefined ? delete process.env.APEX_MAIL_FROM : process.env.APEX_MAIL_FROM = saved.from;
  }
});
