import assert from "node:assert/strict";
import test from "node:test";

import {
  CORE_MCP_TOOL_POLICY,
  permissionForCoreMcpTool,
  verifyBusinessScope,
  type BusinessScopeQuery,
} from "../src/yui/mcp-policy.js";

const userA = "00000000-0000-4000-8000-000000000011";
const businessA = "10000000-0000-4000-8000-000000000001";
const businessB = "10000000-0000-4000-8000-000000000002";

test("Core MCP policy is read and draft only, never execution", () => {
  assert.deepEqual(CORE_MCP_TOOL_POLICY, {
    whoami: "READ",
    list_my_organizations: "READ",
    list_my_projects: "READ",
    list_my_notifications: "READ",
    draft_memory: "DRAFT",
  });
  assert.equal(permissionForCoreMcpTool("approve_change"), null);
  assert.equal(permissionForCoreMcpTool("send_email"), null);
});

test("business scope is checked in the parameterized membership query", async () => {
  let sql = "";
  let params: unknown[] = [];
  const query: BusinessScopeQuery = async (statement, values) => {
    sql = statement;
    params = values;
    return [{ authorized: true }];
  };
  const verified = await verifyBusinessScope({ userId: userA, organizationId: businessA }, query);
  assert.deepEqual(verified, { userId: userA, organizationId: businessA });
  assert.match(sql, /organization_members/);
  assert.match(sql, /organizations/);
  assert.deepEqual(params, [businessA, userA]);
});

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
