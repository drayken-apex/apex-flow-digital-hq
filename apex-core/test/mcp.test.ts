import assert from "node:assert/strict";
import { test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { Hono, type Context } from "hono";
import type { Caller } from "../src/http.js";
import {
  coreMcpMetadata,
  createCoreMcpRouter,
  mountCoreMcp,
  runCoreMcpReadTool,
  type CoreMcpQuery,
  type CoreMcpReadTool,
} from "../src/mcp.js";

const resourceUrl = "https://core.example.test/mcp";
const issuerUrl = "https://auth.example.test";
const userA: Caller = { id: "00000000-0000-4000-8000-000000000011", email: "a@example.test", authSource: "apex_session" };
const userB: Caller = { id: "00000000-0000-4000-8000-000000000012", email: "b@example.test", authSource: "apex_session" };
const organizationA = "10000000-0000-4000-8000-000000000001";
const organizationB = "10000000-0000-4000-8000-000000000002";

function makeRouter() {
  const calls: Array<{ name: CoreMcpReadTool; callerId: string; args: Record<string, unknown> }> = [];
  const app = createCoreMcpRouter({
    resourceUrl,
    authIssuerUrl: issuerUrl,
    allowedOrigins: ["https://app.example.test"],
    resolveCaller: async (c: Context) => {
      const token = c.req.header("authorization");
      if (token === "Bearer user-a") return userA;
      if (token === "Bearer user-b") return userB;
      if (token === "Bearer bootstrap") return { ...userA, authSource: "bootstrap_token" };
      return null;
    },
    runReadTool: async (name, args, caller) => {
      calls.push({ name, callerId: caller.id, args });
      return { name, userId: caller.id };
    },
  });
  return { app, calls };
}

function post(
  app: Hono,
  body: unknown,
  options: { token?: string; session?: string; protocol?: string; origin?: string } = {},
  path = "/",
) {
  return app.request(path, {
    method: "POST",
    headers: {
      accept: "application/json, text/event-stream",
      "content-type": "application/json",
      ...(options.token ? { authorization: options.token } : {}),
      ...(options.session ? { "mcp-session-id": options.session } : {}),
      ...(options.protocol ? { "mcp-protocol-version": options.protocol } : {}),
      ...(options.origin ? { origin: options.origin } : {}),
    },
    body: JSON.stringify(body),
  });
}

async function initialize(app: Hono, token = "Bearer user-a", path = "/") {
  const response = await post(app, {
    jsonrpc: "2.0",
    id: 1,
    method: "initialize",
    params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "test", version: "1" } },
  }, { token }, path);
  assert.equal(response.status, 200);
  return { session: response.headers.get("mcp-session-id")!, protocol: "2025-06-18" };
}

async function markInitialized(app: Hono, token: string, session: string, protocol: string, path = "/") {
  const response = await post(app, { jsonrpc: "2.0", method: "notifications/initialized" }, { token, session, protocol }, path);
  assert.equal(response.status, 202);
}

function resolver(c: Context): Promise<Caller | null> {
  const token = c.req.header("authorization");
  if (token === "Bearer user-a") return Promise.resolve(userA);
  if (token === "Bearer user-b") return Promise.resolve(userB);
  return Promise.resolve(null);
}

test("Core advertises a validated protected resource only from explicit URLs", () => {
  assert.deepEqual(coreMcpMetadata({ resourceUrl, authIssuerUrl: issuerUrl }), {
    resource: resourceUrl,
    authorization_servers: [issuerUrl],
  });
  assert.equal(coreMcpMetadata({ resourceUrl: "not-a-url", authIssuerUrl: issuerUrl }), null);
  assert.equal(coreMcpMetadata({ resourceUrl, authIssuerUrl: "https://user:pass@auth.example.test" }), null);
});

test("Core mounts MCP at the advertised path and publishes its metadata", async () => {
  const app = new Hono();
  mountCoreMcp(app, {
    resourceUrl,
    authIssuerUrl: issuerUrl,
    allowedOrigins: ["https://app.example.test"],
    resolveCaller: resolver,
    runReadTool: async () => ({}),
  });
  const metadataResponse = await app.request("/.well-known/oauth-protected-resource");
  assert.equal(metadataResponse.status, 200);
  assert.deepEqual(await metadataResponse.json(), { resource: resourceUrl, authorization_servers: [issuerUrl] });
  const { session, protocol } = await initialize(app, "Bearer user-a", "/mcp");
  await markInitialized(app, "Bearer user-a", session, protocol, "/mcp");
  const tools = await post(app, { jsonrpc: "2.0", id: 2, method: "tools/list" }, { token: "Bearer user-a", session, protocol }, "/mcp");
  assert.equal(tools.status, 200);
});

test("MCP rejects missing, invalid, bootstrap credentials and untrusted origins before dispatch", async () => {
  const { app, calls } = makeRouter();
  for (const token of [undefined, "Bearer bad", "Bearer bootstrap"]) {
    const response = await post(app, { jsonrpc: "2.0", id: 1, method: "initialize", params: {} }, { token });
    assert.equal(response.status, 401);
  }
  const untrusted = await post(app, { jsonrpc: "2.0", id: 2, method: "initialize", params: {} }, { token: "Bearer user-a", origin: "https://attacker.example" });
  assert.equal(untrusted.status, 403);
  assert.equal(calls.length, 0);
  const challenge = await post(app, { jsonrpc: "2.0", id: 3, method: "initialize", params: {} });
  assert.match(challenge.headers.get("www-authenticate") ?? "", /oauth-protected-resource/);
});

