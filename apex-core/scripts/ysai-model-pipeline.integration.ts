// Verify that real HTTP/Core/PostgreSQL/Yui/memory plumbing works with an
// explicitly fake local inference server. This does not grade model intelligence.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { Pool } from "pg";

const url=process.env["DATABASE_URL"]??"";
const token=process.env["APEX_OWNER_BOOTSTRAP_TOKEN"]??"";
if(process.env["APEX_ENV"]!=="test"||!url.includes("/ysai_test")||
   process.env["APEX_OWNER_EMAIL"]!=="owner@example.test"||
   !token.startsWith("YSAI_CI_ONLY_")||token.length<32)
  throw new Error("Refusing to run outside synthetic CI test identity/database.");

type Msg={role:string;content:string;tool_calls?:unknown};
const prompts:Msg[][]=[];
const mock=createServer(async(req,res)=>{
  let raw="";
  try{
    if(req.method!=="POST"||req.url!=="/v1/chat/completions") {
      res.writeHead(404).end();return;
    }
    for await (const chunk of req) {
      raw+=String(chunk);
      if(raw.length>120000){res.writeHead(413).end();return;}
    }
    const parsed=JSON.parse(raw) as {model:string;messages:Msg[];tools?:unknown};
    assert.equal(parsed.model,"ysai-ci-model");
    prompts.push(parsed.messages);
    const combined=parsed.messages.map(m=>String(m.content||"")).join("\n");
    if(combined.includes("CI_MODEL_OUTAGE_MARKER")) {
      res.writeHead(503,{"Content-Type":"application/json"}).end('{"error":"synthetic outage"}');
      return;
    }
    const count=prompts.length;
    res.writeHead(200,{"Content-Type":"application/json"});
    res.end(JSON.stringify({
      choices:[{message:{role:"assistant",content:"CI mock model response "+count}}]
    }));
  }catch(e){
    res.writeHead(400,{"Content-Type":"application/json"});
    res.end(JSON.stringify({error:String(e)}));
  }
});
const pool=new Pool({connectionString:url,ssl:undefined});
let passed=0;
function check(condition:unknown,label:string){
  assert.ok(condition,label);passed++;console.log("ok "+passed+" "+label);
}
const owner="YSAI_CI_ONLY_AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";
async function main(){
  if(token!==owner)throw new Error("CI token mismatch");
  for(const file of ["006_ysai_platform.sql","007_ysas_app_catalog.sql","008_ysai_conversations.sql","009_ysai_mail_identity.sql","010_ysai_owner_vault.sql","011_ysai_owner_trusted_devices.sql","012_ysai_profiles_agent_runs.sql"]){
    await pool.query(await readFile(resolve(process.cwd(),"sql",file),"utf8"));
  }
  const address=await new Promise<{port:number}>((resolveListen,reject)=>{
    mock.once("error",reject);
    mock.listen(0,"127.0.0.1",()=>{
      const a=mock.address();
      if(!a||typeof a==="string")reject(new Error("Mock not bound"));
      else resolveListen({port:a.port});
    });
  });
  // Environment must be assigned BEFORE the Apex Core env module is imported.
  process.env["APEX_INFERENCE_URL"]="http://127.0.0.1:"+address.port+"/v1";
  process.env["APEX_INFERENCE_MODEL"]="ysai-ci-model";
  process.env["APEX_ALLOW_LOVABLE_GATEWAY"]="false";
  const {default:app}=await import("../src/index.js");
  async function call(route:string,method="GET",payload?:unknown) {
    const response=await app.request("http://127.0.0.1:8787"+route,{
      method,headers:{"Content-Type":"application/json","Authorization":"Bearer "+token},
      ...(payload===undefined?{}:{body:JSON.stringify(payload)})
    });
    return {status:response.status,data:await response.json() as Record<string,any>};
  }
  const a=await call("/ysai/workspaces","POST",{name:"Research world A",kind:"research"});
  const b=await call("/ysai/workspaces","POST",{name:"Private world B",kind:"research"});
  check(a.status===201&&b.status===201,"created two owner-isolated knowledge worlds");
  const idA=a.data.workspace.id,idB=b.data.workspace.id;
  const savedA=await call("/ysai/knowledge","POST",{
    workspaceId:idA,title:"Aurora archive A",sourceType:"owner_text",
    content:"Aurora cache retention is 12 minutes, and deletion needs owner approval.",
    sourceUrl:"https://docs.example.org/aurora"
  });
  const savedB=await call("/ysai/knowledge","POST",{
    workspaceId:idB,title:"SECRET_B_DIFFERENT_WORLD",sourceType:"owner_text",
    content:"Aurora information SECRET_B_CONTENT must never appear in world A.",
  });
  check(savedA.status===201&&savedB.status===201,"saved different sources per world");
  const first=await call("/ysai/chat/session","POST",{
    workspaceId:idA,message:"What is the Aurora cache retention and deletion rule?"
  });
  check(first.status===200&&first.data.persisted===true,"model response persisted using real chat route");
  check(first.data.sources?.some((s:{url:string})=>s.url==="https://docs.example.org/aurora"),
    "source provenance included in response");
  const captured=prompts.at(-1)??[];
  const promptText=captured.map(m=>m.content).join("\n");
  check(promptText.includes("12 minutes")&&promptText.includes("owner approval"),
    "relevant workspace evidence supplied to inference");
  check(!promptText.includes("SECRET_B_CONTENT")&&!promptText.includes("SECRET_B_DIFFERENT_WORLD"),
    "other workspace knowledge never enters model prompt");
  check(!captured.some(m=>m.role==="system"&&m.content.includes("AGENT_APPROVAL_TOKEN")),
    "no synthetic unauthorized capability strings added");
  const second=await call("/ysai/chat/session","POST",{
    workspaceId:idA,conversationId:first.data.conversationId,
    message:"Please summarize our previous discussion of Aurora."
  });
  check(second.status===200&&second.data.conversationId===first.data.conversationId,
    "same conversation continues without client-supplied transcript");
  const secondPrompt=prompts.at(-1)??[];
  check(secondPrompt.some(m=>m.role==="user"&&m.content.includes("retention")),
    "conversation history reread from PostgreSQL rather than trusting the client");
  const stored=await call("/ysai/conversations/"+first.data.conversationId+"?workspaceId="+idA);
  check(stored.status===200&&stored.data.messages.filter((m:{role:string})=>m.role==="assistant").length===2,
    "both assistant replies durably stored");
  const cross=await call("/ysai/conversations/"+first.data.conversationId+"?workspaceId="+idB);
  check(cross.status===404,"conversation cannot be opened via another world ID");
  const outage=await call("/ysai/chat/session","POST",{
    workspaceId:idA,message:"CI_MODEL_OUTAGE_MARKER"
  });
  check(outage.status===503&&outage.data.error==="inference_unavailable",
    "model outage reported without fabricating an answer");
  const afterOutage=await call("/ysai/conversations/"+outage.data.conversationId+"?workspaceId="+idA);
  check(afterOutage.status===200&&afterOutage.data.messages.some((m:{role:string})=>m.role==="system_error"),
    "outage and user request retained for recovery");
  console.log(JSON.stringify({result:"PASS",checks:passed,mockModel:true,paidApiCalls:0}));
}
let succeeded=false;
try {
  await main();
  succeeded=true;
} catch(error) {
  console.error("YSAI pipeline failed: "+(error instanceof Error?error.stack:String(error)));
} finally {
  await pool.end().catch(()=>{});
  await new Promise<void>(resolveClose=>mock.close(()=>resolveClose()));
}
// Importing Apex Core also starts the real HTTP listener. A CI integration
// script must explicitly exit after reporting its result, not hang indefinitely.
process.exit(succeeded?0:1);
