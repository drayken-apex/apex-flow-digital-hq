// Apex Core API — the independent backend for Apex Flow Solutions.
//
// It needs a Postgres URL, an auth issuer and an inference endpoint. None of
// those have to be Lovable. Start it with `npm start` or the container image.

import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { cors } from "hono/cors";

import { env } from "./env.js";
import { mailIssuer, verifyMailToken } from "./auth/oidc-mail.js";
import { registerTrustedDevice,redeemTrustedDevice,revokeTrustedDevice,
  revokeTrustedDeviceById,listTrustedDevices } from "./auth/trusted-devices.js";
import { enrolled as ownerVaultEnrolled, state as ownerVaultState,
  verifyFactors, enrollmentRecord, factorsMatch, consumeProof, issueSession,
  revokeVaultSession } from "./auth/owner-vault.js";
import { databaseHealth, one } from "./db.js";
import { providerReport, searchProvider, storageProvider } from "./providers/index.js";
import { NotConfiguredError } from "./providers/types.js";
import { independenceReport, serviceHealth } from "./health.js";
import { JOB_KINDS, postgresQueue } from "./queue.js";
import { CAPABILITIES } from "./status.js";
import { HttpError, listTable, notImplemented, requireCaller , requireIdentity, requireOwnerIdentity, requireCaller } from "./http.js";
import { SKILLS, TOOL_REGISTRY, recall, remember, runTool, worldSnapshot, yuiChat } from "./yui/runtime.js";
import { DEVELOPER_TOOLS, runDeveloperTool } from "./developer/tools.js";
import {
  ensureBootstrapProject,
  getProject,
  listProjects,
  recentDeveloperActions,
  registerProject,
} from "./developer/projects.js";
import { CHANGE_STATUSES, commandRuns, getChange, listChanges, recentCommandRuns } from "./developer/changes.js";
import { DEVELOPER_PHASES, developerChat } from "./developer/chat.js";
import ysaiPlatform from "./ysai/platform.js";
import ysasStore from "./ysai/app-store.js";
import ysaiConversations from "./ysai/conversations.js";

const app = new Hono();

// The Developer Console runs in a browser on a different origin, so the API
// declares its own allowed origins. APEX_ALLOWED_ORIGINS is a comma-separated
// list; "*" is accepted for local development only.
app.use(
  "*",
  cors({
    origin: (origin) => {
      const allowed = env.allowedOrigins;
      // Unset means same-origin only. "*" is honoured for local development
      // only: privileged owner actions are never opened to every origin in a
      // staging or production tier.
      if (allowed.includes("*")) return env.tier === "development" ? origin ?? "*" : null;
      return allowed.includes(origin ?? "") ? origin! : null;
    },
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    maxAge: 600,
  }),
);

app.use("*", async (c, next) => {
  const started = Date.now();
  try {
    await next();
  } finally {
    // Structured log line — parseable by the monitoring stack, and later by Yui.
    console.log(
      JSON.stringify({
        at: new Date().toISOString(),
        method: c.req.method,
        path: new URL(c.req.url).pathname,
        status: c.res.status,
        ms: Date.now() - started,
      }),
    );
  }
});

app.onError((err, c) => {
  if (err instanceof HttpError) {
    return c.json({ error: err.message, detail: err.detail }, err.status as 400);
  }
  console.error(JSON.stringify({ at: new Date().toISOString(), level: "error", message: String(err) }));
  return c.json({ error: "internal_error", detail: String(err).slice(0, 300) }, 500);
});

// --- /health ---------------------------------------------------------------

app.get("/health", async (c) => {
  const db = await databaseHealth();
  return c.json(
    {
      service: "apex-core-api",
      tier: env.tier,
      ok: db.ok,
      database: db,
      uptimeSeconds: Math.round(process.uptime()),
      at: new Date().toISOString(),
    },
    db.ok ? 200 : 503,
  );
});

app.get("/health/providers", async (c) => c.json({ providers: await providerReport() }));

/**
 * The health dashboard. States are OPERATIONAL | DEGRADED | UNCONFIGURED |
 * FAILED | MIGRATION, and a dependency that still lives on someone else's
 * infrastructure reports MIGRATION rather than pretending to be ours.
 */
