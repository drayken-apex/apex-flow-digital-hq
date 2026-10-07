import assert from "node:assert/strict";
import test from "node:test";
import { verifyBusinessScope, type BusinessScopeQuery } from "../src/yui/mcp-policy.js";

const userA = "00000000-0000-4000-8000-000000000011";
const businessA = "10000000-0000-4000-8000-000000000001";
const businessB = "10000000-0000-4000-8000-000000000002";

test("a user cannot read or draft against a business without membership", async () => {
  let called = 0;
  const query: BusinessScopeQuery = async () => {
    called += 1;
    return [{ authorized: false }];
  };
  await assert.rejects(
    verifyBusinessScope({ userId: userA, organizationId: businessB }, query),
    /business_scope_denied/,
  );
  assert.equal(called, 1);
});

test("invalid caller or organization IDs fail before database access", async () => {
  let called = false;
  const query: BusinessScopeQuery = async () => {
    called = true;
    return [{ authorized: true }];
  };
  await assert.rejects(
    verifyBusinessScope({ userId: "not-a-user", organizationId: businessA }, query),
    /business_scope_invalid/,
  );
  assert.equal(called, false);
});
