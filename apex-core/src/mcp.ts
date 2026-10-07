import { randomUUID } from "node:crypto";
import { Hono, type Context } from "hono";
import { caller, type Caller } from "./http.js";
import { env } from "./env.js";
import { query } from "./db.js";

const SESSION_TTL_MS = 30 * 60 * 1000;
const MAX_SESSIONS = 5000;
const MAX_BODY_BYTES = 64 * 1024;
const SUPPORTED_PROTOCOLS = ["2025-06-18", "2025-03-26"] as const;
type ProtocolVersion = (typeof SUPPORTED_PROTOCOLS)[number];
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type McpSession = {
  callerId: string;
  protocolVersion: ProtocolVersion;
  initialized: boolean;
  expiresAt: number;
};

type JsonRpcRequest = {
  jsonrpc: "2.0";
  id?: string | number;
  method: string;
  params?: Record<string, unknown>;
};

export type CoreMcpReadTool =
  | "whoami"
  | "list_my_organizations"
  | "list_my_projects"
  | "list_my_notifications";
export type CoreMcpQuery = (sql: string, params?: unknown[]) => Promise<unknown[]>;
export type CoreMcpCallerResolver = (context: Context) => Promise<Caller | null>;
export type CoreMcpReadToolHandler = (
  name: CoreMcpReadTool,
  args: Record<string, unknown>,
  user: Caller,
) => Promise<unknown>;