test("MCP exposes exactly four bounded read-only tools after the session handshake", async () => {
  const { app, calls } = makeRouter();
  const { session, protocol } = await initialize(app);
  await markInitialized(app, "Bearer user-a", session, protocol);
  const tools = await post(app, { jsonrpc: "2.0", id: 2, method: "tools/list" }, { token: "Bearer user-a", session, protocol });
  const listed = await tools.json() as { result: { tools: Array<{ name: string; annotations: { readOnlyHint: boolean } }> } };
  assert.deepEqual(listed.result.tools.map((tool) => tool.name), ["whoami", "list_my_organizations", "list_my_projects", "list_my_notifications"]);
  assert.ok(listed.result.tools.every((tool) => tool.annotations.readOnlyHint));

  const missingScope = await post(app, {
    jsonrpc: "2.0", id: 3, method: "tools/call",
    params: { name: "list_my_projects", arguments: {} },
  }, { token: "Bearer user-a", session, protocol });
  assert.equal(missingScope.status, 400);
  assert.equal(calls.length, 0);
});

test("MCP refuses spoofed identity, cross-user sessions, and protocol mismatches", async () => {
  const { app, calls } = makeRouter();
  const { session, protocol } = await initialize(app);
  await markInitialized(app, "Bearer user-a", session, protocol);
  const spoofed = await post(app, {
    jsonrpc: "2.0", id: 4, method: "tools/call",
    params: { name: "list_my_notifications", arguments: { organizationId: organizationA, userId: userB.id } },
  }, { token: "Bearer user-a", session, protocol });
  assert.equal(spoofed.status, 400);
  assert.equal(calls.length, 0);

  const crossUser = await post(app, { jsonrpc: "2.0", id: 5, method: "tools/call", params: { name: "whoami", arguments: {} } }, { token: "Bearer user-b", session, protocol });
  assert.equal(crossUser.status, 404);
  const mismatch = await post(app, { jsonrpc: "2.0", id: 6, method: "tools/list" }, { token: "Bearer user-a", session, protocol: "2025-03-26" });
  assert.equal(mismatch.status, 400);
  assert.equal(calls.length, 0);
});

test("database-backed MCP reads enforce organization membership on every scoped read", async () => {
  const db = new PGlite();
  try {
    await db.exec(`
      create table public.user_roles (user_id uuid not null, role text not null);
      create table public.organizations (id uuid primary key, name text not null, relationship_status text not null, created_at timestamptz not null, created_by uuid);
      create table public.organization_members (organization_id uuid not null, user_id uuid not null);
      create table public.organization_projects (id uuid primary key, organization_id uuid not null, name text not null, status text not null, priority text not null, created_at timestamptz not null, updated_at timestamptz not null);
      create table public.notifications (id uuid primary key, user_id uuid not null, organization_id uuid not null, title text not null, body text, notification_type text not null, read_at timestamptz, created_at timestamptz not null);
      insert into public.user_roles values ('${userA.id}', 'platform_owner');
      insert into public.organizations values
        ('${organizationA}', 'Business A', 'active', '2026-01-01T00:00:00Z', '${userA.id}'),
        ('${organizationB}', 'Business B', 'active', '2026-01-02T00:00:00Z', '${userB.id}');
      insert into public.organization_members values ('${organizationA}', '${userA.id}'), ('${organizationB}', '${userB.id}');
      insert into public.organization_projects values
        ('20000000-0000-4000-8000-000000000001', '${organizationA}', 'A project', 'in_progress', 'high', '2026-01-01T00:00:00Z', '2026-01-02T00:00:00Z'),
        ('20000000-0000-4000-8000-000000000002', '${organizationB}', 'B project', 'in_progress', 'high', '2026-01-01T00:00:00Z', '2026-01-02T00:00:00Z');
      insert into public.notifications values
        ('30000000-0000-4000-8000-000000000001', '${userA.id}', '${organizationA}', 'A notice', 'A only', 'project', null, '2026-01-01T00:00:00Z'),
        ('30000000-0000-4000-8000-000000000002', '${userB.id}', '${organizationB}', 'B notice', 'B only', 'project', null, '2026-01-01T00:00:00Z');
    `);
    const pgliteQuery: CoreMcpQuery = async (sql, params = []) => {
      const result = await db.query(sql, params as never[]);
      return result.rows;
    };
    const organizations = await runCoreMcpReadTool("list_my_organizations", {}, userA, pgliteQuery) as { organizations: Array<{ id: string }> };
    assert.deepEqual(organizations.organizations.map((row) => row.id), [organizationA]);

    const projects = await runCoreMcpReadTool("list_my_projects", { organizationId: organizationA }, userA, pgliteQuery) as { projects: Array<{ id: string }> };
    assert.deepEqual(projects.projects.map((row) => row.id), ["20000000-0000-4000-8000-000000000001"]);
    await assert.rejects(
      () => runCoreMcpReadTool("list_my_projects", { organizationId: organizationB }, userA, pgliteQuery),
      /business_scope_denied/,
    );

    const notifications = await runCoreMcpReadTool("list_my_notifications", { organizationId: organizationA }, userA, pgliteQuery) as { notifications: Array<{ id: string }> };
    assert.deepEqual(notifications.notifications.map((row) => row.id), ["30000000-0000-4000-8000-000000000001"]);
    await assert.rejects(
      () => runCoreMcpReadTool("list_my_notifications", { organizationId: organizationB }, userA, pgliteQuery),
      /business_scope_denied/,
    );
  } finally {
    await db.close();
  }
});