app.get("/health/services", async (c) => c.json(await serviceHealth()));
app.get("/capabilities-status", (c) => c.json({ groups: CAPABILITIES }));

/** What still runs on someone else's platform. Derived from live state only. */
app.get("/health/independence", async (c) => c.json(await independenceReport()));

// --- identity --------------------------------------------------------------

app.get("/auth/whoami", async (c) => {
  const identity = await requireIdentity(c);
  const profile = await one(`select * from public.profiles where id = $1`, [identity.user_id]).catch(() => null);
  return c.json({
    user: { id: identity.user_id, email: identity.email },
    profile,
    isOwner: identity.owner,
    identity,
  });
});

app.get("/users", async (c) => {
  await requireCaller(c);
  return c.json(await listTable("profiles", { limit: Number(c.req.query("limit") ?? 50) }));
});

app.get("/organizations", async (c) => {
  await requireCaller(c);
  return c.json(await listTable("organizations", { limit: Number(c.req.query("limit") ?? 50) }));
});

app.get("/permissions", async (c) => {
  const user = await requireCaller(c);
  const roles = await listTable("user_roles", { where: "user_id = $1", params: [user.id], limit: 20 });
  const perms = await listTable("role_permissions", { limit: 200 }).catch(() => ({ rows: [], limit: 0, offset: 0, count: 0 }));
  return c.json({ roles: roles.rows, permissions: perms.rows });
});

// --- CRM -------------------------------------------------------------------

const crmTables: Record<string, string> = {
  leads: "leads",
  prospects: "prospects",
  demand: "prospect_demand_signals",
  projects: "organization_projects",
  initiatives: "owner_initiatives",
};

for (const [segment, table] of Object.entries(crmTables)) {
  app.get(`/crm/${segment}`, async (c) => {
    await requireCaller(c);
    return c.json(
      await listTable(table, {
        limit: Number(c.req.query("limit") ?? 50),
        offset: Number(c.req.query("offset") ?? 0),
      }),
    );
  });
}

app.get("/crm/tasks", (c) => notImplemented(c, "/crm/tasks"));

// --- money and catalogue ---------------------------------------------------

app.get("/invoices", async (c) => {
  await requireCaller(c);
  return c.json(await listTable("invoices", { limit: Number(c.req.query("limit") ?? 50) }));
});
app.get("/pricing", async (c) => {
  await requireCaller(c);
  return c.json(await listTable("capability_pricing", { limit: 200 }));
});
app.get("/capabilities", async (c) => c.json(await listTable("capabilities", { limit: 200 })));
app.get("/quotes", (c) => notImplemented(c, "/quotes"));

// --- platform surfaces -----------------------------------------------------

app.get("/notifications", async (c) => {
  const user = await requireCaller(c);
  return c.json(await listTable("notifications", { where: "user_id = $1", params: [user.id], limit: 50 }));
});

// --- files -----------------------------------------------------------------
// Object bytes live in our own object storage; the frontend never sees storage
// credentials, only short-lived presigned links this route hands out.

app.get("/files", async (c) => {
  const user = await requireCaller(c);
  return c.json(
    await listTable("apex_files", {
      where: "deleted_at is null and (owner_id = $1 or visibility = 'public')",
      params: [user.id],
      limit: Number(c.req.query("limit") ?? 50),
    }),
  );
});

app.post("/files", async (c) => {
  const user = await requireCaller(c);
  const form = await c.req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) throw new HttpError(400, "multipart form field 'file' is required");

  const bytes = new Uint8Array(await file.arrayBuffer());
  const key = `${user.id}/${Date.now()}-${file.name.replace(/[^\w.\-]/g, "_")}`;
  const contentType = file.type || "application/octet-stream";

  try {
    await storageProvider().put(key, bytes, contentType);
  } catch (err) {
    if (err instanceof NotConfiguredError) {
      return c.json({ error: "storage_unconfigured", detail: err.message, stored: false }, 501);
    }
    throw err;
  }

  const row = await one<{ id: string }>(
    `insert into public.apex_files (object_key, bucket, content_type, byte_size, owner_id, visibility)
     values ($1, $2, $3, $4, $5, 'private')
     on conflict (object_key) do update set content_type = excluded.content_type
     returning id`,
    [key, env.storageBucket ?? "apex", contentType, bytes.byteLength, user.id],
  );
  return c.json({ id: row?.id ?? null, objectKey: key, bytes: bytes.byteLength });
});

