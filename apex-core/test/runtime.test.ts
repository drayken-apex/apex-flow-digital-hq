// Tests that guard the honesty contracts. These run without a database.
//
//   cd apex-core && npm test

import assert from "node:assert/strict";
import test from "node:test";

import { EVIDENCE_GRADES, PERMISSION_LEVELS, SKILLS, TOOL_REGISTRY, remember, runTool } from "../src/yui/runtime.js";
import { CAPABILITIES } from "../src/status.js";
import { NotConfiguredError, unconfigured } from "../src/providers/types.js";
import type { StorageProvider } from "../src/providers/types.js";

test("every tool declares a valid permission level and input contract", () => {
  for (const tool of TOOL_REGISTRY) {
    assert.ok(PERMISSION_LEVELS.includes(tool.permission), `${tool.name} has an invalid permission`);
    assert.ok(tool.version.length > 0);
    assert.ok(tool.purpose.length > 10);
    assert.ok(Array.isArray(tool.failures) && tool.failures.length > 0, `${tool.name} declares no failure modes`);
  }
});

test("an unknown tool fails loudly instead of returning a plausible result", async () => {
  const result = await runTool("definitely_not_a_tool", {});
  assert.equal(result.ok, false);
  assert.equal(result.grade, "TOOL_FAILURE");
  assert.match(result.failure ?? "", /unknown tool/);
});

test("direct durable memory writes fail closed pending business-scoped owner approval", async () => {
  const result = await remember({ kind: "semantic", subject: "test", content: "must not persist", source: "test", userId: "00000000-0000-4000-8000-000000000001" });
  assert.equal(result.stored, false);
  assert.match(result.reason, /business-scoped drafts and trusted-IP owner approval/);
  assert.equal(TOOL_REGISTRY.find((tool) => tool.name === "remember")?.permission, "DRAFT");
});

test("remember tool reports a blocked proposal instead of claiming storage", async () => {
  const result = await runTool("remember", { kind: "semantic", subject: "test", content: "must not persist", source: "test" });
  assert.equal(result.ok, false);
  assert.match(result.failure ?? "", /memory_write_disabled/);
});

test("every skill names required tools, validation and a failure path", () => {
  for (const skill of SKILLS) {
    assert.ok(skill.requiredTools.length > 0, `${skill.name} requires no tools`);
    assert.ok(skill.validation.length > 0, `${skill.name} has no validation`);
    assert.ok(skill.onFailure.length > 10, `${skill.name} has no failure handling`);
    assert.ok(PERMISSION_LEVELS.includes(skill.permission));
  }
});

test("evidence grades include the unknown and failure cases", () => {
  assert.ok(EVIDENCE_GRADES.includes("UNKNOWN"));
  assert.ok(EVIDENCE_GRADES.includes("TOOL_FAILURE"));
  assert.ok(EVIDENCE_GRADES.includes("STALE_DATA"));
});

test("unconfigured providers throw rather than pretend to work", async () => {
  const storage = unconfigured<StorageProvider>("StorageProvider", "put/signedUrl");
  const health = await storage.health();
  assert.equal(health.ok, false);
  assert.throws(() => storage.put("k", new Uint8Array(), "text/plain"), NotConfiguredError);
});

test("capability registry never marks an unbuilt group as implemented", () => {
  // Groups with no adapter behind them. /yui/builder graduated to IMPLEMENTED
  // once the change/workspace/edit/command/diff loop was verified end to end.
  const placeholderGroups = ["/media/images", "/media/video", "/preview", "/browser"];
  for (const group of placeholderGroups) {
    const entry = CAPABILITIES.find((g) => g.group === group);
    assert.ok(entry, `${group} missing from the registry`);
    assert.notEqual(entry!.status, "IMPLEMENTED");
  }
});
