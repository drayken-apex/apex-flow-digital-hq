import assert from "node:assert/strict";
import { test } from "node:test";
import { Hono, type Context } from "hono";
import type { Caller } from "../src/http.js";
import { coreMcpMetadata, createCoreMcpRouter, mountCoreMcp, type CoreMcpReadTool } from "../src/mcp.js";

const resourceUrl = "https://core.example.test/mcp";
const issuerUrl = "https://auth.example.test";
const userA: Caller = { id: "00000000-0000-4000-8000-000000000011", email: "a@example.test", authSource: "apex_session" };
const userB: Caller = { id: "00000000-0000-4000-8000-000000000012", email: "b@example.test", authSource: "apex_session" };

function makeRouter() {
  const calls: Array<{ name: CoreMcpReadTool; callerId: string; args: Record<string, unknown> }> = [];
  const app = createCoreMcpRouter({
    resourceUrl,
    authIssuerUrl: issuerUrl,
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
  options: { token?: string; session?: string; protocol?: string } = {},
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

test("Core publishes protected-resource metadata from explicit configuration", () => {
  assert.deepEqual(coreMcpMetadata({ resourceUrl, authIssuerUrl: issuerUrl }), {
    resource: resourceUrl,
    authorization_servers: [issuerUrl],
  });
  assert.equal(coreMcpMetadata({ resourceUrl: "not-a-url", authIssuerUrl: issuerUrl }), null);
});

test("Core mounts MCP at the advertised path and publishes its metadata", async () => {
  const app = new Hono();
  mountCoreMcp(app, {
    resourceUrl,
    authIssuerUrl: issuerUrl,
    resolveCaller: resolver,
    runReadTool: async () => ({}),
  });
  const metadataResponse = await app.request("/.well-known/oauth-protected-resource");
  assert.equal(metadataResponse.status, 200);
  assert.deepEqual(await metadataResponse.json(), {
    resource: resourceUrl,
    authorization_servers: [issuerUrl],
  });
  const { session, protocol } = await initialize(app, "Bearer user-a", "/mcp");
  await markInitialized(app, "Bearer user-a", session, protocol, "/mcp");
  const tools = await post(app, { jsonrpc: "2.0", id: 2, method: "tools/list" }, { token: "Bearer user-a", session, protocol }, "/mcp");
  assert.equal(tools.status, 200);
});

test("MCP rejects missing, invalid, and bootstrap credentials before dispatch", async () => {
  const { app, calls } = makeRouter();
  for (const token of [undefined, "Bearer bad", "Bearer bootstrap"]) {
    const response = await post(app, { jsonrpc: "2.0", id: 1, method: "initialize", params: {} }, { token });
    assert.equal(response.status, 401);
  }
  assert.equal(calls.length, 0);
  assert.match((await post(app, { jsonrpc: "2.0", id: 2, method: "initialize", params: {} })).headers.get("www-authenticate") ?? "", /oauth-protected-resource/);
});

test("MCP exposes only bounded, read-only tools after the session handshake", async () => {
  const { app, calls } = makeRouter();
  const { session, protocol } = await initialize(app);
  await markInitialized(app, "Bearer user-a", session, protocol);
  const tools = await post(app, { jsonrpc: "2.0", id: 2, method: "tools/list" }, { token: "Bearer user-a", session, protocol });
  assert.equal(tools.status, 200);
  const listed = await tools.json() as { result: { tools: Array<{ name: string; annotations: { readOnlyHint: boolean } }> } };
  assert.deepEqual(listed.result.tools.map((tool) => tool.name), ["whoami", "list_my_organizations", "list_my_notifications"]);
  assert.ok(listed.result.tools.every((tool) => tool.annotations.readOnlyHint));

  const result = await post(app, {
    jsonrpc: "2.0",
    id: 3,
    method: "tools/call",
    params: { name: "list_my_organizations", arguments: {} },
  }, { token: "Bearer user-a", session, protocol });
  assert.equal(result.status, 200);
  assert.equal(calls[0]?.callerId, userA.id);
});

test("MCP refuses caller-supplied identity/business scope and binds sessions to the verified user", async () => {
  const { app, calls } = makeRouter();
  const { session, protocol } = await initialize(app);
  await markInitialized(app, "Bearer user-a", session, protocol);
  const spoofed = await post(app, {
    jsonrpc: "2.0",
    id: 4,
    method: "tools/call",
    params: { name: "list_my_notifications", arguments: { userId: userB.id, limit: 10 } },
  }, { token: "Bearer user-a", session, protocol });
  assert.equal(spoofed.status, 400);
  assert.equal(calls.length, 0);

  const crossUser = await post(app, {
    jsonrpc: "2.0",
    id: 5,
    method: "tools/call",
    params: { name: "whoami", arguments: {} },
  }, { token: "Bearer user-b", session, protocol });
  assert.equal(crossUser.status, 404);
  assert.equal(calls.length, 0);
});

test("MCP session deletion requires its authenticated owner", async () => {
  const { app } = makeRouter();
  const { session } = await initialize(app);
  assert.equal((await app.request("/", { method: "DELETE", headers: { "mcp-session-id": session } })).status, 401);
  assert.equal((await app.request("/", { method: "DELETE", headers: { authorization: "Bearer user-b", "mcp-session-id": session } })).status, 204);
  const stillValid = await post(app, { jsonrpc: "2.0", id: 2, method: "tools/list" }, {
    token: "Bearer user-a", session, protocol: "2025-06-18",
  });
  assert.equal(stillValid.status, 400);
});

test("MCP rejects protocol/accept mismatches and does not offer server-sent events", async () => {
  const { app } = makeRouter();
  const { session, protocol } = await initialize(app);
  await markInitialized(app, "Bearer user-a", session, protocol);
  const mismatch = await app.request("/", {
    method: "POST",
    headers: { authorization: "Bearer user-a", "mcp-session-id": session, "mcp-protocol-version": "2025-03-26", accept: "application/json, text/event-stream", "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 6, method: "tools/list" }),
  });
  assert.equal(mismatch.status, 400);
  assert.equal((await app.request("/", { method: "GET" })).status, 405);
});
