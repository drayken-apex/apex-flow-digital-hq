// Apex Core API — the independent backend for Apex Flow Solutions.
//
// It needs a Postgres URL, an auth issuer and an inference endpoint. None of
// those have to be Lovable. Start it with `npm start` or the container image.

import { serve } from "@hono/node-server";
import { Hono } from "hono";

import { env } from "./env.js";
import { databaseHealth, one } from "./db.js";
import { providerReport, searchProvider } from "./providers/index.js";
import { CAPABILITIES } from "./status.js";
import { HttpError, listTable, notImplemented, requireCaller } from "./http.js";
import { SKILLS, TOOL_REGISTRY, recall, remember, runTool, worldSnapshot, yuiChat } from "./yui/runtime.js";

const app = new Hono();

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
app.get("/capabilities-status", (c) => c.json({ groups: CAPABILITIES }));

// --- identity --------------------------------------------------------------

app.get("/auth/whoami", async (c) => {
  const user = await requireCaller(c);
  const profile = await one(`select * from public.profiles where id = $1`, [user.id]).catch(() => null);
  return c.json({ user, profile, isOwner: Boolean(env.ownerEmail && user.email === env.ownerEmail) });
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

app.get("/files", (c) => notImplemented(c, "/files"));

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
app.post("/yui/builder", (c) => notImplemented(c, "/yui/builder"));

app.notFound((c) => c.json({ error: "not_found", path: new URL(c.req.url).pathname }, 404));

serve({ fetch: app.fetch, port: env.port }, (info) => {
  console.log(`apex-core-api listening on :${info.port} (tier=${env.tier})`);
});

export default app;
