import { randomUUID } from "node:crypto";
import { Hono, type Context } from "hono";
import { caller, type Caller } from "./http.js";
import { env } from "./env.js";
import { query } from "./db.js";

const SESSION_TTL_MS = 30 * 60 * 1000;
const MAX_BODY_BYTES = 64 * 1024;
const SUPPORTED_PROTOCOLS = ["2025-06-18", "2025-03-26"] as const;
type ProtocolVersion = (typeof SUPPORTED_PROTOCOLS)[number];

type McpSession = {
  callerId: string;
  protocolVersion: ProtocolVersion;
  initialized: boolean;
  expiresAt: number;
};

type JsonRpcRequest = {
  jsonrpc: "2.0";
  id?: string | number | null;
  method: string;
  params?: Record<string, unknown>;
};

export type CoreMcpReadTool = "whoami" | "list_my_organizations" | "list_my_notifications";
export type CoreMcpCallerResolver = (context: Context) => Promise<Caller | null>;
export type CoreMcpReadToolHandler = (
  name: CoreMcpReadTool,
  args: Record<string, unknown>,
  user: Caller,
) => Promise<unknown>;

type McpOptions = {
  resolveCaller?: CoreMcpCallerResolver;
  runReadTool?: CoreMcpReadToolHandler;
  resourceUrl?: string;
  authIssuerUrl?: string;
};

