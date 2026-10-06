import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { inferenceConfig, inferenceFetch } from "../src/lib/inference.server.ts";
import { runtimeChat } from "../src/lib/apex-ai-runtime.server.ts";
import { authorizeScheduler } from "../src/lib/scheduler-auth.server.ts";
import { normalizeSourcedProspects } from "../src/lib/prospect-source.server.ts";
import { sendSmtpEmail } from "../src/lib/smtp-send.server.ts";

test("web inference uses only configured Yui endpoints and has no provider fallback", async () => {
  const legacyGatewayKey = ["AI", "GATEWAY", "URL"].join("_");
  const keys = ["APEX_INFERENCE_URL", "APEX_INFERENCE_MODEL", "APEX_INFERENCE_API_KEY", legacyGatewayKey];
  const saved = Object.fromEntries(keys.map(k => [k, process.env[k]]));
  const originalFetch = globalThis.fetch;
  try {
    for (const key of keys) delete process.env[key];
    process.env[legacyGatewayKey] = "https://legacy-gateway.example/v1";
    assert.throws(inferenceConfig, /offline/);
    delete process.env[legacyGatewayKey];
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
    const blockedHost = ["ai", "gateway", ["lo", "vable"].join(""), "dev"].join(".");
    process.env.APEX_INFERENCE_URL = `https://${blockedHost}/v1`;
    assert.throws(inferenceConfig, /legacy model gateway/);

    const runtimeSource = readFileSync(new URL("../src/lib/apex-ai-runtime.server.ts", import.meta.url), "utf8");
    assert.match(runtimeSource, /inferenceFetch\(/);
    assert.doesNotMatch(runtimeSource, /\bfetch\s*\(/);
    const selected = {
      id: "runtime-id", label: "Yui local", kind: "local_openai" as const,
      endpoint: "http://127.0.0.1:8741/v1/chat/completions", model: "yui-apex-mind-gen2",
      apiKey: null, isLocal: true, fellBack: false,
    };
    globalThis.fetch = (async (url, init) => {
      assert.equal(url, selected.endpoint);
      assert.equal(JSON.parse(String(init?.body)).model, selected.model);
      return Response.json({ choices: [{ message: { role: "assistant", content: "Yui" } }] });
    }) as typeof fetch;
    assert.equal((await runtimeChat(selected, [{ role: "user", content: "ping" }])).content, "Yui");
  } finally {
    globalThis.fetch = originalFetch;
    for (const key of keys) saved[key] === undefined ? delete process.env[key] : process.env[key] = saved[key];
  }
});

test("scheduler rejects public keys, missing configuration and incorrect credentials", () => {
  const previous = process.env.APEX_SCHEDULER_SECRET;
  try {
    delete process.env.APEX_SCHEDULER_SECRET;
    assert.equal(authorizeScheduler(new Request("http://test")), false);
    process.env.APEX_SCHEDULER_SECRET = "a-private-test-secret-at-least-32-characters";
    assert.equal(authorizeScheduler(new Request("http://test", { headers: { apikey: "public-key" } })), false);
    assert.equal(authorizeScheduler(new Request("http://test", { headers: { Authorization: "Bearer wrong" } })), false);
    assert.equal(authorizeScheduler(new Request("http://test", { headers: { Authorization: `Bearer ${process.env.APEX_SCHEDULER_SECRET}` } })), true);
  } finally { previous === undefined ? delete process.env.APEX_SCHEDULER_SECRET : process.env.APEX_SCHEDULER_SECRET = previous; }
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