app.get("/files/:id/url", async (c) => {
  const user = await requireCaller(c);
  const row = await one<{ object_key: string; owner_id: string | null; visibility: string }>(
    `select object_key, owner_id, visibility from public.apex_files where id = $1 and deleted_at is null`,
    [c.req.param("id")],
  );
  if (!row) throw new HttpError(404, "file not found");
  if (row.visibility !== "public" && row.owner_id !== user.id) throw new HttpError(403, "not your file");
  try {
    return c.json({ url: await storageProvider().signedUrl(row.object_key, 300), expiresInSeconds: 300 });
  } catch (err) {
    if (err instanceof NotConfiguredError) {
      return c.json({ error: "storage_unconfigured", detail: err.message }, 501);
    }
    throw err;
  }
});

app.delete("/files/:id", async (c) => {
  const user = await requireCaller(c);
  const row = await one<{ id: string }>(
    `update public.apex_files set deleted_at = now()
      where id = $1 and owner_id = $2 and deleted_at is null returning id`,
    [c.req.param("id"), user.id],
  );
  if (!row) throw new HttpError(404, "file not found or not yours");
  return c.json({ deleted: true, id: row.id });
});

// --- queue and worker ------------------------------------------------------

app.get("/queue", async (c) => {
  await requireCaller(c);
  return c.json({
    health: await postgresQueue().health(),
    kinds: JOB_KINDS,
    jobs: (await listTable("apex_jobs", { limit: Number(c.req.query("limit") ?? 50) })).rows,
  });
});

app.post("/queue", async (c) => {
  await requireCaller(c);
  const body = (await c.req.json().catch(() => ({}))) as { kind?: string; payload?: unknown; runAt?: string };
  if (!body.kind || !(JOB_KINDS as readonly string[]).includes(body.kind)) {
    throw new HttpError(400, `kind must be one of: ${JOB_KINDS.join(", ")}`);
  }
  const job = await postgresQueue().enqueue(body.kind, body.payload ?? {}, body.runAt ? new Date(body.runAt) : undefined);
  return c.json({ queued: true, ...job });
});

app.get("/events", async (c) => {
  await requireCaller(c);
  return c.json(await listTable("funnel_events", { limit: Number(c.req.query("limit") ?? 100) }));
});

// --- research --------------------------------------------------------------

app.post("/research", async (c) => {
  await requireCaller(c);
  const body = (await c.req.json().catch(() => ({}))) as { question?: string };
  if (!body.question) throw new HttpError(400, "question is required");
  try {
    const result = await searchProvider().research(body.question);
    return c.json({
      ...result,
      grade: result.sources.length ? "VERIFIED_EXTERNAL_FACT" : "UNKNOWN",
      warning: result.sources.length ? undefined : "No sources returned — do not treat this as verified.",
    });
  } catch (err) {
    return c.json({ error: "research_failed", detail: String(err).slice(0, 300), grade: "TOOL_FAILURE" }, 502);
  }
});

// --- media (interfaces only, declared honestly) ----------------------------

app.post("/media/images", (c) => notImplemented(c, "/media/images"));
app.post("/media/video", (c) => notImplemented(c, "/media/video"));
app.post("/media/audio", (c) => notImplemented(c, "/media/audio"));

// --- Yui -------------------------------------------------------------------

app.post("/yui/chat", async (c) => {
  const user = await requireCaller(c);
  const body = (await c.req.json().catch(() => ({}))) as { messages?: Array<{ role: string; content: string }> };
  if (!body.messages?.length) throw new HttpError(400, "messages is required");
  const result = await yuiChat({
    messages: body.messages as never,
    userId: user.id,
  });
  return c.json(result);
});