const READ_ONLY_TOOLS = [
  {
    name: "whoami",
    title: "Who am I",
    description: "Return the authenticated user's own identity and roles.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  },
  {
    name: "list_my_organizations",
    title: "List my organizations",
    description: "List only organizations owned by or explicitly joined by the authenticated user.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  },
  {
    name: "list_my_notifications",
    title: "List my notifications",
    description: "List only notifications addressed to the authenticated user.",
    inputSchema: {
      type: "object",
      properties: {
        limit: { type: "integer", minimum: 1, maximum: 100, default: 20 },
        unreadOnly: { type: "boolean" },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  },
] as const;

function absoluteUrl(value: string | undefined): URL | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if ((url.protocol !== "https:" && url.protocol !== "http:") || url.username || url.password || url.search || url.hash) {
      return null;
    }
    return url;
  } catch {
    return null;
  }
}

export function coreMcpMetadata(options: Pick<McpOptions, "resourceUrl" | "authIssuerUrl"> = {}) {
  const resource = absoluteUrl(options.resourceUrl ?? env.mcpResourceUrl);
  const issuer = absoluteUrl(options.authIssuerUrl ?? env.authIssuerUrl);
  if (!resource || !issuer) return null;
  return {
    resource: resource.toString(),
    authorization_servers: [issuer.toString().replace(/\/$/, "")],
  };
}

function metadataLocation(resourceUrl: string): string {
  const resource = new URL(resourceUrl);
  return new URL("/.well-known/oauth-protected-resource", resource.origin).toString();
}

function supports(header: string, type: string): boolean {
  return header.split(",").some((part) => part.trim().split(";")[0]?.trim().toLowerCase() === type);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function rpcError(id: JsonRpcRequest["id"], code: number, message: string, status = 400): Response {
  return Response.json({ jsonrpc: "2.0", id: id ?? null, error: { code, message } }, { status });
}

function validArgs(name: CoreMcpReadTool, value: unknown): Record<string, unknown> | null {
  if (!isRecord(value)) return null;
  const keys = Object.keys(value);
  if (name !== "list_my_notifications") return keys.length === 0 ? {} : null;
  if (keys.some((key) => key !== "limit" && key !== "unreadOnly")) return null;
  const limit = value["limit"];
  const unreadOnly = value["unreadOnly"];
  if (limit !== undefined && (!Number.isInteger(limit) || Number(limit) < 1 || Number(limit) > 100)) return null;
  if (unreadOnly !== undefined && typeof unreadOnly !== "boolean") return null;
  return { ...(limit === undefined ? {} : { limit }), ...(unreadOnly === undefined ? {} : { unreadOnly }) };
}

async function runCoreMcpReadTool(
  name: CoreMcpReadTool,
  args: Record<string, unknown>,
  user: Caller,
): Promise<unknown> {
  switch (name) {
    case "whoami": {
      const roles = await query<{ role: string }>(
        "select role::text as role from public.user_roles where user_id = $1::uuid order by role::text",
        [user.id],
      );
      return { userId: user.id, email: user.email, roles: roles.map((row) => row.role) };
    }
    case "list_my_organizations": {
      const organizations = await query<{ id: string; name: string; status: string; created_at: string }>(
        `select o.id::text as id, o.name, o.status::text as status, o.created_at::text as created_at
           from public.organizations o
          where o.owner_id = $1::uuid
             or exists (
               select 1 from public.organization_members m
                where m.organization_id = o.id and m.user_id = $1::uuid
             )
          order by o.created_at desc nulls last
          limit 100`,
        [user.id],
      );
      return { organizations };
    }
    case "list_my_notifications": {
      const limit = Number(args["limit"] ?? 20);
      const unreadOnly = args["unreadOnly"] === true;
      const notifications = await query<{
        id: string;
        title: string;
        body: string;
        notification_type: string;
        read_at: string | null;
        created_at: string;
      }>(
        `select id::text as id, title, body, notification_type, read_at::text as read_at, created_at::text as created_at
           from public.notifications
          where user_id = $1::uuid and ($2::boolean = false or read_at is null)
          order by created_at desc
          limit $3`,
        [user.id, unreadOnly, limit],
      );
      return { notifications };
    }
  }
}

export function createCoreMcpRouter(options: McpOptions = {}): Hono {
  const router = new Hono();
  const sessions = new Map<string, McpSession>();
  const resourceUrl = options.resourceUrl ?? env.mcpResourceUrl;
  const resolveCaller = options.resolveCaller ?? caller;
  const runReadTool = options.runReadTool ?? runCoreMcpReadTool;

  function unauthorized(): Response {
    const metadata = absoluteUrl(resourceUrl);
    const authHeader = metadata
      ? `Bearer resource_metadata="${metadataLocation(metadata.toString())}"`
      : "Bearer";
    return Response.json(
      { error: "unauthorized", detail: "A verified Apex session is required." },
      { status: 401, headers: { "WWW-Authenticate": authHeader } },
    );
  }

  function expireSessions(now = Date.now()) {
    for (const [id, session] of sessions) if (session.expiresAt <= now) sessions.delete(id);
  }

  function sessionFor(request: Context, user: Caller): McpSession | Response {
    expireSessions();
    const id = request.req.header("mcp-session-id");
    const session = id ? sessions.get(id) : undefined;
    if (!id || !session) return new Response(null, { status: 404 });
    if (session.callerId !== user.id) return new Response(null, { status: 404 });
    if (session.expiresAt <= Date.now()) {
      sessions.delete(id);
      return new Response(null, { status: 404 });
    }
    if (request.req.header("mcp-protocol-version") !== session.protocolVersion) {
      return rpcError(null, -32600, "MCP-Protocol-Version does not match the initialized session.");
    }
    session.expiresAt = Date.now() + SESSION_TTL_MS;
    return session;
  }

  router.get("/", () => new Response(null, { status: 405, headers: { Allow: "POST, DELETE" } }));
  router.delete("/", async (c) => {
    const user = await resolveCaller(c);
    if (!user || user.authSource !== "apex_session") return unauthorized();
    const id = c.req.header("mcp-session-id");
    const session = id ? sessions.get(id) : undefined;
    if (session?.callerId === user.id) sessions.delete(id!);
    return new Response(null, { status: 204 });
  });

  router.post("/", async (c) => {
    const metadata = coreMcpMetadata({ resourceUrl, authIssuerUrl: options.authIssuerUrl });
    if (!metadata) return c.json({ error: "mcp_unconfigured" }, 503);

    const user = await resolveCaller(c);
    if (!user || user.authSource !== "apex_session") return unauthorized();

    const accept = c.req.header("accept") ?? "";
    if (!supports(accept, "application/json") || !supports(accept, "text/event-stream")) {
      return c.json({ error: "MCP clients must accept application/json and text/event-stream." }, 406);
    }
    if (!(c.req.header("content-type") ?? "").toLowerCase().startsWith("application/json")) {
      return c.json({ error: "Content-Type must be application/json." }, 415);
    }
    const declaredLength = Number(c.req.header("content-length") ?? 0);
    if (declaredLength > MAX_BODY_BYTES) return c.json({ error: "payload_too_large" }, 413);
    const raw = await c.req.text().catch(() => "");
    if (Buffer.byteLength(raw, "utf8") > MAX_BODY_BYTES) return c.json({ error: "payload_too_large" }, 413);

    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return rpcError(null, -32700, "Parse error.");
    }
    if (!isRecord(parsed) || parsed["jsonrpc"] !== "2.0" || typeof parsed["method"] !== "string") {
      return rpcError(null, -32600, "Invalid JSON-RPC request.");
    }
    if (Array.isArray(parsed)) return rpcError(null, -32600, "Batch requests are not supported.");
    const message = parsed as JsonRpcRequest;
    const hasId = Object.prototype.hasOwnProperty.call(parsed, "id");
    if (hasId && !(typeof message.id === "string" || typeof message.id === "number" || message.id === null)) {
      return rpcError(null, -32600, "Invalid JSON-RPC id.");
    }
    const params = isRecord(message.params) ? message.params : {};

    if (message.method === "initialize") {
      if (!hasId) return rpcError(null, -32600, "initialize must be a request.");
      if (c.req.header("mcp-session-id")) return rpcError(message.id, -32600, "initialize cannot reuse a session.");
      const requestedVersion = params["protocolVersion"];
      const protocolVersion = SUPPORTED_PROTOCOLS.includes(requestedVersion as ProtocolVersion)
        ? (requestedVersion as ProtocolVersion)
        : SUPPORTED_PROTOCOLS[0];
      const sessionId = randomUUID();
      sessions.set(sessionId, {
        callerId: user.id,
        protocolVersion,
        initialized: false,
        expiresAt: Date.now() + SESSION_TTL_MS,
      });
      return Response.json(
        {
          jsonrpc: "2.0",
          id: message.id,
          result: {
            protocolVersion,
            capabilities: { tools: {} },
            serverInfo: { name: "apex-core-yui", version: "0.1.0" },
            instructions: "Read-only tools are scoped to the verified caller. Do not supply or infer another user's or organization's identity.",
          },
        },
        { headers: { "Mcp-Session-Id": sessionId } },
      );
    }

    const session = sessionFor(c, user);
    if (session instanceof Response) return session;
    if (message.method === "notifications/initialized" && !hasId) {
      session.initialized = true;
      return new Response(null, { status: 202 });
    }
    if (message.method === "ping" && hasId) {
      return Response.json({ jsonrpc: "2.0", id: message.id, result: {} });
    }
    if (!hasId && message.method.startsWith("notifications/")) return new Response(null, { status: 202 });
    if (!session.initialized) return rpcError(message.id, -32600, "Send notifications/initialized before using tools.");
    if (c.req.header("mcp-protocol-version") !== session.protocolVersion) {
      return rpcError(message.id, -32600, "MCP-Protocol-Version does not match the initialized session.");
    }

    if (message.method === "tools/list" && hasId) {
      return Response.json({ jsonrpc: "2.0", id: message.id, result: { tools: READ_ONLY_TOOLS } });
    }
    if (message.method === "tools/call" && hasId) {
      const name = params["name"];
      if (name !== "whoami" && name !== "list_my_organizations" && name !== "list_my_notifications") {
        return rpcError(message.id, -32602, "Unknown or unavailable read-only tool.");
      }
      const args = validArgs(name, params["arguments"] ?? {});
      if (!args) return rpcError(message.id, -32602, "Invalid tool arguments.");
      try {
        const data = await runReadTool(name, args, user);
        return Response.json({
          jsonrpc: "2.0",
          id: message.id,
          result: { content: [{ type: "text", text: JSON.stringify(data) }] },
        });
      } catch {
        return Response.json({
          jsonrpc: "2.0",
          id: message.id,
          result: { content: [{ type: "text", text: "The scoped read operation failed." }], isError: true },
        });
      }
    }
    return rpcError(message.id, -32601, "Method not found.");
  });

  return router;
}

/** Attach the verified-user Core MCP transport and protected-resource metadata to an app. */
export function mountCoreMcp(app: Hono, options: McpOptions = {}): void {
  const metadata = () => {
    const value = coreMcpMetadata({ resourceUrl: options.resourceUrl, authIssuerUrl: options.authIssuerUrl });
    return value ? Response.json(value) : Response.json({ error: "mcp_unconfigured" }, { status: 503 });
  };
  const router = createCoreMcpRouter(options);
  app.get("/.well-known/oauth-protected-resource", metadata);
  app.route("/mcp", router);
  app.route("/mcp/", router);
}
