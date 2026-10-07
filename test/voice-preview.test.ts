import assert from "node:assert/strict";
import { test } from "node:test";
import { handleVoicePreview } from "../src/lib/voice-preview.server.ts";

function request(body: string) {
  return new Request("http://localhost/api/public/voice-preview", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
  });
}

test("voice preview sends only fixed demo text to authenticated loopback Kokoro and returns WAV", async () => {
  let target = "";
  let auth = "";
  let sentText = "";
  const response = await handleVoicePreview(request(JSON.stringify({ lineId: "greeting" })), {
    apiKey: "private-test-key",
    fetcher: async (input, init) => {
      target = String(input);
      auth = new Headers(init?.headers).get("authorization") ?? "";
      sentText = String(JSON.parse(String(init?.body)).text);
      return new Response(new Uint8Array([82, 73, 70, 70]), {
        status: 200,
        headers: { "Content-Type": "audio/wav" },
      });
    },
  });
  assert.equal(target, "http://127.0.0.1:8743/speak");
  assert.equal(auth, "Bearer private-test-key");
  assert.equal(sentText, "Thanks for calling Apex Plumbing, this is Avery. How can I help today?");
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-type"), "audio/wav");
  assert.equal(response.headers.get("cache-control"), "no-store");
});

test("voice preview fails closed without auth and never calls a cloud endpoint", async () => {
  let requests = 0;
  const response = await handleVoicePreview(request(JSON.stringify({ lineId: "greeting" })), {
    apiKey: "",
    fetcher: async () => {
      requests += 1;
      throw new Error("must not call a provider");
    },
  });
  assert.equal(response.status, 503);
  assert.equal(requests, 0);
});

test("voice preview rejects invalid lines and reports an unavailable local worker honestly", async () => {
  const badLine = await handleVoicePreview(request(JSON.stringify({ lineId: "unknown" })), { apiKey: "test" });
  assert.equal(badLine.status, 400);

  const unavailable = await handleVoicePreview(request(JSON.stringify({ lineId: "greeting" })), {
    apiKey: "test",
    fetcher: async () => { throw new Error("connection refused"); },
  });
  assert.equal(unavailable.status, 503);
  assert.equal(await unavailable.text(), "Local Kokoro TTS is unavailable");
});
