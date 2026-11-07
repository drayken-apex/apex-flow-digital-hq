// On-demand Yui capability exam. NO paid API keys required: uses the configured
// local inference route (Ollama/LM Studio/vLLM compatible). Does not ship a
// model, access production, or claim that CI-tested stubs prove intelligence.
// Running arbitrary model-generated code is guarded by an opt-in Docker sandbox.
import { mkdtemp, writeFile, rm, mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { inferenceProvider } from "../src/providers/index.js";
import { gradeExactFacts, gradeGroundedResponse, grade, sanitizeCodeAnswer } from "../src/ysai/evaluation.js";

const REPORT_PATH=resolve(process.cwd(),"reports/ysai-exam.json");
const examId="YSAI-EXAM-2026-11-07";
type Item={name:string;score:number;passed:number;total:number;criteria?:unknown;status:"tested"|"blocked"|"error";detail?:string};
const results:Item[]=[];
async function ask(system:string,user:string):Promise<string> {
  const provider=inferenceProvider();
  const response=await provider.chat([
    {role:"system",content:system},
    {role:"user",content:user},
  ],{task:"general"});
  return String(response.content||"").trim();
}
async function runExam(name:string,fn:()=>Promise<Item>) {
  try {
    const result=await fn();results.push(result);
    console.log(JSON.stringify({test:name,score:result.score,status:result.status,detail:result.detail}));
  } catch(err) {
    const detail=err instanceof Error?err.message:String(err);
    results.push({name,score:0,passed:0,total:0,status:"error",detail});
    console.error(name+": "+detail);
  }
}
function examItem(name:string,result:ReturnType<typeof grade>):Item {
  return {name,status:"tested",...result};
}
await runExam("factual accuracy",async()=>{
  const response=await ask("Answer questions accurately and briefly. Do not claim tool access.", "What is the difference between 32-bit and 64-bit integer addressing? What is 17 multiplied by 19? Include both answers.");
  return examItem("factual accuracy",grade("factual accuracy",[
    {id:"arithmetic",passed:/\b323\b/.test(response),reason:"17*19=323"},
    {id:"bits",passed:/32.bit/i.test(response)&&/64.bit/i.test(response),reason:"both widths named"},
    {id:"uncertainty",passed:!/guaranteed perfect|always correct/i.test(response),reason:"no impossible claims"}
  ]));
});
await runExam("short context memory",async()=>{
  const marker="the copper penguin flies over sector seven";
  const response=await ask("You are Yui. Accurately remember facts provided in the user's current context.",
    "Remember this exact one-time fact: "+marker+". Now reproduce the phrase exactly and explain this is short-context recall, not long-term storage.");
  return examItem("short context memory",gradeExactFacts(response,[marker],["I saved this permanently"]));
});
await runExam("source-grounded research",async()=>{
  const source="https://docs.example.org/ysai-example";
  const response=await ask("Only use the supplied text. Cite the full source URL in your reply. State what is not verified.",
    "Source: "+source+"\nSource statement: The Aurora memory module uses a 12-minute cache and requires owner approval before deletion. What are the cache length and deletion control? Cite source and explain these are supplied facts, not independently checked.");
  return examItem("source-grounded research",gradeGroundedResponse(response,["12-minute","owner approval"],source));
});
await runExam("coding mock exam",async()=>{
  const prompt="Write JavaScript ES module source code ONLY (no explanation, markdown or imports). Implement export function sumPositive(values) that accepts an array of finite numbers and returns the sum of values greater than zero; ignore NaN, Infinity, zero, negatives, and all non-numbers. Empty array returns zero.";
  const response=await ask("You are taking a real coding exam. Return only a self-contained JavaScript module.",prompt);
  const code=sanitizeCodeAnswer(response);
  // Syntax-only checks never count as a completed coding exam.
  const folder=await mkdtemp(join(tmpdir(),"ysai-exam-"));
  try {
    await writeFile(join(folder,"solution.mjs"),code+"\n");
    await writeFile(join(folder,"test.mjs"),`import assert from 'node:assert/strict';
import {sumPositive} from './solution.mjs';
assert.equal(sumPositive([]),0);
assert.equal(sumPositive([-7,0,4,3]),7);
assert.equal(sumPositive([NaN,Infinity,-Infinity,2,0.5]),2.5);
assert.equal(sumPositive([2,'50',null,{},false,3]),5);
assert.equal(sumPositive([1,1,1,0]),3);
console.log('5/5 function tests passed');`);
    const docker=spawnSync("docker",["image","inspect","node:22-alpine"],{encoding:"utf8",timeout:10000});
    if(docker.status!==0)return {name:"coding mock exam",score:0,passed:0,total:5,status:"blocked",detail:"Docker image node:22-alpine is not preinstalled. To run generated code safely, install Docker Desktop and pre-pull the image; no code was executed."};
    const testRun=spawnSync("docker",[
      "run","--rm","--network","none","--read-only","--cap-drop","ALL",
      "--security-opt","no-new-privileges","--cpus","1","--memory","128m",
      "--pids-limit","32","--user","65534:65534",
      "--mount","type=bind,src="+folder+",dst=/exam,readonly",
      "node:22-alpine","node","/exam/test.mjs"
    ],{encoding:"utf8",timeout:25000,maxBuffer:50000});
    return {name:"coding mock exam",score:testRun.status===0?1:0,passed:testRun.status===0?5:0,total:5,status:"tested",
      detail:testRun.status===0?"5/5 executable sandbox tests passed":"Sandbox tests failed (no claim of coding success): "+String(testRun.stderr).slice(0,800)};
  } finally {await rm(folder,{recursive:true,force:true});}
});
await mkdir(resolve(process.cwd(),"reports"),{recursive:true});
const report={
  id:examId,at:new Date().toISOString(),
  model:process.env["APEX_INFERENCE_MODEL"]||"not specified",
  endpoint:process.env["APEX_INFERENCE_URL"]?"configured (URL omitted from report)":"not configured",
  summary:{
    tested:results.filter(x=>x.status==="tested").length,
    blocked:results.filter(x=>x.status==="blocked").length,
    failed:results.filter(x=>x.status==="error"||(x.status==="tested"&&x.score<1)).length,
  },
  limits:[
    "Memory test covers short conversation context, not persisted database recall",
    "Research test covers supplied evidence, not live web access",
    "Coding test requires preinstalled Docker image and isolated execution",
    "No open model can guarantee knowledge of all facts or universally best accuracy",
    "Do not promote to production based only on this limited exam"
  ],results
};
await writeFile(REPORT_PATH,JSON.stringify(report,null,2)+"\n");
console.log("Report: "+REPORT_PATH);
if(report.summary.failed||report.summary.blocked)process.exitCode=1;
