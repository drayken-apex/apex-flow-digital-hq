import assert from "node:assert/strict";
import test from "node:test";
import { CORE_MCP_TOOL_POLICY, permissionForCoreMcpTool, verifyBusinessScope, type BusinessScopeQuery } from "../src/yui/mcp-policy.js";

const userA = "00000000-0000-4000-8000-000000000011";
const businessA = "10000000-0000-4000-8000-000000000001";
const businessB = "10000000-0000-4000-8000-000000000002";

test("Core MCP policy is read and draft only, never execution", () => {
  assert.deepEqual(CORE_MCP_TOOL_POLICY, {
    whoami: "READ", list_my_organizations: "READ", list_my_projects: "READ",
    list_my_notifications: "READ", draft_memory: "DRAFT",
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
