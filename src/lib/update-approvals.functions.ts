import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

type SubmitInput = {
  title: string;
  body: string;
  summary: string | null;
  category: string;
  slug: string | null;
  model: string | null;
  prompt: string | null;
};

const CATEGORIES = ["update", "release", "announcement", "note"];

function text(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const t = value.trim();
  return t ? t.slice(0, max) : null;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/**
 * An AI-written update goes into the owner's approval queue.
 * It is stored as a pending draft and can never reach the live feed
 * until the owner approves it (the database enforces this too).
 */
export const submitAiSiteUpdate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown): SubmitInput => {
    const i = (input ?? {}) as Record<string, unknown>;
    const title = text(i["title"], 200);
    const body = text(i["body"], 40000);
    if (!title) throw new Error("The update needs a title.");
    if (!body) throw new Error("The update needs a body.");
    const category = text(i["category"], 40) ?? "update";
    return {
      title,
      body,
      summary: text(i["summary"], 300),
      category: CATEGORIES.includes(category) ? category : "update",
      slug: text(i["slug"], 90),
      model: text(i["model"], 120),
      prompt: text(i["prompt"], 4000),
    };
  })
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    const [{ data: isOwner }, { data: builder }] = await Promise.all([
      supabase.rpc("am_i_platform_owner"),
      (supabase.from("ai_builder_access") as any)
        .select("id")
        .eq("user_id", userId)
        .maybeSingle(),
    ]);
    if (!isOwner && !builder) throw new Error("You are not authorized to draft site updates.");

    const base = slugify(data.slug ?? data.title) || `ai-update-${Date.now()}`;
    const slug = `${base}-${Math.random().toString(36).slice(2, 6)}`;

    const { data: row, error } = await (supabase.from("site_updates") as any)
      .insert({
        slug,
        title: data.title,
        summary: data.summary,
        body: data.body,
        category: data.category,
        status: "draft",
        origin: "ai",
        review_status: "pending",
        submitted_by: userId,
        submitted_at: new Date().toISOString(),
        author_name: "Apex AI",
        ai_model: data.model,
        ai_prompt: data.prompt,
      })
      .select("id, slug, title, review_status")
      .single();

    if (error) throw new Error(error.message);
    return { update: row as { id: string; slug: string; title: string; review_status: string } };
  });
