import { defineTool } from "@lovable.dev/mcp-js";
import { supabaseForCaller, textResult, errorResult } from "../supabase";

export default defineTool({
  name: "list_my_organizations",
  title: "List my organizations",
  description: "List organizations the signed-in user is a member of. Respects Apex row-level security.",
  inputSchema: {},
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async (_input, ctx) => {
    if (!ctx.isAuthenticated()) return errorResult("Not authenticated");
    const supabase = supabaseForCaller(ctx);
    const { data, error } = await supabase
      .from("organizations")
      .select("id, name, status, created_at")
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) return errorResult(error.message);
    return textResult({ organizations: data ?? [] });
  },
});
