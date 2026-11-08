// YSAI workspace registry: owner-controlled and isolated by verified identity.
// Never accepts an actor/owner ID supplied by a client. Agents are definitions,
// NOT evidence of background workers executing them.
import { Hono } from "hono";
import { z } from "zod";
import { one, query } from "../db.js";
import { HttpError, requireIdentity } from "../http.js";
import { publicWebsiteSnapshot } from "./web-snapshot.js";
import { publicSearch } from "./local-search.js";
import { env } from "../env.js";
import { yuiChat } from "../yui/runtime.js";

const app = new Hono();
const uuid = z.string().uuid();
const Workspace = z.object({
  name: z.string().trim().min(1).max(100),
  kind: z.enum(["personal","business","portfolio","research"]),
});
const Brain = z.object({
  workspaceId: uuid,
  name: z.string().trim().min(1).max(100),
  purpose: z.string().max(2000).default(""),
  modelRoute: z.enum(["general","development"]).default("general"),
});
const Agent = z.object({
  workspaceId: uuid,
  brainId: uuid.nullish(),
  name: z.string().trim().min(1).max(100),
  instruction: z.string().max(8000).default(""),
});
const Knowledge = z.object({
  workspaceId: uuid,
  title: z.string().trim().min(1).max(200),
  content: z.string().max(50000).default(""),
  sourceUrl: z.string().url().max(1500).optional(),
  sourceType: z.enum(["owner_text","url_reference"]),
}).refine((v) => v.sourceType === "owner_text" ? v.content.trim().length > 0 : Boolean(v.sourceUrl), "Source data missing");

async function parsed<T extends z.ZodTypeAny>(c: {req:{json:()=>Promise<unknown>}}, schema: T): Promise<z.infer<T>> {
  const payload = await c.req.json().catch(() => null);
  const result = schema.safeParse(payload);
  if (!result.success) throw new HttpError(400, "validation_failed", result.error.issues.map((v) => v.message).join("; "));
  return result.data;
}

export type Access = {
  owner_id: string;
  member_role: string | null;
  can_view_agents: boolean | null;
  can_manage_agents: boolean | null;
  can_view_brains: boolean | null;
  can_manage_brains: boolean | null;
  can_manage_knowledge: boolean | null;
  can_read_knowledge: boolean | null;
};
async function access(workspaceId: string, userId: string): Promise<Access> {
  if (!uuid.safeParse(workspaceId).success) throw new HttpError(400, "invalid_workspace_id");
  const result = await one<Access>(`
    SELECT w.owner_id::text,
       a.role AS member_role, a.can_view_agents, a.can_manage_agents, a.can_view_brains, a.can_manage_brains, a.can_manage_knowledge, a.can_read_knowledge
    FROM public.ysai_workspaces w
    LEFT JOIN public.ysai_access a ON a.workspace_id=w.id AND a.user_id=$2::uuid
    WHERE w.id=$1::uuid
  `, [workspaceId,userId]);
  if (!result || (result.owner_id !== userId && !result.member_role)) {
    // Hide existence of other people's workspaces.
    throw new HttpError(404, "workspace_not_found");
  }
  return result;
}
export function assertPermission(a: Access, userId: string, permission: "owner"|"agents"|"brains"|"agents_read"|"brains_read"|"knowledge"|"knowledge_write") {
  if (a.owner_id === userId) return;
  if (permission === "owner") throw new HttpError(403, "workspace_owner_required");
  if (permission === "agents" && a.can_manage_agents) return;
  if (permission === "agents_read" && (a.can_view_agents || a.can_manage_agents)) return;
  if (permission === "brains" && a.can_manage_brains) return;
  if (permission === "brains_read" && (a.can_view_brains || a.can_manage_brains)) return;
  if (permission === "knowledge" && a.can_read_knowledge) return;
  if (permission === "knowledge_write" && a.can_manage_knowledge) return;
  throw new HttpError(403, "workspace_permission_denied");
}
async function ownWorkspace(workspaceId: string, userId: string) {
  const row = await access(workspaceId,userId);
  assertPermission(row,userId,"owner");
}
const strId = (input: string) => {
  if (!uuid.safeParse(input).success) throw new HttpError(400,"invalid_id");
  return input;
};

