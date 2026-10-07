import assert from "node:assert/strict";
import { test } from "node:test";
import { webResearch } from "../src/lib/web-research.server.ts";

test("web research fails closed without calling a paid provider or inventing sources", async () => {
  const originalFetch = globalThis.fetch;
  const previousKey = process.env.PERPLEXITY_API_KEY;
  let requests = 0;
  try {
    process.env.PERPLEXITY_API_KEY = "must-not-be-used";
    globalThis.fetch = (async () => {
      requests += 1;
      throw new Error("unexpected network call");
    }) as typeof fetch;

    const result = await webResearch({ query: "latest local search provider" });
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.provenance, "UNKNOWN");
      assert.equal(result.configured, false);
      assert.match(result.error, /owned source-only research retrieval is not configured/i);
    }
    assert.equal(requests, 0);
  } finally {
    globalThis.fetch = originalFetch;
    if (previousKey === undefined) delete process.env.PERPLEXITY_API_KEY;
    else process.env.PERPLEXITY_API_KEY = previousKey;
  }
});