app.get("/yui/memory", async (c) => {
  const user = await requireCaller(c);
  return c.json({
    memories: await recall({
      subject: c.req.query("subject") ?? undefined,
      userId: user.id,
      limit: Number(c.req.query("limit") ?? 20),
    }),
  });
});

app.post("/yui/memory", async (c) => {
  const user = await requireCaller(c);
  const body = (await c.req.json().catch(() => ({}))) as Record<string, string>;
  if (!body["content"]) throw new HttpError(400, "content is required");
  return c.json(
    await remember({
      kind: (body["kind"] as never) ?? "semantic",
      subject: body["subject"] ?? "general",
      content: body["content"],
      source: body["source"] ?? "owner",
      userId: user.id,
    }),
  );
});

app.get("/yui/tools", (c) => c.json({ tools: TOOL_REGISTRY }));

app.post("/yui/tools/:name", async (c) => {
  await requireCaller(c);
  const args = (await c.req.json().catch(() => ({}))) as Record<string, unknown>;
  return c.json(await runTool(c.req.param("name"), args));
});

app.get("/yui/skills", (c) => c.json({ skills: SKILLS }));

app.get("/yui/world", async (c) => {
  await requireCaller(c);
  return c.json(await worldSnapshot());
});

app.get("/yui/system", async (c) => {
  await requireCaller(c);
  return c.json({
    runtime: "apex-yui-runtime",
    tier: env.tier,
    providers: await providerReport(),
    database: await databaseHealth(),
    tools: TOOL_REGISTRY.map((t) => t.name),
    skills: SKILLS.map((s) => s.name),
  });
});

app.get("/yui/tasks", (c) => notImplemented(c, "/yui/tasks"));

// --- projects / repositories (Yui Developer) --------------------------------
// Yui Developer is not hard-coded to Apex. Apex is simply the first authorized
// repository; everything else is registry data.

app.get("/projects", async (c) => {
  await requireCaller(c);
  return c.json({ projects: await listProjects() });
});

app.get("/projects/:slug", async (c) => {
  await requireCaller(c);
  const project = await getProject(c.req.param("slug"));
  if (!project) throw new HttpError(404, "project not registered");
  return c.json({ project });
});

app.post("/projects", async (c) => {
  const identity = await requireOwnerIdentity(c, "Registering a repository");
  const body = (await c.req.json().catch(() => ({}))) as Record<string, never>;
  const outcome = await registerProject({ ...(body as object), registeredBy: identity.user_id } as never);
  if (!outcome.registered) throw new HttpError(400, "validation_failed", (outcome.problems ?? []).join("; "));
  return c.json({ registered: true, project: outcome.project });
});

app.get("/yui/developer", async (c) => {
  await requireCaller(c);
  return c.json({
    tools: DEVELOPER_TOOLS,
    projects: (await listProjects()).map((p) => ({ slug: p.slug, name: p.name, policy: p.authorization_policy })),
    note: "Read, plan, isolate, edit, run approved checks, diff and request approval. Deployment and rollback are NOT implemented.",
  });
});

app.get("/yui/developer/actions", async (c) => {
  await requireCaller(c);
  return c.json({ actions: await recentDeveloperActions(Number(c.req.query("limit") ?? 50)) });
});

// --- engineering changes ----------------------------------------------------

app.get("/yui/changes", async (c) => {
  await requireCaller(c);
  const status = (c.req.query("status") ?? "").toUpperCase();
  return c.json({
    changes: await listChanges({
      status: CHANGE_STATUSES.includes(status as never) ? (status as never) : undefined,
      limit: Number(c.req.query("limit") ?? 50),
    }),
  });
});

app.get("/yui/changes/:change", async (c) => {
  await requireCaller(c);
  const change = await getChange(c.req.param("change"));
  if (!change) throw new HttpError(404, "change_not_found", c.req.param("change"));
  return c.json({ change, commandRuns: await commandRuns(change.id, 50) });
});

// --- Yui Developer Console --------------------------------------------------
// The console is a client of this API. It gets one aggregate read for its
// initial paint, and a chat endpoint that reasons with the authorized developer
// tools. Registered before /yui/developer/:tool so the literal paths win.

