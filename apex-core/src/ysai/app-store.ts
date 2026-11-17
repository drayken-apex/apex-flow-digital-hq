// YSAS: owner-controlled app metadata and workspace shortcuts. This registry
// NEVER downloads/runs arbitrary binaries or grants requested permissions.
import { Hono } from "hono";
import { z } from "zod";
import { one, query } from "../db.js";
import { requireIdentity, HttpError } from "../http.js";

const app=new Hono();
const UUID=z.string().uuid();
const sourceSchema=z.object({
  workspaceId:UUID,
  slug:z.string().regex(/^[a-z0-9][a-z0-9-]{1,63}$/),
  name:z.string().trim().min(2).max(120),
  description:z.string().max(3000).default(""),
  appType:z.enum(["web","source","desktop"]),
  sourceRepo:z.string().url().max(1500).nullish(),
  sourceRef:z.string().max(64).nullish(),
  launchUrl:z.string().url().max(1500).nullish(),
  targetPlatform:z.enum(["any","windows","linux","macos","web"]).default("any"),
  sha256:z.string().regex(/^[a-f0-9]{64}$/).nullish(),
  permissions:z.array(z.enum(["files.read.selected","network.public","notifications","clipboard.write","voice.speak"])).max(12).default([]),
});
type Membership={owner_id:string;role:string|null};
async function membership(workspaceId:string,userId:string):Promise<Membership> {
  if(!UUID.safeParse(workspaceId).success)throw new HttpError(400,"invalid_workspace");
  const membership=await one<Membership>(`
    SELECT w.owner_id::text,a.role FROM public.ysai_workspaces w
    LEFT JOIN public.ysai_access a ON a.workspace_id=w.id AND a.user_id=$2::uuid
    WHERE w.id=$1::uuid
  `,[workspaceId,userId]);
  if(!membership||(membership.owner_id!==userId&&!membership.role))throw new HttpError(404,"workspace_not_found");
  return membership;
}
function publicGitHubRepo(input:string) {
  const u=new URL(input);
  if(u.protocol!=="https:"||u.username||u.password||u.port||u.search||u.hash||
      u.hostname.toLowerCase()!=="github.com"||
      !/^\/[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+\/?$/.test(u.pathname)) {
    throw new HttpError(400,"unsupported_source_repository","Use a GitHub owner/repo HTTPS URL.");
  }
  return "https://github.com"+u.pathname.replace(/\/$/,"");
}
function publicLaunchUrl(input:string) {
  const u=new URL(input);
  if(u.protocol!=="https:"||u.username||u.password||u.port||!u.hostname.includes(".")||
    u.hostname==="localhost"||u.hostname.endsWith(".local")||u.hostname.endsWith(".internal")||
    /^\d+\.\d+\.\d+\.\d+$/.test(u.hostname))
    throw new HttpError(400,"unsafe_app_launch_url");
  return u.toString();
}
async function body<T extends z.ZodTypeAny>(c:{req:{json:()=>Promise<unknown>}},schema:T):Promise<z.infer<T>> {
  const parsed=schema.safeParse(await c.req.json().catch(()=>null));
  if(!parsed.success)throw new HttpError(400,"invalid_app_manifest");
  return parsed.data;
}
app.get("/apps",async(c)=>{
  const identity=await requireIdentity(c);
  const workspaceId=UUID.parse(c.req.query("workspaceId"));
  await membership(workspaceId,identity.user_id);
  const apps=await query(`SELECT id,slug,name,description,app_type,source_repo,source_ref,
    launch_url,target_platform,permission_manifest,sha256,lifecycle,created_at
    FROM public.ysas_apps WHERE workspace_id=$1::uuid
    ORDER BY created_at DESC LIMIT 100`,[workspaceId]);
  return c.json({apps});
});
app.post("/apps",async(c)=>{
  const identity=await requireIdentity(c);
  const data=await body(c,sourceSchema);
  const member=await membership(data.workspaceId,identity.user_id);
  if(member.owner_id!==identity.user_id)throw new HttpError(403,"workspace_owner_required");
  const sourceRepo=data.sourceRepo?publicGitHubRepo(data.sourceRepo):null;
  const launchUrl=data.launchUrl?publicLaunchUrl(data.launchUrl):null;
  if(data.appType==="web"&&!launchUrl)throw new HttpError(400,"web_app_requires_https_launch_url");
  if(data.appType!=="web"&&!sourceRepo)throw new HttpError(400,"source_repo_required");
  if(data.appType==="desktop"&&!data.sha256)throw new HttpError(400,"desktop_app_requires_integrity_digest");
  const item=await one(`INSERT INTO public.ysas_apps
    (workspace_id,slug,name,description,app_type,source_repo,source_ref,
      launch_url,target_platform,permission_manifest,sha256,owner_id)
    VALUES($1::uuid,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb,$11,$12::uuid)
    RETURNING id,slug,name,description,app_type,lifecycle,target_platform,permission_manifest,created_at`,[
    data.workspaceId,data.slug,data.name,data.description,data.appType,sourceRepo,
    data.sourceRef??null,launchUrl,data.targetPlatform,
    JSON.stringify(data.permissions),data.sha256??null,identity.user_id
  ]);
  return c.json({
    app:item,
    note:"App recorded in DRAFT. No binary was downloaded, installed, reviewed or executed."
  },201);
});
app.post("/save",async(c)=>{
  const identity=await requireIdentity(c);
  const data=await body(c,z.object({workspaceId:UUID,appId:UUID}));
  await membership(data.workspaceId,identity.user_id);
  const listed=await one<{id:string;lifecycle:string}>(`
    SELECT id,lifecycle FROM public.ysas_apps WHERE id=$1::uuid AND workspace_id=$2::uuid
  `,[data.appId,data.workspaceId]);
  if(!listed)throw new HttpError(404,"app_not_found");
  // Creating a shortcut to a DRAFT is okay only with explicit warning;
  // no code executes and no permissions are actually granted.
  await query(`INSERT INTO public.ysas_saved_apps(workspace_id,app_id,user_id)
     VALUES($1::uuid,$2::uuid,$3::uuid) ON CONFLICT DO NOTHING`,
     [data.workspaceId,data.appId,identity.user_id]);
  return c.json({saved:true,executed:false,reviewStatus:listed.lifecycle});
});
app.get("/saved",async(c)=>{
  const identity=await requireIdentity(c);
  const workspaceId=UUID.parse(c.req.query("workspaceId"));
  await membership(workspaceId,identity.user_id);
  const saved=await query(`SELECT a.id,a.name,a.slug,a.app_type,a.launch_url,
      a.target_platform,a.lifecycle,s.saved_at
      FROM public.ysas_saved_apps s JOIN public.ysas_apps a ON a.id=s.app_id
      WHERE s.workspace_id=$1::uuid AND s.user_id=$2::uuid
      ORDER BY s.saved_at DESC LIMIT 100`,[workspaceId,identity.user_id]);
  return c.json({saved});
});
app.delete("/saved/:id",async(c)=>{
  const identity=await requireIdentity(c);
  const workspaceId=UUID.parse(c.req.query("workspaceId"));
  const appId=UUID.parse(c.req.param("id"));
  await membership(workspaceId,identity.user_id);
  await query(`DELETE FROM public.ysas_saved_apps WHERE workspace_id=$1::uuid
      AND app_id=$2::uuid AND user_id=$3::uuid`,[workspaceId,appId,identity.user_id]);
  return c.json({saved:false,uninstalledExecutable:false});
});
export default app;
