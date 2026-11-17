// Integration smoke test against a disposable PostgreSQL database.
// It refuses to run on non-test connection strings or with real owner secrets.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { Pool } from "pg";

const url=process.env["DATABASE_URL"]??"";
const token=process.env["APEX_OWNER_BOOTSTRAP_TOKEN"]??"";
if(process.env["APEX_ENV"]!=="test"||
   !url.includes("/ysai_test")||
   process.env["APEX_OWNER_EMAIL"]!=="owner@example.test"||
   !token.startsWith("YSAI_CI_ONLY_")||token.length<32) {
  throw new Error("Refused: test-only database and synthetic owner required.");
}
const pool=new Pool({connectionString:url,ssl:undefined});
let count=0;
function ok(test:boolean,message:string){
  assert.ok(test,message);count++;
  console.log("ok "+count+" "+message);
}
async function main(){
  for(const file of ["006_ysai_platform.sql","007_ysas_app_catalog.sql","008_ysai_conversations.sql","009_ysai_mail_identity.sql","010_ysai_owner_vault.sql","011_ysai_owner_trusted_devices.sql","012_ysai_profiles_agent_runs.sql"]){
    await pool.query(await readFile(resolve(process.cwd(),"sql",file),"utf8"));
  }
  const {default:app}=await import("../src/index.js");
  const call=async(path:string,method="GET",body?:unknown,authorization=true)=>{
    const response=await app.request("http://127.0.0.1:8787"+path,{
      method,
      headers:{
        "Content-Type":"application/json",
        ...(authorization?{"Authorization":"Bearer "+token}:{})
      },
      ...(body===undefined?{}:{body:JSON.stringify(body)})
    });
    return {status:response.status,data:await response.json().catch(()=>({})) as Record<string,any>};
  };
  const anonymous=await call("/ysai/workspaces","GET",undefined,false);
  ok(anonymous.status===401,"anonymous workspace listing denied");
  const workspace=await call("/ysai/workspaces","POST",{name:"YSAI test world",kind:"research"});
  ok(workspace.status===201,"owner created workspace");
  const workspaceId=workspace.data.workspace.id as string;
  const list=await call("/ysai/workspaces");
  ok(list.data.workspaces?.some((w:{id:string})=>w.id===workspaceId),"owner workspace visible");
  const brain=await call("/ysai/brains","POST",{
    workspaceId,name:"Research brain",purpose:"Source analysis",modelRoute:"general"
  });
  ok(brain.status===201,"owner created brain route");
  const brainId=brain.data.brain.id as string;
  const agent=await call("/ysai/agents","POST",{
    workspaceId,brainId,name:"Reviewer",instruction:"Draft summaries"
  });
  ok(agent.status===201&&agent.data.agent.status==="draft","agent creation is explicitly draft, not running");
  const agentId=agent.data.agent.id as string;
  const updated=await call("/ysai/agents/"+agentId,"PATCH",{name:"Research Reviewer"});
  ok(updated.status===200&&updated.data.agent.name==="Research Reviewer","agent editing works");
  const agentList=await call("/ysai/agents?workspaceId="+workspaceId);
  ok(agentList.status===200&&agentList.data.agents.length===1,"agent listing works");
  const note1=await call("/ysai/knowledge","POST",{workspaceId,title:"Alpha",sourceType:"owner_text",content:"Unique knowledge source one"});
  const note2=await call("/ysai/knowledge","POST",{workspaceId,title:"Beta",sourceType:"owner_text",content:"Unique knowledge source two"});
  ok(note1.status===201&&note2.status===201,"knowledge source creation works");
  const fromId=note1.data.item.id,toId=note2.data.item.id;
  const link=await call("/ysai/links","POST",{workspaceId,fromId,toId,relation:"depends on"});
  ok(link.status===200&&link.data.link.relation==="depends on","knowledge backlink saved");
  const links=await call("/ysai/links?workspaceId="+workspaceId);
  ok(links.status===200&&links.data.links?.length===1,"knowledge backlinks retrieved");
  const createdConversation=await call("/ysai/conversations","POST",{workspaceId,title:"CI memory check"});
  ok(createdConversation.status===201,"persistent conversation creation works");
  const conversationId=createdConversation.data.conversation.id;
  const sessions=await call("/ysai/conversations?workspaceId="+workspaceId);
  ok(sessions.status===200&&sessions.data.conversations.some((c:{id:string})=>c.id===conversationId),
    "private conversation index works");
  const unavailable=await call("/ysai/chat/session","POST",{
    workspaceId,conversationId,message:"Remember the synthetic CI-only source fact"
  });
  ok(unavailable.status===503&&unavailable.data.error==="inference_unavailable",
    "model outage fails honestly without hallucinated response");
  const recorded=await call("/ysai/conversations/"+conversationId+"?workspaceId="+workspaceId);
  ok(recorded.status===200&&recorded.data.messages.some((m:{role:string})=>m.role==="user"),
    "message remains durable across failed model calls");
  const memberId="123e4567-e89b-42d3-a456-426614174000";
  const grant=await call("/ysai/access","POST",{
    workspaceId,userId:memberId,role:"viewer",canViewAgents:false,
    canManageAgents:false,canViewBrains:false,canManageBrains:false,
    canManageKnowledge:false,canReadKnowledge:true
  });
  ok(grant.status===200&&grant.data.user.role==="viewer","owner delegated scoped viewer role");
  const appEntry=await call("/ysas/apps","POST",{
    workspaceId,slug:"example-app",name:"Example web app",
    description:"CI-only app catalog entry",appType:"web",
    launchUrl:"https://example.org",targetPlatform:"web",permissions:[]
  });
  ok(appEntry.status===201&&appEntry.data.app.lifecycle==="draft","YSAS app catalog creates draft only");
  const appId=appEntry.data.app.id;
  const save=await call("/ysas/save","POST",{workspaceId,appId});
  ok(save.status===200&&save.data.executed===false,"YSAS add-to-library executes no untrusted binaries");
  const saved=await call("/ysas/saved?workspaceId="+workspaceId);
  ok(saved.status===200&&saved.data.saved.length===1,"YSAS saved apps correctly listed");
  const unauthorized=await call("/ysas/apps?workspaceId="+workspaceId,"GET",undefined,false);
  ok(unauthorized.status===401,"anonymous YSAS catalog denied");
  const removed=await call("/ysai/agents/"+agentId,"DELETE");
  ok(removed.status===200&&removed.data.deleted===true,"agent deletion works under owner authority");
  console.log(JSON.stringify({result:"PASS",tests:count,database:"ephemeral test database"}));
}
try{await main();await pool.end();process.exit(0);}
catch(error){
  console.error("YSAI integration failed: "+(error instanceof Error?error.stack:String(error)));
  await pool.end().catch(()=>{});
  process.exit(1);
}
