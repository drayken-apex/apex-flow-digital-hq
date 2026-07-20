import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForCaller, textResult, errorResult } from "../supabase";

export default defineTool({
  name: "list_my_projects",
  title: "List my projects",
  description: "List Apex projects visible to the signed-in user. Optionally filter by organization id.",
  inputSchema: {
    organizationId: z.string().uuid().optional().describe("Filter to a single organization."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ organizationId }, ctx) => {
    if (!ctx.isAuthenticated()) return errorResult("Not authenticated");
    const supabase = supabaseForCaller(ctx);
    let query = supabase
      .from("organization_projects")
      .select("id, organization_id, name, status, priority, created_at, updated_at")
      .order("updated_at", { ascending: false })
      .limit(100);
    if (organizationId) query = query.eq("organization_id", organizationId);
    const { data, error } = await query;
    if (error) return errorResult(error.message);
    return textResult({ projects: data ?? [] });
  },
});
