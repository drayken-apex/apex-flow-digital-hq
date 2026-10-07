import assert from "node:assert/strict";
import test from "node:test";

import { remember, runTool, TOOL_REGISTRY } from "../src/yui/runtime.js";

test("direct memory persistence fails closed without a database or approval request", async () => {
  const result = await remember({
    kind: "semantic",
    subject: "must not persist",
    content: "test fact",
    source: "contract test",
    userId: "00000000-0000-4000-8000-000000000001",
  });
  assert.deepEqual(result, {
    stored: false,
    reason: "memory_write_disabled: business-scoped drafts and trusted-IP owner approval are not implemented yet",
  });
  assert.equal(TOOL_REGISTRY.find((entry) => entry.name === "remember")?.permission, "DRAFT");
});

test("remember tool reports the blocked draft honestly and does not claim persistence", async () => {
  const result = await runTool("remember", {
    kind: "semantic",
    subject: "must not persist",
    content: "test fact",
    source: "contract test",
  });
  assert.equal(result.ok, false);
  assert.equal(result.grade, "TOOL_FAILURE");
  assert.match(result.failure ?? "", /memory_write_disabled/);
  assert.equal((result.data as { stored?: boolean } | null)?.stored, false);
});