app.get("/yui/developer/console", async (c) => {
  const identity = await requireIdentity(c);
  const [projects, changes, services, independence, actions, runs] = await Promise.all([
    listProjects().catch(() => []),
    listChanges({ limit: 30 }).catch(() => []),
    serviceHealth().catch((e) => ({ tier: env.tier, sovereign: false, services: [], error: String(e) })),
    independenceReport().catch(() => null),
    recentDeveloperActions(40).catch(() => []),
    recentCommandRuns(20).catch(() => []),
  ]);
  return c.json({
    identity: {
      user: { id: identity.user_id, email: identity.email },
      isOwner: identity.owner,
      ownerEmailConfigured: Boolean(env.ownerEmail),
      authorization: identity,
    },
    projects,
    changes,
    health: services,
    independence,
    activity: actions,
    commandRuns: runs,
    phases: DEVELOPER_PHASES,
    tools: DEVELOPER_TOOLS,
    capabilities: CAPABILITIES,
    deployment: "NOT IMPLEMENTED — approval and deployment are separate operations.",
  });
});

app.post("/yui/developer/chat", async (c) => {
  const identity = await requireIdentity(c);
  const body = (await c.req.json().catch(() => ({}))) as {
    messages?: Array<{ role: string; content: string }>;
    project?: string;
    change?: string;
  };
  if (!body.messages?.length) throw new HttpError(400, "messages is required");
  const result = await developerChat({
    messages: body.messages as never,
    actor: identity.user_id,
    projectSlug: body.project ?? null,
    changeRef: body.change ?? null,
  });
  return c.json(result);
});

app.post("/yui/developer/:tool", async (c) => {
  const tool = c.req.param("tool");
  const spec = DEVELOPER_TOOLS.find((t) => t.name === tool);
  if (!spec) throw new HttpError(404, "unknown_developer_tool", tool);
  const identity =
    spec.permission === "OWNER_ONLY" ? await requireOwnerIdentity(c, tool) : await requireIdentity(c);
  const args = (await c.req.json().catch(() => ({}))) as Record<string, unknown>;
  return c.json(await runDeveloperTool(tool, args, identity.user_id, identity));
});

// Deployment stays deliberately unimplemented in this phase.
app.post("/yui/builder", (c) => notImplemented(c, "/yui/builder"));
app.post("/yui/deploy", (c) => notImplemented(c, "/yui/deploy"));

// Public identity discovery: publishable GoTrue settings only. Owner roles are
// never inferred by this endpoint. An option enabled here still requires the
// external Google/SMS provider to be configured and live.
app.get("/ysai/auth/providers", (c) => c.json({
  type: "gotrue",
  issuer: env.authIssuerUrl ?? null,
  publishableKey: env.authPublishableKey ?? null,
  googleEnabled: Boolean(env.authIssuerUrl && env.authPublishableKey && env.googleSigninEnabled),
  phoneEnabled: Boolean(env.authIssuerUrl && env.authPublishableKey && env.phoneSigninEnabled),
  note: "Google requires OAuth redirect configuration. Phone OTP requires an SMS sender and may incur charges."
}));

