import assert from "node:assert/strict";
import { test } from "node:test";
import { inferenceConfig, inferenceFetch } from "../src/lib/inference.server.ts";
import { authorizeScheduler } from "../src/lib/scheduler-auth.server.ts";
import { normalizeSourcedProspects } from "../src/lib/prospect-source.server.ts";
import { sendSmtpEmail } from "../src/lib/smtp-send.server.ts";

test("web inference fails closed without the configured Yui endpoint", async () => {
  const keys = [
    "APEX_INFERENCE_URL",
    "APEX_INFERENCE_MODEL",
    "APEX_INFERENCE_API_KEY",
    "AI_GATEWAY_URL",
    "APEX_ALLOW_LOVABLE_GATEWAY",
    "LOVABLE_API_KEY",
    "CF_ACCESS_CLIENT_ID",
    "CF_ACCESS_CLIENT_SECRET",
  ];
  const saved = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
  const originalFetch = globalThis.fetch;
  try {
    for (const key of keys) delete process.env[key];
    process.env.LOVABLE_API_KEY = "must-not-be-used";
    process.env.AI_GATEWAY_URL = "https://legacy-gateway.example/v1";
    assert.throws(inferenceConfig, /Yui is offline/);

    process.env.APEX_INFERENCE_URL = "http://inference:8000/v1/";
    assert.throws(inferenceConfig, /APEX_INFERENCE_MODEL/);
    process.env.APEX_INFERENCE_MODEL = "yui-apex-mind-gen2";
    process.env.APEX_INFERENCE_API_KEY = "yui-test-bearer";
    process.env.CF_ACCESS_CLIENT_ID = "worker-client-id";
    process.env.CF_ACCESS_CLIENT_SECRET = "worker-client-secret";

    globalThis.fetch = (async (url, init) => {
      assert.equal(url, "http://inference:8000/v1/chat/completions");
      const headers = new Headers(init?.headers);
      assert.equal(headers.get("authorization"), "Bearer yui-test-bearer");
      assert.equal(headers.get("cf-access-client-id"), "worker-client-id");
      assert.equal(headers.get("cf-access-client-secret"), "worker-client-secret");
      assert.equal(JSON.parse(String(init?.body)).model, "yui-apex-mind-gen2");
      return Response.json({ choices: [{ message: { content: "ok" } }] });
    }) as typeof fetch;
    assert.equal((await inferenceFetch({ model: "old-vendor-model", messages: [] })).status, 200);

    process.env.APEX_INFERENCE_URL = "https://ai.gateway.lovable.dev/v1";
    assert.throws(inferenceConfig, /Lovable inference is disabled/);
  } finally {
    globalThis.fetch = originalFetch;
    for (const key of keys) {
      saved[key] === undefined ? delete process.env[key] : (process.env[key] = saved[key]!);
    }
  }
});

test("inference reports an unreachable Yui endpoint instead of selecting a fallback", async () => {
  const saved = {
    url: process.env.APEX_INFERENCE_URL,
    model: process.env.APEX_INFERENCE_MODEL,
    key: process.env.APEX_INFERENCE_API_KEY,
    clientId: process.env.CF_ACCESS_CLIENT_ID,
    clientSecret: process.env.CF_ACCESS_CLIENT_SECRET,
  };
  const originalFetch = globalThis.fetch;
  try {
    process.env.APEX_INFERENCE_URL = "http://yui.test/v1";
    process.env.APEX_INFERENCE_MODEL = "yui-apex-mind-gen2";
    delete process.env.APEX_INFERENCE_API_KEY;
    delete process.env.CF_ACCESS_CLIENT_ID;
    delete process.env.CF_ACCESS_CLIENT_SECRET;
    globalThis.fetch = (async () => {
      throw new TypeError("connection refused");
    }) as typeof fetch;
    await assert.rejects(inferenceFetch({ messages: [] }), /Yui is offline/);
  } finally {
    globalThis.fetch = originalFetch;
    saved.url === undefined ? delete process.env.APEX_INFERENCE_URL : (process.env.APEX_INFERENCE_URL = saved.url);
    saved.model === undefined ? delete process.env.APEX_INFERENCE_MODEL : (process.env.APEX_INFERENCE_MODEL = saved.model);
    saved.key === undefined ? delete process.env.APEX_INFERENCE_API_KEY : (process.env.APEX_INFERENCE_API_KEY = saved.key);
    saved.clientId === undefined ? delete process.env.CF_ACCESS_CLIENT_ID : (process.env.CF_ACCESS_CLIENT_ID = saved.clientId);
    saved.clientSecret === undefined ? delete process.env.CF_ACCESS_CLIENT_SECRET : (process.env.CF_ACCESS_CLIENT_SECRET = saved.clientSecret);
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
  } finally {
    previous === undefined ? delete process.env.APEX_SCHEDULER_SECRET : (process.env.APEX_SCHEDULER_SECRET = previous);
  }
});

test("prospects can be normalized without inference and ungrounded records are rejected", () => {
  const rows = normalizeSourcedProspects(
    {
      companies: [
        { name: "Real source", source_url: "https://directory.example/company", website: "javascript:alert(1)", fit_score: 100 },
        { name: "No evidence" },
        { name: "Real source", source_url: "https://directory.example/company" },
      ],
    },
    10,
  );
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
  let blocked = false,
    fail = false,
    sends = 0;
  const admin = {
    from(table: string) {
      return {
        insert(row: any) {
          if (ledger.has(row.idempotency_key)) return Promise.resolve({ error: { code: "23505" } });
          ledger.set(row.idempotency_key, row);
          return Promise.resolve({ error: null });
        },
        select() {
          return {
            eq(_key: string, value: string) {
              return {
                maybeSingle: async () => ({ data: blocked ? { email: value } : null, error: null }),
                single: async () => ({ data: ledger.get(value), error: null }),
              };
            },
          };
        },
        update(change: any) {
          return {
            eq: async (_key: string, value: string) => {
              Object.assign(ledger.get(value), change);
              return { error: null };
            },
          };
        },
      };
    },
  };
  const transport = {
    sendMail: async () => {
      sends++;
      if (fail) throw new Error("Connection lost after DATA");
      return { accepted: ["customer@example.test"], messageId: "test" };
    },
    close() {},
  } as any;
  const message = {
    to: "customer@example.test",
    from: "owner@example.test",
    subject: "Test",
    html: "Test",
    text: "Test",
    label: "test",
    idempotencyKey: "one",
  };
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
    saved.host === undefined ? delete process.env.APEX_SMTP_HOST : (process.env.APEX_SMTP_HOST = saved.host);
    saved.from === undefined ? delete process.env.APEX_MAIL_FROM : (process.env.APEX_MAIL_FROM = saved.from);
  }
});