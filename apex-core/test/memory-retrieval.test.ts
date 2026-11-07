import test from "node:test";
import assert from "node:assert/strict";
import { selectRelevantMemories } from "../src/yui/memory-retrieval.js";
import type { MemoryRecord } from "../src/yui/runtime.js";

function memory(overrides: Partial<MemoryRecord & { stale: boolean }> = {}): MemoryRecord & { stale: boolean } {
  return {
    id: "1", kind: "semantic", subject: "generic fact",
    content: "unrelated general business note",
    source: "owner", confidence: 0.8, importance: 0.8,
    observed_at: "2026-11-07", stale_after: null, stale: false,
    ...overrides,
  };
}
test("code question prefers relevant developer memory over unrelated high-importance note", () => {
  const list = [
    memory({ id: "generic", importance: 1 }),
    memory({ id: "code", importance: 0.2, subject: "TypeScript code project", content: "repository tests and typecheck" }),
  ];
  assert.equal(selectRelevantMemories(list, "How can I typecheck my TypeScript code?", 2)[0]?.id, "code");
});
test("stale or unsourced memory is not exposed to model context", () => {
  const result = selectRelevantMemories([
    memory({ id: "stale", stale: true, subject: "TypeScript" }),
    memory({ id: "unsourced", source: "" }),
    memory({ id: "valid", subject: "TypeScript" }),
  ], "TypeScript");
  assert.deepEqual(result.map((r) => r.id), ["valid"]);
});
test("memory count bounded even for large requested limit", () => {
  const list = Array.from({ length: 70 }, (_, i) => memory({ id: String(i) }));
  assert.equal(selectRelevantMemories(list, "memory", 1000).length, 30);
});
