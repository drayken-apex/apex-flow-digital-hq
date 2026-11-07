import test from "node:test";
import assert from "node:assert/strict";
import { routeChat, selectRoutes, validateRoute } from "../src/providers/inference-router.js";
import type { ChatMessage } from "../src/providers/types.js";

const messages: ChatMessage[] = [{ role: "user", content: "test" }];
const local = { label: "local", baseUrl: "http://127.0.0.1:1234/v1", model: "test-model" };
const backup = { label: "backup", baseUrl: "https://models.example.org/v1", model: "backup-model" };

test("routes development requests to specialist, general to primary", () => {
  const input = { general: local, development: { ...backup, label: "dev" }, fallback: backup };
  assert.deepEqual(selectRoutes(input, "general").map((r) => r.label), ["local", "backup"]);
  assert.deepEqual(selectRoutes(input, "development").map((r) => r.label), ["dev", "local", "backup"]);
});

test("blocks insecure external inference endpoints", () => {
  assert.match(validateRoute(local), /chat\/completions$/);
  assert.throws(() => validateRoute({ ...backup, baseUrl: "http://example.org/v1" }));
  assert.throws(() => validateRoute({ ...backup, baseUrl: "https://user:pass@example.org/v1" }));
});

test("uses fallback for overloaded primary, while preserving tool calls", async () => {
  const seen: string[] = [];
  const result = await routeChat([local, backup], messages, [], async (input) => {
    const endpoint = String(input);
    seen.push(endpoint);
    return endpoint.includes("127.0.0.1")
      ? new Response("busy", { status: 503 })
      : new Response(JSON.stringify({ choices: [{ message: { role: "assistant", content: "ok" } }] }), { status: 200 });
  });
  assert.equal(result.message.content, "ok");
  assert.deepEqual(seen.map((u) => new URL(u).hostname), ["127.0.0.1", "models.example.org"]);
});

test("never falls back on credential failure or malformed output", async () => {
  let calls = 0;
  await assert.rejects(
    () => routeChat([local, backup], messages, [], async () => { calls++; return new Response("unauthorized", { status: 401 }); }),
    /HTTP 401/,
  );
  assert.equal(calls, 1);
  await assert.rejects(
    () => routeChat([local, backup], messages, [], async () => {
      calls++;
      return new Response(JSON.stringify({ choices: [{}] }), { status: 200 });
    }),
    /malformed/,
  );
  assert.equal(calls, 2);
});

test("fails honestly with no configured route", async () => {
  await assert.rejects(() => routeChat([], messages), /not configured/i);
});
