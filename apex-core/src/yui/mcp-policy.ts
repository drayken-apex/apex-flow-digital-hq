export type CoreMcpPermission = "READ" | "DRAFT";

/** Initial Core allowlist. No EXECUTE or external-action capability is representable here. */
export const CORE_MCP_TOOL_POLICY = {
  whoami: "READ",
  list_my_organizations: "READ",
  list_my_projects: "READ",
  list_my_notifications: "READ",
  draft_memory: "DRAFT",
} as const satisfies Record<string, CoreMcpPermission>;

export type CoreMcpTool = keyof typeof CORE_MCP_TOOL_POLICY;
export type BusinessScopeQuery = (sql: string, params: unknown[]) => Promise<Array<{ authorized?: boolean }>>;

export type VerifiedBusinessContext = {
  userId: string;
  organizationId: string;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function permissionForCoreMcpTool(name: string): CoreMcpPermission | null {
  return Object.prototype.hasOwnProperty.call(CORE_MCP_TOOL_POLICY, name)
    ? CORE_MCP_TOOL_POLICY[name as CoreMcpTool]
    : null;
}

/** Resolve the active business from server-owned context, then verify membership in the DB query. */
export async function verifyBusinessScope(
  context: VerifiedBusinessContext,
  query: BusinessScopeQuery,
): Promise<VerifiedBusinessContext> {
  if (!UUID.test(context.userId) || !UUID.test(context.organizationId)) {
    throw new Error("business_scope_invalid");
  }
  const rows = await query(
    `select (
       exists (
         select 1 from public.organization_members
          where organization_id = $1::uuid and user_id = $2::uuid
       ) or exists (
         select 1 from public.organizations
          where id = $1::uuid and created_by = $2::uuid
       )
     ) as authorized`,
    [context.organizationId, context.userId],
  );
  if (rows[0]?.authorized !== true) throw new Error("business_scope_denied");
  return { ...context };
}