// YSAI Owner Vault: explicit Google + fresh SMS step-up, distinct from a
// basic mail identity. Provider verification and privileges are server-side.
// Once enrolled, a bootstrap token is recovery-only; it does not unlock
// ordinary owner actions (requireIdentity applies the vault gate).
app.get("/ysai/owner-vault/status",async c=>{
  const enrolled=await ownerVaultEnrolled();
  return c.json({enrolled,...ownerVaultState(),
    note:enrolled?"Owner actions require a live two-factor vault session.":
    "Initial enrollment requires existing local bootstrap credential plus verified Google and SMS factors."});
});
app.post("/ysai/owner-vault/enroll",async c=>{
  const user=await requireCaller(c);
  if(user.authSource!=="bootstrap_token")
    throw new HttpError(403,"bootstrap_enrollment_required",
      "Enrollment must be authorized by the existing local owner recovery credential.");
  if(await ownerVaultEnrolled())throw new HttpError(409,"owner_vault_already_enrolled");
  const body=await c.req.json().catch(()=>null) as {googleToken?:unknown;phoneToken?:unknown}|null;
  if(typeof body?.googleToken!=="string"||typeof body?.phoneToken!=="string")
    throw new HttpError(400,"verification_tokens_required");
  const factors=await verifyFactors({googleToken:body.googleToken,phoneToken:body.phoneToken});
  if(!factors)throw new HttpError(401,"owner_factors_not_verified",
    "Google and a recently issued verified SMS session are required.");
  if(!await consumeProof(factors))throw new HttpError(409,"sms_proof_already_used");
  const enrolled=await one<{id:number}>(`
    INSERT INTO public.ysai_owner_vault_enrollment
      (id,google_user_id,google_email,phone_user_id,phone_e164)
    VALUES(1,$1::uuid,$2,$3::uuid,$4)
    ON CONFLICT DO NOTHING RETURNING id`,
    [factors.googleUserId,factors.googleEmail,factors.phoneUserId,factors.phone]);
  if(!enrolled)throw new HttpError(409,"owner_vault_already_enrolled");
  const session=await issueSession(factors);
  return c.json({enrolled:true,session,googleEmail:factors.googleEmail,
    phoneLast4:factors.phone.slice(-4),
    note:"Owner Vault activated: Google and fresh SMS proofs required for future 15-minute owner sessions."});
});
app.post("/ysai/owner-vault/unlock",async c=>{
  const enrolled=await ownerVaultEnrolled();
  if(!enrolled)throw new HttpError(409,"owner_vault_not_enrolled");
  const body=await c.req.json().catch(()=>null) as {googleToken?:unknown;phoneToken?:unknown}|null;
  if(typeof body?.googleToken!=="string"||typeof body?.phoneToken!=="string")
    throw new HttpError(400,"verification_tokens_required");
  const factors=await verifyFactors({googleToken:body.googleToken,phoneToken:body.phoneToken});
  const record=await enrollmentRecord();
  if(!factors||!record||!factorsMatch(factors,record))
    throw new HttpError(403,"owner_factors_mismatch",
      "The verified Google and SMS factors do not match the previously enrolled owner.");
  if(!await consumeProof(factors))throw new HttpError(409,"sms_proof_already_used",
    "A new phone code is required for each owner unlock.");
  const session=await issueSession(factors);
  return c.json({unlocked:true,session,
    note:"Owner controls are available temporarily. Other devices must complete Google and SMS sign-in independently."});
});
app.post("/ysai/owner-vault/lock",async c=>{
  const user=await requireCaller(c);
  if(user.authSource!=="owner_vault")throw new HttpError(403,"owner_vault_session_required");
  const token=(c.req.header("authorization")??"").slice(7);
  await revokeVaultSession(token);
  return c.json({locked:true});
});

// Windows trusted owner device. Registration requires a LIVE two-factor
// Owner Vault session. An expired/revoked device never receives privileges.
app.post("/ysai/owner-vault/device/register",async c=>{
  const owner=await requireOwnerIdentity(c,"trust_owner_device");
  if(owner.auth_source!=="owner_vault")
    throw new HttpError(403,"two_factor_owner_required");
  if(!await ownerVaultEnrolled())throw new HttpError(409,"vault_not_enrolled");
  const body=await c.req.json().catch(()=>null) as {name?:unknown}|null;
  if(typeof body?.name!=="string"||body.name.length>100)
    throw new HttpError(400,"invalid_device_label");
  const device=await registerTrustedDevice(body.name);
  return c.json({registered:true,device,
    note:"This one-time device credential must be stored using Windows DPAPI. Expires in seven days; revoke anytime."},201);
});
app.post("/ysai/owner-vault/device/unlock",async c=>{
  if(!await ownerVaultEnrolled())throw new HttpError(409,"vault_not_enrolled");
  const body=await c.req.json().catch(()=>null) as {deviceSecret?:unknown}|null;
  if(typeof body?.deviceSecret!=="string"||body.deviceSecret.length>160)
    throw new HttpError(400,"invalid_device_credential");
  const verified=await redeemTrustedDevice(body.deviceSecret);
  if(!verified)throw new HttpError(401,"trusted_device_expired_or_revoked",
    "Trusted device is expired, revoked, or out of sync. Re-verify Google and SMS.");
  return c.json({unlocked:true,...verified,
    note:"Windows trusted-device proof accepted. Short owner session issued and device credential rotated."});
});
app.post("/ysai/owner-vault/device/revoke-self",async c=>{
  const body=await c.req.json().catch(()=>null) as {deviceSecret?:unknown}|null;
  if(typeof body?.deviceSecret!=="string"||body.deviceSecret.length>160)
    throw new HttpError(400,"invalid_device_credential");
  const revoked=await revokeTrustedDevice(body.deviceSecret);
  return c.json({revoked});
});
app.get("/ysai/owner-vault/devices",async c=>{
  const owner=await requireOwnerIdentity(c,"list_owner_devices");
  if(owner.auth_source!=="owner_vault")throw new HttpError(403,"two_factor_owner_required");
  return c.json({devices:await listTrustedDevices()});
});
app.post("/ysai/owner-vault/device/revoke",async c=>{
  const owner=await requireOwnerIdentity(c,"revoke_owner_device");
  if(owner.auth_source!=="owner_vault")throw new HttpError(403,"two_factor_owner_required");
  const body=await c.req.json().catch(()=>null) as {id?:unknown}|null;
  if(typeof body?.id!=="string"||body.id.length>64)
    throw new HttpError(400,"device_id_required");
  return c.json({revoked:await revokeTrustedDeviceById(body.id)});
});

