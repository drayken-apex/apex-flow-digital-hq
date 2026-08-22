import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";

export type SiteUpdate = {
  id: string;
  slug: string;
  title: string;
  summary: string | null;
  body: string;
  category: string;
  status: string;
  pinned: boolean;
  published_at: string | null;
  origin: string;
  review_status: string;
  submitted_by: string | null;
  submitted_at: string | null;
  reviewed_at: string | null;
  review_note: string | null;
  ai_model: string | null;
  ai_prompt: string | null;
  author_name: string | null;
  created_at: string;
  updated_at: string;
};

export const UPDATE_CATEGORIES = [
  { value: "update", label: "Product update" },
  { value: "release", label: "Release" },
  { value: "announcement", label: "Announcement" },
  { value: "note", label: "Field note" },
] as const;

/** Anonymous-safe reader for the published feed (works self-hosted too). */
function publicClient() {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  const url = process.env["SUPABASE_URL"]!;
  return createClient(url, key, {
    auth: { persistSession: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) {
          headers.delete("Authorization");
        }
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
}

/** Published updates, newest first, pinned posts on top. */
export const listPublishedUpdates = createServerFn({ method: "GET" }).handler(async () => {
  const { data, error } = await publicClient()
    .from("site_updates")
    .select("id, slug, title, summary, category, pinned, published_at, author_name")
    .eq("status", "published")
    .eq("review_status", "approved")
    .order("pinned", { ascending: false })
    .order("published_at", { ascending: false })
    .limit(60);
  if (error) return { updates: [] as Array<Partial<SiteUpdate>> };
  return { updates: (data ?? []) as Array<Partial<SiteUpdate>> };
});

/** One published update by slug. */
export const getPublishedUpdate = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => {
    const slug = typeof (input as any)?.slug === "string" ? (input as any).slug.slice(0, 160) : "";
    if (!slug) throw new Error("Missing update");
    return { slug };
  })
  .handler(async ({ data }) => {
    const { data: row } = await publicClient()
      .from("site_updates")
      .select("id, slug, title, summary, body, category, published_at, author_name")
      .eq("status", "published")
      .eq("review_status", "approved")
      .eq("slug", data.slug)
      .maybeSingle();
    return { update: (row ?? null) as Partial<SiteUpdate> | null };
  });
