import { test } from "node:test";
import assert from "node:assert/strict";
import { parsePlan } from "../src/developer/builder-tools.js";

test("developer accepts prose plans and preserves structured plans", () => {
  assert.deepEqual(parsePlan("Document the computer commands"), { intent: "Document the computer commands" });
  assert.deepEqual(parsePlan('{"intent":"Document commands"}'), { intent: "Document commands" });
  assert.deepEqual(parsePlan(undefined), {});
});

test("developer rejects broken JSON and non-object plans", () => {
  for (const value of ['{"intent":', "[]", "null", "42", []]) {
    assert.throws(() => parsePlan(value), /invalid_plan_json/);
  }
});