type McpOptions = {
  resolveCaller?: CoreMcpCallerResolver;
  runReadTool?: CoreMcpReadToolHandler;
  readQuery?: CoreMcpQuery;
  resourceUrl?: string;
  authIssuerUrl?: string;
  allowedOrigins?: string[];
  tier?: string;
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
    description: "List only organizations the authenticated user created or explicitly joined.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  },
  {
    name: "list_my_projects",
    title: "List my projects",
    description: "List projects for one organization the authenticated user is authorized to access.",
    inputSchema: {
      type: "object",
      properties: { organizationId: { type: "string", format: "uuid" } },
      required: ["organizationId"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  },
  {
    name: "list_my_notifications",
    title: "List my notifications",
    description: "List only this user's notifications for one authorized organization.",
    inputSchema: {
      type: "object",
      properties: {
        organizationId: { type: "string", format: "uuid" },
        limit: { type: "integer", minimum: 1, maximum: 100, default: 20 },
        unreadOnly: { type: "boolean" },
      },
      required: ["organizationId"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  },
] as const;

function absoluteUrl(value: string | undefined): URL | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (
      (url.protocol !== "https:" && !(env.tier === "development" && url.protocol === "http:")) ||
      url.username || url.password || url.search || url.hash
    ) return null;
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

function rpcError(id: string | number | null, code: number, message: string, status = 400, data?: unknown): Response {
  return Response.json(
    { jsonrpc: "2.0", id, error: { code, message, ...(data === undefined ? {} : { data }) } },
    { status },
  );
}

export function coreMcpOriginAllowed(origin: string | undefined, allowedOrigins = env.allowedOrigins, tier = env.tier): boolean {
  if (!origin) return true;
  return allowedOrigins.includes(origin) || (tier === "development" && allowedOrigins.includes("*"));
}

function validArgs(name: CoreMcpReadTool, value: unknown): Record<string, unknown> | null {
  if (!isRecord(value)) return null;
  const keys = Object.keys(value);
  if (name === "whoami" || name === "list_my_organizations") return keys.length === 0 ? {} : null;

  const organizationId = value["organizationId"];
  if (typeof organizationId !== "string" || !UUID_RE.test(organizationId)) return null;
  if (name === "list_my_projects") {
    return keys.length === 1 ? { organizationId } : null;
  }
  if (keys.some((key) => key !== "organizationId" && key !== "limit" && key !== "unreadOnly")) return null;
  const limit = value["limit"];
  const unreadOnly = value["unreadOnly"];
  if (limit !== undefined && (!Number.isInteger(limit) || Number(limit) < 1 || Number(limit) > 100)) return null;
  if (unreadOnly !== undefined && typeof unreadOnly !== "boolean") return null;
  return {
    organizationId,
    ...(limit === undefined ? {} : { limit }),
    ...(unreadOnly === undefined ? {} : { unreadOnly }),
  };
}

async function requireBusinessScope(userId: string, organizationId: string, readQuery: CoreMcpQuery): Promise<void> {
  const rows = await readQuery(
    `select (
       exists (
         select 1 from public.organization_members
          where organization_id = $1::uuid and user_id = $2::uuid
       ) or exists (
         select 1 from public.organizations
          where id = $1::uuid and created_by = $2::uuid
       )
     ) as authorized`,
    [organizationId, userId],
  ) as Array<{ authorized?: boolean }>;
  if (rows[0]?.authorized !== true) throw new Error("business_scope_denied");
}

export async function runCoreMcpReadTool(
  name: CoreMcpReadTool,
  args: Record<string, unknown>,
  user: Caller,
  readQuery: CoreMcpQuery = query as unknown as CoreMcpQuery,
): Promise<unknown> {
  switch (name) {
    case "whoami": {
      const roles = await readQuery(
        "select role::text as role from public.user_roles where user_id = $1::uuid order by role::text",
        [user.id],
      ) as Array<{ role: string }>;
      return { userId: user.id, email: user.email, roles: roles.map((row) => row.role) };
    }
    case "list_my_organizations": {
      const organizations = await readQuery(
        `select o.id::text as id, o.name, o.relationship_status::text as status, o.created_at::text as created_at
           from public.organizations o
          where o.created_by = $1::uuid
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
    case "list_my_projects": {
      const organizationId = String(args["organizationId"]);
      await requireBusinessScope(user.id, organizationId, readQuery);
      const projects = await readQuery(
        `select id::text as id, organization_id::text as organization_id, name,
                status::text as status, priority::text as priority,
                created_at::text as created_at, updated_at::text as updated_at
           from public.organization_projects
          where organization_id = $1::uuid
          order by updated_at desc nulls last
          limit 100`,
        [organizationId],
      );
      return { projects };
    }
    case "list_my_notifications": {
      const organizationId = String(args["organizationId"]);
      await requireBusinessScope(user.id, organizationId, readQuery);
      const limit = Number(args["limit"] ?? 20);
      const unreadOnly = args["unreadOnly"] === true;
      const notifications = await readQuery(
        `select id::text as id, title, body, notification_type::text as notification_type,
                read_at::text as read_at, created_at::text as created_at
           from public.notifications
          where user_id = $1::uuid and organization_id = $2::uuid
            and ($3::boolean = false or read_at is null)
          order by created_at desc
          limit $4`,
        [user.id, organizationId, unreadOnly, limit],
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
  const readQuery = options.readQuery ?? (query as unknown as CoreMcpQuery);
  const runReadTool = options.runReadTool ?? ((name, args, user) => runCoreMcpReadTool(name, args, user, readQuery));
  const allowedOrigins = options.allowedOrigins ?? env.allowedOrigins;
  const tier = options.tier ?? env.tier;

  function originError(c: Context): Response | null {
    return coreMcpOriginAllowed(c.req.header("origin"), allowedOrigins, tier)
      ? null
      : Response.json({ error: "origin_not_allowed" }, { status: 403 });
  }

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

  function expireSessions(now = Date.now()): void {
    for (const [id, session] of sessions) if (session.expiresAt <= now) sessions.delete(id);
  }

  function sessionFor(c: Context, user: Caller): McpSession | Response {
    expireSessions();
    const id = c.req.header("mcp-session-id");
    const session = id ? sessions.get(id) : undefined;
    if (!id || !session || session.callerId !== user.id) return new Response(null, { status: 404 });
    if (c.req.header("mcp-protocol-version") !== session.protocolVersion) {
      return rpcError(null, -32600, "MCP-Protocol-Version does not match the initialized session.");
    }
    session.expiresAt = Date.now() + SESSION_TTL_MS;
    return session;
  }

  router.get("/", (c) => {
    const rejected = originError(c);
    return rejected ?? new Response(null, { status: 405, headers: { Allow: "POST, DELETE" } });
  });

  router.delete("/", async (c) => {
    const rejected = originError(c);
    if (rejected) return rejected;
    const user = await resolveCaller(c);
    if (!user || user.authSource !== "apex_session") return unauthorized();
    expireSessions();
    const id = c.req.header("mcp-session-id");
    const session = id ? sessions.get(id) : undefined;
    if (session?.callerId === user.id) sessions.delete(id!);
    return new Response(null, { status: 204 });
  });

  router.post("/", async (c) => {
    const rejected = originError(c);
    if (rejected) return rejected;
    if (!coreMcpMetadata({ resourceUrl, authIssuerUrl: options.authIssuerUrl })) {
      return c.json({ error: "mcp_unconfigured" }, 503);
    }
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
    const hasId = Object.prototype.hasOwnProperty.call(parsed, "id");
    const rawId = parsed["id"];
    if (hasId && !(typeof rawId === "string" || typeof rawId === "number")) {
      return rpcError(null, -32600, "Invalid JSON-RPC id.");
    }
    const id = hasId ? (rawId as string | number) : null;
    if (parsed["params"] !== undefined && !isRecord(parsed["params"])) {
      return rpcError(id, -32602, "Invalid params.");
    }
    const params = (parsed["params"] ?? {}) as Record<string, unknown>;
    const method = parsed["method"];

    if (method === "initialize") {
      if (!hasId) return rpcError(null, -32600, "initialize must be a request.");
      if (c.req.header("mcp-session-id")) return rpcError(id, -32600, "initialize cannot reuse a session.");
      const requestedVersion = params["protocolVersion"];
      if (!SUPPORTED_PROTOCOLS.includes(requestedVersion as ProtocolVersion)) {
        return rpcError(id, -32602, "Unsupported MCP protocol version.", 400, { supported: SUPPORTED_PROTOCOLS });
      }
      const protocolVersion = requestedVersion as ProtocolVersion;
      const protocolHeader = c.req.header("mcp-protocol-version");
      if (protocolHeader && protocolHeader !== protocolVersion) {
        return rpcError(id, -32600, "MCP-Protocol-Version does not match initialize params.");
      }
      expireSessions();
      if (sessions.size >= MAX_SESSIONS) return c.json({ error: "mcp_session_capacity" }, 503);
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
          id,
          result: {
            protocolVersion,
            capabilities: { tools: {} },
            serverInfo: { name: "apex-core-yui", version: "0.1.0" },
            instructions: "Tools are read-only. Organization-scoped reads require an organization the verified caller created or joined.",
          },
        },
        { headers: { "Mcp-Session-Id": sessionId } },
      );
    }

    const session = sessionFor(c, user);
    if (session instanceof Response) return session;
    if (method === "notifications/initialized" && !hasId) {
      session.initialized = true;
      return new Response(null, { status: 202 });
    }
    if (method === "ping" && hasId) return Response.json({ jsonrpc: "2.0", id, result: {} });
    if (!hasId && method.startsWith("notifications/")) return new Response(null, { status: 202 });
    if (!session.initialized) return rpcError(id, -32600, "Send notifications/initialized before using tools.");

    if (method === "tools/list" && hasId) {
      return Response.json({ jsonrpc: "2.0", id, result: { tools: READ_ONLY_TOOLS } });
    }
    if (method === "tools/call" && hasId) {
      const name = params["name"];
      if (
        name !== "whoami" && name !== "list_my_organizations" &&
        name !== "list_my_projects" && name !== "list_my_notifications"
      ) return rpcError(id, -32602, "Unknown or unavailable read-only tool.");
      const args = validArgs(name, params["arguments"] ?? {});
      if (!args) return rpcError(id, -32602, "Invalid tool arguments.");
      try {
        const data = await runReadTool(name, args, user);
        return Response.json({ jsonrpc: "2.0", id, result: { content: [{ type: "text", text: JSON.stringify(data) }] } });
      } catch {
        return Response.json({
          jsonrpc: "2.0", id,
          result: { content: [{ type: "text", text: "The scoped read operation failed." }], isError: true },
        });
      }
    }
    return rpcError(id, -32601, "Method not found.", 404);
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
