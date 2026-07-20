import { defineTool } from "@lovable.dev/mcp-js";
import { supabaseForCaller, textResult, errorResult } from "../supabase";

export default defineTool({
  name: "whoami",
  title: "Who am I",
  description: "Return the signed-in user's id, email, and platform roles.",
  inputSchema: {},
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async (_input, ctx) => {
    const userId = ctx.getUserId();
    if (!ctx.isAuthenticated() || !userId) return errorResult("Not authenticated");
    const supabase = supabaseForCaller(ctx);
    const { data: roles, error } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId);
    if (error) return errorResult(error.message);
    return textResult({
      userId,
      email: ctx.getUserEmail(),
      roles: (roles ?? []).map((r) => r.role),
    });
  },
});