app.get("/workspaces", async (c) => {
  const identity = await requireIdentity(c);
  const rows = await query(`
    SELECT w.id,w.name,w.kind,w.owner_id,w.created_at,
      CASE WHEN w.owner_id=$1::uuid THEN 'owner' ELSE a.role END AS role
    FROM public.ysai_workspaces w
    LEFT JOIN public.ysai_access a ON a.workspace_id=w.id AND a.user_id=$1::uuid
    WHERE w.owner_id=$1::uuid OR a.user_id=$1::uuid
    ORDER BY w.created_at DESC LIMIT 100
  `,[identity.user_id]);
  return c.json({ workspaces: rows });
});
// Owner/user profile is bound to the authenticated subject. No client can
// supply a user ID or promote itself to platform owner via this route.
app.get("/profile",async(c)=>{
  const identity=await requireIdentity(c);
  const profile=await one<{display_name:string;about:string;time_zone:string;updated_at:string}>(`
    SELECT display_name,about,time_zone,updated_at
    FROM public.ysai_user_profiles WHERE user_id=$1::uuid`,[identity.user_id]);
  return c.json({profile:profile??{display_name:identity.email?.split("@")[0]??"Yui owner",
    about:"",time_zone:"America/Chicago"},
    identity:{userId:identity.user_id,email:identity.email,
      role:identity.role,owner:identity.owner,
      authSource:identity.auth_source}});
});
app.post("/profile",async(c)=>{
  const identity=await requireIdentity(c);
  const data=await parsed(c,z.object({
    displayName:z.string().trim().min(1).max(100),
    about:z.string().max(600).default(""),
    timeZone:z.string().trim().min(3).max(80)
  }));
  try{new Intl.DateTimeFormat("en",{timeZone:data.timeZone});}
  catch{throw new HttpError(400,"invalid_timezone");}
  const profile=await one(`
    INSERT INTO public.ysai_user_profiles(user_id,display_name,about,time_zone)
    VALUES($1::uuid,$2,$3,$4)
    ON CONFLICT(user_id) DO UPDATE SET
      display_name=EXCLUDED.display_name,about=EXCLUDED.about,
      time_zone=EXCLUDED.time_zone,updated_at=now()
    RETURNING display_name,about,time_zone,updated_at`,
    [identity.user_id,data.displayName,data.about,data.timeZone]);
  return c.json({profile,note:"This profile belongs only to your verified YSAI account."});
});
app.post("/workspaces", async (c) => {
  const identity = await requireIdentity(c);
  const data = await parsed(c, Workspace);
  const row = await one(`
    INSERT INTO public.ysai_workspaces(name,kind,owner_id)
    VALUES($1,$2,$3::uuid) RETURNING id,name,kind,created_at
  `,[data.name,data.kind,identity.user_id]);
  return c.json({workspace:row},201);
});
app.get("/workspaces/:id", async(c)=>{
  const identity=await requireIdentity(c);
  const id=strId(c.req.param("id"));
  await access(id,identity.user_id);
  const workspace=await one("SELECT id,name,kind,created_at FROM public.ysai_workspaces WHERE id=$1::uuid",[id]);
  return c.json({workspace});
});

// Workspace-scoped chat: no unscoped business tools or owner global memory.
app.post("/chat", async(c)=>{
  const identity=await requireIdentity(c);
  const data=await parsed(c,z.object({
    workspaceId:uuid,
    messages:z.array(z.object({
      role:z.enum(["user","assistant"]),
      content:z.string().min(1).max(12000)
    })).min(1).max(20)
  }));
  const rights=await access(data.workspaceId,identity.user_id);
  const canRead=rights.owner_id===identity.user_id||rights.can_read_knowledge===true;
  const rows=canRead?await query<{
    title:string;source_url:string|null;source_type:string;content:string
  }>(`SELECT title,source_url,source_type,left(content,4000) AS content
       FROM public.ysai_knowledge WHERE workspace_id=$1::uuid
       AND source_type IN ('owner_text','website_snapshot')
       ORDER BY created_at DESC LIMIT 30`,[data.workspaceId]):[];
  const queryText=data.messages[data.messages.length-1]?.content.toLowerCase()??"";
  const keywords=(queryText.match(/[a-z0-9_-]{4,}/g)||[]).slice(0,35);
  const relevant=rows.map(row=>({
    ...row,
    score:keywords.reduce((n,key)=>n+(row.title.toLowerCase().includes(key)?5:0)
        +(row.content.toLowerCase().includes(key)?1:0),0)
  })).sort((a,b)=>b.score-a.score).slice(0,6);
  const context=JSON.stringify(relevant.map(row=>({
    title:row.title,source:row.source_url??"owner-provided text",type:row.source_type,
    excerpt:row.content.slice(0,1900)
  }))).slice(0,12000);
  const result=await yuiChat({
    messages:data.messages,
    userId:identity.user_id,
    scoped:true,
    disableTools:true,
    worldContext:context
  });
  return c.json({
    ...result,workspaceId:data.workspaceId,
    sources:relevant.filter(r=>r.source_url).map(r=>({title:r.title,url:r.source_url})),
    note:"Only this workspace's readable sources were provided. No cross-workspace tools or global memory were accessed."
  });
});
// Search is request-scoped and read-only. Saved source citations remain under
// the selected workspace's owner-controlled knowledge vault.
app.post("/research", async(c)=>{
  const identity=await requireIdentity(c);
  const data=await parsed(c,z.object({
    workspaceId:uuid,
    query:z.string().trim().min(3).max(250)
  }));
  assertPermission(await access(data.workspaceId,identity.user_id),identity.user_id,"knowledge");
  if(!env.ysaiSearxngUrl)throw new HttpError(503,"local_search_unconfigured",
    "Configure a running local SearXNG service in YSAI_SEARXNG_URL.");
  try{
    const result=await publicSearch({baseUrl:env.ysaiSearxngUrl,query:data.query,max:10});
    return c.json({...result,workspaceId:data.workspaceId,
      note:"Live result snippets and citations only; pages are not automatically trusted, saved or executed."});
  }catch(e){
    throw new HttpError(502,"local_search_failed",e instanceof Error?e.message:String(e));
  }
});
app.get("/agents", async(c)=>{
  const identity=await requireIdentity(c);
  const workspaceId=strId(c.req.query("workspaceId")??"");
  assertPermission(await access(workspaceId,identity.user_id),identity.user_id,"agents_read");
  const agents=await query("SELECT id,workspace_id,brain_id,name,instruction,status,created_at,updated_at FROM public.ysai_agents WHERE workspace_id=$1::uuid ORDER BY created_at DESC LIMIT 200",[workspaceId]);
  return c.json({agents});
});
app.post("/agents", async(c)=>{
  const identity=await requireIdentity(c);
  const data=await parsed(c,Agent);
  assertPermission(await access(data.workspaceId,identity.user_id),identity.user_id,"agents");
  if(data.brainId) {
    const exists=await one("SELECT id FROM public.ysai_brains WHERE id=$1::uuid AND workspace_id=$2::uuid",[data.brainId,data.workspaceId]);
    if(!exists)throw new HttpError(400,"brain_not_in_workspace");
  }
  const agent=await one(`
    INSERT INTO public.ysai_agents(workspace_id,brain_id,name,instruction,created_by)
    VALUES($1::uuid,$2::uuid,$3,$4,$5::uuid)
    RETURNING id,workspace_id,brain_id,name,instruction,status,created_at
  `,[data.workspaceId,data.brainId??null,data.name,data.instruction,identity.user_id]);
  return c.json({agent,note:"Created in DRAFT. No background work was started."},201);
});
// A real, synchronous, one-task agent run. No unapproved tools, browsing,
// phone calls or persistent background workers; model replies are auditable.
app.post("/agents/:id/run",async(c)=>{
  const identity=await requireIdentity(c);
  const agentId=strId(c.req.param("id"));
  const data=await parsed(c,z.object({objective:z.string().trim().min(3).max(2000)}));
  const agent=await one<{workspace_id:string;name:string;instruction:string;status:string}>(`
    SELECT workspace_id::text,name,instruction,status
    FROM public.ysai_agents WHERE id=$1::uuid`,[agentId]);
  if(!agent)throw new HttpError(404,"agent_not_found");
  assertPermission(await access(agent.workspace_id,identity.user_id),identity.user_id,"agents");
  if(agent.status==="paused")throw new HttpError(409,"agent_paused");
  const mission=JSON.stringify({agent:agent.name,mission:agent.instruction.slice(0,8000),
    workspaceId:agent.workspace_id,requester:identity.user_id,
    rules:"Manual, read-only model reasoning only. Do not claim to have sent messages, edited files, paid invoices, changed dispatch, or executed tools. Ask for approval before actions."});
  const answer=await yuiChat({
    messages:[{role:"user",content:data.objective}],
    userId:identity.user_id,scoped:true,disableTools:true,worldContext:mission
  });
  const reply=String(answer.reply||"");
  if(!reply)throw new HttpError(502,"empty_agent_response");
  const run=await one<{id:string;created_at:string}>(`
    INSERT INTO public.ysai_agent_runs(workspace_id,agent_id,requested_by,objective,result,model_runtime)
    VALUES($1::uuid,$2::uuid,$3::uuid,$4,$5,$6)
    RETURNING id::text,created_at::text`,
    [agent.workspace_id,agentId,identity.user_id,data.objective,reply.slice(0,200000),
    String(answer.runtime||"inference").slice(0,200)]);
  return c.json({runId:run?.id,createdAt:run?.created_at,reply,
    runtime:answer.runtime,agentName:agent.name,
    note:"Real inference completed; no background tasks or external actions were executed."});
});
app.get("/agents/:id/runs",async(c)=>{
  const identity=await requireIdentity(c);
  const agentId=strId(c.req.param("id"));
  const agent=await one<{workspace_id:string}>(`
    SELECT workspace_id::text FROM public.ysai_agents WHERE id=$1::uuid`,[agentId]);
  if(!agent)throw new HttpError(404,"agent_not_found");
  assertPermission(await access(agent.workspace_id,identity.user_id),identity.user_id,"agents_read");
  const runs=await query(`SELECT id,objective,left(result,4000) AS result,
    model_runtime,created_at FROM public.ysai_agent_runs
    WHERE agent_id=$1::uuid ORDER BY created_at DESC LIMIT 20`,[agentId]);
  return c.json({runs});
});
app.patch("/agents/:id", async(c)=>{
  const identity=await requireIdentity(c);
  const id=strId(c.req.param("id"));
  const row=await one<{workspace_id:string}>("SELECT workspace_id::text FROM public.ysai_agents WHERE id=$1::uuid",[id]);
  if(!row)throw new HttpError(404,"agent_not_found");
  assertPermission(await access(row.workspace_id,identity.user_id),identity.user_id,"agents");
  const data=await parsed(c,z.object({
    name:z.string().trim().min(1).max(100).optional(),
    instruction:z.string().max(8000).optional(),
    status:z.enum(["draft","paused"]).optional(),
    brainId:uuid.nullable().optional()
  }));
  if(data.brainId) {
    const exists=await one("SELECT id FROM public.ysai_brains WHERE id=$1::uuid AND workspace_id=$2::uuid",[data.brainId,row.workspace_id]);
    if(!exists)throw new HttpError(400,"brain_not_in_workspace");
  }
  const agent=await one(`
    UPDATE public.ysai_agents SET name=COALESCE($2,name),instruction=COALESCE($3,instruction),
      status=COALESCE($4,status),
      brain_id=CASE WHEN $5::boolean THEN $6::uuid ELSE brain_id END,
      updated_at=now() WHERE id=$1::uuid
    RETURNING id,workspace_id,brain_id,name,instruction,status,updated_at
  `,[id,data.name??null,data.instruction??null,data.status??null,data.brainId!==undefined,data.brainId??null]);
  return c.json({agent});
});
app.delete("/agents/:id", async(c)=>{
  const identity=await requireIdentity(c);
  const id=strId(c.req.param("id"));
  const row=await one<{workspace_id:string}>("SELECT workspace_id::text FROM public.ysai_agents WHERE id=$1::uuid",[id]);
  if(!row)throw new HttpError(404,"agent_not_found");
  assertPermission(await access(row.workspace_id,identity.user_id),identity.user_id,"agents");
  await query("DELETE FROM public.ysai_agents WHERE id=$1::uuid",[id]);
  return c.json({deleted:true,id});
});
app.get("/brains",async(c)=>{
  const identity=await requireIdentity(c);
  const workspaceId=strId(c.req.query("workspaceId")??"");
  assertPermission(await access(workspaceId,identity.user_id),identity.user_id,"brains_read");
  const brains=await query("SELECT id,workspace_id,name,purpose,model_route,created_at FROM public.ysai_brains WHERE workspace_id=$1::uuid ORDER BY created_at DESC LIMIT 200",[workspaceId]);
  return c.json({brains});
});
app.post("/brains",async(c)=>{
  const identity=await requireIdentity(c);
  const data=await parsed(c,Brain);
  assertPermission(await access(data.workspaceId,identity.user_id),identity.user_id,"brains");
  const brain=await one(`
    INSERT INTO public.ysai_brains(workspace_id,name,purpose,model_route,created_by)
    VALUES($1::uuid,$2,$3,$4,$5::uuid)
    RETURNING id,workspace_id,name,purpose,model_route,created_at
  `,[data.workspaceId,data.name,data.purpose,data.modelRoute,identity.user_id]);
  return c.json({brain,note:"A brain routes to configured inference. No new model was trained."},201);
});
app.delete("/brains/:id",async(c)=>{
  const identity=await requireIdentity(c);
  const id=strId(c.req.param("id"));
  const row=await one<{workspace_id:string}>("SELECT workspace_id::text FROM public.ysai_brains WHERE id=$1::uuid",[id]);
  if(!row)throw new HttpError(404,"brain_not_found");
  assertPermission(await access(row.workspace_id,identity.user_id),identity.user_id,"brains");
  await query("DELETE FROM public.ysai_brains WHERE id=$1::uuid",[id]);
  return c.json({deleted:true,id});
});
// Owner-authorized bounded snapshot of a *public* HTTPS page. Saved with
// provenance; it is not an unrestricted crawler or a website login browser.
app.post("/review-site", async (c) => {
  const identity=await requireIdentity(c);
  const data=await parsed(c,z.object({
    workspaceId:uuid,
    title:z.string().trim().min(1).max(200),
    url:z.string().url().max(1500),
  }));
  assertPermission(await access(data.workspaceId,identity.user_id),identity.user_id,"knowledge_write");
  let snapshot: Awaited<ReturnType<typeof publicWebsiteSnapshot>>;
  try { snapshot=await publicWebsiteSnapshot(data.url); }
  catch(err) { throw new HttpError(422,"site_review_failed",err instanceof Error?err.message:String(err)); }
  const item=await one(`
    INSERT INTO public.ysai_knowledge(workspace_id,title,content,source_url,source_type,created_by)
    VALUES($1::uuid,$2,$3,$4,'website_snapshot',$5::uuid)
    RETURNING id,title,source_url,source_type,created_at
  `,[data.workspaceId,data.title,snapshot.content,snapshot.url,identity.user_id]);
  return c.json({
    item,readableCharacters:snapshot.content.length,
    fetchedAt:snapshot.fetchedAt,bytes:snapshot.bytes,
    note:"Public page text snapshot stored. This was one bounded page; links, private pages, scripts and images were not analyzed."
  },201);
});
app.get("/knowledge",async(c)=>{
  const identity=await requireIdentity(c);
  const workspaceId=strId(c.req.query("workspaceId")??"");
  assertPermission(await access(workspaceId,identity.user_id),identity.user_id,"knowledge");
  const items=await query("SELECT id,title,source_url,source_type,created_at FROM public.ysai_knowledge WHERE workspace_id=$1::uuid ORDER BY created_at DESC LIMIT 100",[workspaceId]);
  return c.json({items});
});
app.post("/knowledge",async(c)=>{
  const identity=await requireIdentity(c);
  const data=await parsed(c,Knowledge);
  assertPermission(await access(data.workspaceId,identity.user_id),identity.user_id,"knowledge_write");
  // URL references are bookmarks: no server-side fetch, no arbitrary website
  // execution and no claim of learning the contents.
  if(data.sourceUrl && !data.sourceUrl.startsWith("https://")) throw new HttpError(400,"https_required");
  const item=await one(`
    INSERT INTO public.ysai_knowledge(workspace_id,title,content,source_url,source_type,created_by)
    VALUES($1::uuid,$2,$3,$4,$5,$6::uuid)
    RETURNING id,title,source_url,source_type,created_at
  `,[data.workspaceId,data.title,data.content,data.sourceUrl??null,data.sourceType,identity.user_id]);
  return c.json({item,note:data.sourceType==="url_reference"?"URL saved as a reference; website content has NOT been fetched.":"Owner-provided source text saved."},201);
});
app.get("/knowledge/:id",async(c)=>{
  const identity=await requireIdentity(c);
  const id=strId(c.req.param("id"));
  const item=await one<{workspace_id:string}>("SELECT workspace_id::text FROM public.ysai_knowledge WHERE id=$1::uuid",[id]);
  if(!item)throw new HttpError(404,"knowledge_not_found");
  assertPermission(await access(item.workspace_id,identity.user_id),identity.user_id,"knowledge");
  const full=await one("SELECT id,title,source_url,source_type,content,created_at FROM public.ysai_knowledge WHERE id=$1::uuid",[id]);
  return c.json({item:full});
});
app.delete("/knowledge/:id",async(c)=>{
  const identity=await requireIdentity(c);
  const id=strId(c.req.param("id"));
  const item=await one<{workspace_id:string}>("SELECT workspace_id::text FROM public.ysai_knowledge WHERE id=$1::uuid",[id]);
  if(!item)throw new HttpError(404,"knowledge_not_found");
  await ownWorkspace(item.workspace_id,identity.user_id);
  await query("DELETE FROM public.ysai_knowledge WHERE id=$1::uuid",[id]);
  return c.json({deleted:true,id});
});
app.get("/links",async(c)=>{
  const identity=await requireIdentity(c);
  const workspaceId=strId(c.req.query("workspaceId")??"");
  assertPermission(await access(workspaceId,identity.user_id),identity.user_id,"knowledge");
  const links=await query(`SELECT id,from_id,to_id,relation,created_at FROM public.ysai_knowledge_links
    WHERE workspace_id=$1::uuid ORDER BY created_at DESC LIMIT 200`,[workspaceId]);
  return c.json({links});
});
app.post("/links",async(c)=>{
  const identity=await requireIdentity(c);
  const data=await parsed(c,z.object({
    workspaceId:uuid,fromId:uuid,toId:uuid,
    relation:z.string().trim().min(1).max(80).default("related")
  }));
  assertPermission(await access(data.workspaceId,identity.user_id),identity.user_id,"knowledge_write");
  if(data.fromId===data.toId)throw new HttpError(400,"cannot_link_a_source_to_itself");
  const count=await one<{n:string}>(`SELECT count(*)::text AS n FROM public.ysai_knowledge
     WHERE workspace_id=$1::uuid AND id IN ($2::uuid,$3::uuid)`,[data.workspaceId,data.fromId,data.toId]);
  if(Number(count?.n)!==2)throw new HttpError(400,"both_sources_must_belong_to_workspace");
  const link=await one(`INSERT INTO public.ysai_knowledge_links(workspace_id,from_id,to_id,relation,created_by)
      VALUES($1::uuid,$2::uuid,$3::uuid,$4,$5::uuid)
      ON CONFLICT(workspace_id,from_id,to_id) DO UPDATE SET relation=excluded.relation
      RETURNING id,from_id,to_id,relation`,[data.workspaceId,data.fromId,data.toId,data.relation,identity.user_id]);
  return c.json({link});
});
app.delete("/links/:id",async(c)=>{
  const identity=await requireIdentity(c);
  const id=strId(c.req.param("id"));
  const result=await one<{workspace_id:string}>(`SELECT workspace_id::text FROM public.ysai_knowledge_links WHERE id=$1::uuid`,[id]);
  if(!result)throw new HttpError(404,"link_not_found");
  assertPermission(await access(result.workspace_id,identity.user_id),identity.user_id,"knowledge_write");
  await query(`DELETE FROM public.ysai_knowledge_links WHERE id=$1::uuid`,[id]);
  return c.json({deleted:true,id});
});
app.get("/access",async(c)=>{
  const identity=await requireIdentity(c);
  const workspaceId=strId(c.req.query("workspaceId")??"");
  await ownWorkspace(workspaceId,identity.user_id);
  const users=await query("SELECT user_id,role,can_view_agents,can_manage_agents,can_view_brains,can_manage_brains,can_manage_knowledge,can_read_knowledge,created_at FROM public.ysai_access WHERE workspace_id=$1::uuid ORDER BY created_at",[workspaceId]);
  return c.json({users});
});
app.post("/access",async(c)=>{
  const identity=await requireIdentity(c);
  const data=await parsed(c,z.object({
    workspaceId:uuid,userId:uuid,
    role:z.enum(["admin","operator","member","viewer"]),
    canViewAgents:z.boolean().default(false),
    canManageAgents:z.boolean().default(false),
    canViewBrains:z.boolean().default(false),
    canManageBrains:z.boolean().default(false),
    canManageKnowledge:z.boolean().default(false),
    canReadKnowledge:z.boolean().default(true),
  }));
  await ownWorkspace(data.workspaceId,identity.user_id);
  if(data.userId===identity.user_id)throw new HttpError(400,"owner_cannot_delegate_to_self");
  // Admin is a workspace designation, never platform ownership.
  const user=await one(`
    INSERT INTO public.ysai_access(workspace_id,user_id,role,can_view_agents,can_manage_agents,can_view_brains,can_manage_brains,can_manage_knowledge,can_read_knowledge)
    VALUES($1::uuid,$2::uuid,$3,$4,$5,$6,$7,$8,$9)
    ON CONFLICT(workspace_id,user_id) DO UPDATE SET
    role=excluded.role,can_view_agents=excluded.can_view_agents,can_manage_agents=excluded.can_manage_agents,
    can_view_brains=excluded.can_view_brains,can_manage_brains=excluded.can_manage_brains,can_manage_knowledge=excluded.can_manage_knowledge,
    can_read_knowledge=excluded.can_read_knowledge
    RETURNING user_id,role,can_view_agents,can_manage_agents,can_view_brains,can_manage_brains,can_manage_knowledge,can_read_knowledge
  `,[data.workspaceId,data.userId,data.role,data.canViewAgents,data.canManageAgents,data.canViewBrains,data.canManageBrains,data.canManageKnowledge,data.canReadKnowledge]);
  return c.json({user,note:"Grant applies only inside selected workspace."});
});
app.delete("/access/:id",async(c)=>{
  const identity=await requireIdentity(c);
  const workspaceId=strId(c.req.query("workspaceId")??"");
  await ownWorkspace(workspaceId,identity.user_id);
  const userId=strId(c.req.param("id"));
  await query("DELETE FROM public.ysai_access WHERE workspace_id=$1::uuid AND user_id=$2::uuid",[workspaceId,userId]);
  return c.json({revoked:true});
});
export { access as workspaceAccess };
export default app;
