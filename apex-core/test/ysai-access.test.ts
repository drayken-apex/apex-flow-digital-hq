import test from "node:test";
import assert from "node:assert/strict";
import { assertPermission, type Access } from "../src/ysai/platform.js";

const owner="00000000-0000-4000-8000-000000000001";
const member="00000000-0000-4000-8000-000000000002";
function access(extra:Partial<Access>={}):Access{
  return {owner_id:owner,member_role:"viewer",
    can_view_agents:false,can_manage_agents:false,can_view_brains:false,can_manage_brains:false,
    can_manage_knowledge:false,can_read_knowledge:false,...extra};
}
test("YSAI owner controls all workspace operations",()=>{
  for(const permission of ["owner","agents","brains","agents_read","brains_read","knowledge","knowledge_write"] as const)
    assert.doesNotThrow(()=>assertPermission(access(),owner,permission));
});
test("viewer without grants cannot see knowledge or modify agents/brains",()=>{
  for(const permission of ["owner","agents","brains","knowledge","knowledge_write"] as const)
    assert.throws(()=>assertPermission(access(),member,permission));
});
test("a single grant never implies owner or unrelated grants",()=>{
  const granted=access({can_manage_agents:true});
  assert.doesNotThrow(()=>assertPermission(granted,member,"agents"));
  assert.throws(()=>assertPermission(granted,member,"owner"));
  assert.throws(()=>assertPermission(granted,member,"brains"));
  assert.throws(()=>assertPermission(granted,member,"brains_read"));
  assert.throws(()=>assertPermission(granted,member,"knowledge_write"));
});
test("knowledge read grant does not allow modifying the knowledge vault",()=>{
  const granted=access({can_read_knowledge:true});
  assert.doesNotThrow(()=>assertPermission(granted,member,"knowledge"));
  assert.throws(()=>assertPermission(granted,member,"knowledge_write"));
});

test("view permission provides read access only",()=>{
  const granted=access({can_view_brains:true});
  assert.doesNotThrow(()=>assertPermission(granted,member,"brains_read"));
  assert.throws(()=>assertPermission(granted,member,"brains"));
  assert.throws(()=>assertPermission(granted,member,"agents_read"));
});