// Optional independent identity provider: mail account and Core identity use
// the same OIDC issuer, with server-side token verification on every request.
app.get("/ysai/auth/mail-provider", (c) => {
  const issuer=mailIssuer();
  return c.json({configured:Boolean(issuer),issuer,
    status:issuer?"issuer_configured":"not_configured",
    note:"Mailbox sign-in requires actual mail-server configuration and a reachable HTTPS Core on other devices."});
});
// One-time owner enrollment: BOTH the protected bootstrap credential and a
// valid OIDC token are required. Never assign owner role from an address alone.
app.post("/ysai/auth/link-owner-mail", async(c)=>{
  const owner=await requireOwnerIdentity(c,"link_mail_identity");
  if(!["bootstrap_token","owner_vault"].includes(owner.auth_source))throw new HttpError(403,"owner_session_required");
  const body=await c.req.json().catch(()=>null) as {mailToken?:unknown}|null;
  if(typeof body?.mailToken!=="string"||body.mailToken.length>16000)
    throw new HttpError(400,"invalid_mail_token");
  const verified=await verifyMailToken(body.mailToken);
  if(!verified)throw new HttpError(401,"mail_identity_not_verified");
  const existing=await one<{user_id:string}>(`
    SELECT user_id::text FROM public.ysai_mail_identity_links LIMIT 1`);
  if(existing && existing.user_id!==verified.id)
    throw new HttpError(409,"owner_mail_already_enrolled",
      "Existing owner mailbox must be revoked explicitly before enrolling another.");
  await one(`INSERT INTO public.ysai_mail_identity_links(user_id,issuer,subject,email)
    VALUES($1::uuid,$2,$3,$4)
    ON CONFLICT (user_id) DO UPDATE SET
      email=EXCLUDED.email,subject=EXCLUDED.subject,issuer=EXCLUDED.issuer
    RETURNING user_id`,
    [verified.id,verified.issuer,verified.subject,verified.email]);
  return c.json({linked:true,email:verified.email,owner:true,
    note:"Only the verified OIDC subject has been granted owner access."});
});

// Standalone YSAI company platform, separate from Apex-branded product routes.
// Every platform request authenticates and scopes resources server-side.
app.route("/ysai", ysaiPlatform);
app.route("/ysas", ysasStore);
app.route("/ysai", ysaiConversations);

app.notFound((c) => c.json({ error: "not_found", path: new URL(c.req.url).pathname }, 404));

serve({ fetch: app.fetch, port: env.port, hostname: env.host }, async (info) => {
  console.log(`apex-core-api listening on :${info.port} (tier=${env.tier})`);
  const bootstrap = await ensureBootstrapProject();
  console.log(JSON.stringify({ at: new Date().toISOString(), message: "project_registry_bootstrap", ...bootstrap }));
});

export default app;
