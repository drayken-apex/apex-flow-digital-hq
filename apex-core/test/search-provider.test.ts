import assert from "node:assert/strict";
import { test } from "node:test";
import { searchProvider } from "../src/providers/index.js";
import { NotConfiguredError } from "../src/providers/types.js";

test("Core search is unconfigured until an owned source-only adapter exists", async () => {
  const originalFetch = globalThis.fetch;
  const previousKey = process.env.PERPLEXITY_API_KEY;
  let requests = 0;
  try {
    process.env.PERPLEXITY_API_KEY = "must-not-be-used";
    globalThis.fetch = (async () => {
      requests += 1;
      throw new Error("unexpected network call");
    }) as typeof fetch;

    const provider = searchProvider();
    assert.equal(provider.implementation, "none");
    assert.equal((await provider.health()).ok, false);
    await assert.rejects(provider.research("latest local search provider"), NotConfiguredError);
    assert.equal(requests, 0);
  } finally {
    globalThis.fetch = originalFetch;
    if (previousKey === undefined) delete process.env.PERPLEXITY_API_KEY;
    else process.env.PERPLEXITY_API_KEY = previousKey;
  }
});
