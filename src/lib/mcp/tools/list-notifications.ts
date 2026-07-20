import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForCaller, textResult, errorResult } from "../supabase";

export default defineTool({
  name: "list_my_notifications",
  title: "List my notifications",
  description: "List recent notifications for the signed-in user.",
  inputSchema: {
    limit: z.number().int().min(1).max(100).optional().describe("Max notifications to return (default 20)."),
    unreadOnly: z.boolean().optional().describe("If true, return only unread notifications."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ limit, unreadOnly }, ctx) => {
    if (!ctx.isAuthenticated()) return errorResult("Not authenticated");
    const supabase = supabaseForCaller(ctx);
    let query = supabase
      .from("notifications")
      .select("id, title, body, category, is_read, created_at")
      .eq("user_id", ctx.getUserId())
      .order("created_at", { ascending: false })
      .limit(limit ?? 20);
    if (unreadOnly) query = query.eq("is_read", false);
    const { data, error } = await query;
    if (error) return errorResult(error.message);
    return textResult({ notifications: data ?? [] });
  },
});
