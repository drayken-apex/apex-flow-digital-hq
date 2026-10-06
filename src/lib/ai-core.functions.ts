// Owner-only control surface for Apex AI's mind: personality, runtimes, memory.
import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

async function assertOwner(context: any) {
  const { data: isOwner } = await context.supabase.rpc("is_platform_owner", {
    _user_id: context.userId,
  });
  if (!isOwner) throw new Error("Forbidden");
}

function text(input: unknown, max: number): string | null {
  const value = typeof input === "string" ? input.trim() : "";
  return value ? value.slice(0, max) : null;
}

function clamp(input: unknown, min: number, max: number, fallback: number): number {
  const n = typeof input === "number" ? input : Number(input);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(Math.max(Math.round(n), min), max);
}

/** Everything the AI core console renders: personality, runtimes, memory, recent activity. */
export const loadAiCore = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertOwner(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const [personality, runtimes, memory, activity] = await Promise.all([
      (supabaseAdmin.from("ai_personality") as any).select("*").eq("id", "default").maybeSingle(),
      (supabaseAdmin.from("ai_runtimes") as any)
        .select("*")
        .order("priority", { ascending: true })
        .order("label"),
      (supabaseAdmin.from("ai_memory") as any)
        .select("id, kind, subject, content, importance, pinned, source, updated_at")
        .eq("user_id", context.userId)
        .order("pinned", { ascending: false })
        .order("importance", { ascending: false })
        .limit(200),
      (supabaseAdmin.from("ai_activity_log") as any)
        .select("id, runtime_label, model, tool_name, mutates, ok, detail, created_at")
        .order("created_at", { ascending: false })
        .limit(60),
    ]);

    return {
      personality: personality.data ?? null,
      runtimes: runtimes.data ?? [],
      memory: memory.data ?? [],
      activity: activity.data ?? [],
    };
  });

/** Reshapes how Apex AI carries itself across every conversation. */
export const saveAiPersonality = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const i = (input ?? {}) as Record<string, unknown>;
    const traits = Array.isArray(i["traits"])
      ? (i["traits"] as unknown[])
          .map((t) => (typeof t === "string" ? t.trim().slice(0, 40) : ""))
          .filter(Boolean)
          .slice(0, 12)
      : [];
    return {
      assistantName: text(i["assistantName"], 60) ?? "Apex AI",
      traits,
      directive: text(i["directive"], 2000),
      proactivity: clamp(i["proactivity"], 0, 100, 60),
      depth: i["depth"] === "deep" || i["depth"] === "fast" ? (i["depth"] as string) : "balanced",
      memoryEnabled: i["memoryEnabled"] !== false,
    };
  })
  .handler(async ({ data, context }) => {
    await assertOwner(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await (supabaseAdmin.from("ai_personality") as any).upsert(
      {
        id: "default",
        assistant_name: data.assistantName,
        traits: data.traits.length ? data.traits : undefined,
        directive: data.directive,
        proactivity: data.proactivity,
        depth: data.depth,
        memory_enabled: data.memoryEnabled,
        updated_at: new Date().toISOString(),
        updated_by: context.userId,
      },
      { onConflict: "id" },
    );
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/** Adds or edits an engine Apex AI can run on — the configured Yui endpoint or another OpenAI-compatible server. */
export const saveAiRuntime = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const i = (input ?? {}) as Record<string, unknown>;
    const kind = i["kind"] === "local_openai" || i["kind"] === "openai_compatible" ? i["kind"] : null;
    if (!kind) throw new Error("Choose a supported Yui inference runtime.");
    return {
      id: text(i["id"], 60),
      label: text(i["label"], 120) ?? "Untitled runtime",
      kind,
      baseUrl: text(i["baseUrl"], 300),
      model: text(i["model"], 120) ?? "google/gemini-3.7-flash",
      reasoningModel: text(i["reasoningModel"], 120),
      apiKeySecretName: text(i["apiKeySecretName"], 120),
      isLocal: kind === "local_openai",
      enabled: i["enabled"] === true,
      priority: clamp(i["priority"], 1, 999, 100),
      notes: text(i["notes"], 1000),
    };
  })
  .handler(async ({ data, context }) => {
    await assertOwner(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const row = {
      label: data.label,
      kind: data.kind,
      base_url: data.baseUrl,
      model: data.model,
      reasoning_model: data.reasoningModel,
      api_key_secret_name: data.apiKeySecretName,
      is_local: data.isLocal,
      enabled: data.enabled,
      priority: data.priority,
      notes: data.notes,
    };
    const query = data.id
      ? (supabaseAdmin.from("ai_runtimes") as any).update(row).eq("id", data.id)
      : (supabaseAdmin.from("ai_runtimes") as any).insert(row);
    const { error } = await query;
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/** Health-checks one runtime so you know whether the Yui endpoint is reachable. */
export const probeAiRuntime = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => ({
    id: text((input as Record<string, unknown> | null)?.["id"], 60) ?? "",
  }))
  .handler(async ({ data, context }) => {
    await assertOwner(context);
    if (!data.id) throw new Error("Which runtime?");
    const { probeRuntimeRow } = await import("@/lib/apex-ai-runtime.server");
    return probeRuntimeRow(data.id);
  });

/** Removes a runtime Apex AI should no longer consider. */
export const deleteAiRuntime = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => ({
    id: text((input as Record<string, unknown> | null)?.["id"], 60) ?? "",
  }))
  .handler(async ({ data, context }) => {
    await assertOwner(context);
    if (!data.id) throw new Error("Which runtime?");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await (supabaseAdmin.from("ai_runtimes") as any).delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/** Writes a fact straight into Apex AI's long-term memory, or clears one out. */
export const writeAiMemory = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const i = (input ?? {}) as Record<string, unknown>;
    return {
      action: i["action"] === "delete" ? "delete" : "create",
      id: text(i["id"], 60),
      kind: text(i["kind"], 40) ?? "fact",
      subject: text(i["subject"], 120),
      content: text(i["content"], 800),
      importance: clamp(i["importance"], 1, 100, 80),
      pinned: i["pinned"] === true,
    };
  })
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context as { supabase: any; userId: string };
    if (data.action === "delete") {
      if (!data.id) throw new Error("Which memory?");
      const { error } = await supabase.from("ai_memory").delete().eq("id", data.id).eq("user_id", userId);
      if (error) throw new Error(error.message);
      return { ok: true };
    }
    if (!data.subject || !data.content) throw new Error("A memory needs a subject and content.");
    const { error } = await supabase.from("ai_memory").insert({
      user_id: userId,
      kind: data.kind,
      subject: data.subject,
      content: data.content,
      importance: data.importance,
      pinned: data.pinned,
      source: "owner",
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });
