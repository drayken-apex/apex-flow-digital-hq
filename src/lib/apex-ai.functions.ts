import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  resolveModel,
  type BuilderTier,
  builderBriefing,
  callChat,
  contextBriefing,
  memberBriefing,
  memoryBriefing,
  summarizeConversation,
  trimText,
  type ChatTurn,
} from "@/lib/apex-ai.server";

type ApexAiMode = "assistant" | "builder";

type ChatInput = {
  question: string;
  conversationId: string | null;
  mode: ApexAiMode;
  pagePath: string | null;
  pageTitle: string | null;
  pageHeading: string | null;
  serviceSlug: string | null;
};

function validateChat(input: unknown): ChatInput {
  const i = (input ?? {}) as Record<string, unknown>;
  const question = trimText(i["question"], 8000);
  if (!question || question.length < 2) throw new Error("Type something first.");
  return {
    question,
    conversationId: trimText(i["conversationId"], 60),
    mode: i["mode"] === "builder" ? "builder" : "assistant",
    pagePath: trimText(i["pagePath"], 200),
    pageTitle: trimText(i["pageTitle"], 240),
    pageHeading: trimText(i["pageHeading"], 240),
    serviceSlug: trimText(i["serviceSlug"], 120),
  };
}

/** Who is asking, so the assistant can answer for their position. */
async function describeMember(supabase: any, userId: string) {
  const [owner, manager, profile] = await Promise.all([
    supabase.rpc("am_i_platform_owner"),
    supabase.rpc("am_i_manager"),
    supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
  ]);
  const row = (profile.data ?? {}) as Record<string, unknown>;
  const role = owner.data ? "owner" : manager.data ? "manager" : "customer";
  return {
    role,
    isOwner: !!owner.data,
    displayName:
      trimText(row["full_name"], 120) ?? trimText(row["name"], 120) ?? trimText(row["display_name"], 120),
    email: trimText(row["email"], 160),
  };
}

/** The signed-in chat: keeps history in the database and recalls earlier threads. */
export const apexAiChat = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(validateChat)
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context as { supabase: any; userId: string };

    // Authorization decides the model, not the client. Unauthorized accounts are
    // quietly served the standard assistant instead of the coding-capable model.
    let canBuild = false;
    let tier: BuilderTier = null;
    if (data.mode === "builder") {
      const [{ data: allowed }, { data: row }] = await Promise.all([
        supabase.rpc("can_i_build"),
        supabase.from("ai_builder_access").select("tier, enabled").eq("user_id", userId).maybeSingle(),
      ]);
      canBuild = !!allowed;
      tier = canBuild ? ((row?.tier as BuilderTier) ?? "standard") : null;
    }
    const resolved = resolveModel(data.mode, { canBuild, tier });
    const effectiveMode = resolved.mode;

    // Resolve (or open) the thread this message belongs to.
    let conversationId = data.conversationId;
    if (conversationId) {
      const { data: existing } = await supabase
        .from("ai_conversations")
        .select("id")
        .eq("id", conversationId)
        .maybeSingle();
      if (!existing) conversationId = null;
    }
    if (!conversationId) {
      const { data: created, error } = await supabase
        .from("ai_conversations")
        .insert({
          user_id: userId,
          mode: effectiveMode,
          title: data.question.replace(/\s+/g, " ").slice(0, 70),
          page_path: data.pagePath,
        })
        .select("id")
        .single();
      if (error) throw new Error(error.message);
      conversationId = created.id as string;
    }

    const [{ data: priorMessages }, { data: otherThreads }, member] = await Promise.all([
      supabase
        .from("ai_messages")
        .select("role, content")
        .eq("conversation_id", conversationId)
        .order("created_at", { ascending: true })
        .limit(40),
      supabase
        .from("ai_conversations")
        .select("title, summary, last_message_at")
        .neq("id", conversationId)
        .eq("archived", false)
        .order("last_message_at", { ascending: false })
        .limit(10),
      describeMember(supabase, userId),
    ]);

    const history: ChatTurn[] = ((priorMessages ?? []) as ChatTurn[])
      .filter((m) => m.content && (m.role === "user" || m.role === "assistant"))
      .slice(-24);

    const memory = memoryBriefing((otherThreads ?? []) as any[]);
    const page = contextBriefing({
      pagePath: data.pagePath,
      pageTitle: data.pageTitle,
      pageHeading: data.pageHeading,
      serviceSlug: data.serviceSlug,
      visitor: {},
    });

    const system =
      effectiveMode === "builder"
        ? [
            builderBriefing(),
            member.displayName ? `You are working with ${member.displayName} (${member.role}).` : "",
            tier === "unrestricted"
              ? "This account is unrestricted: go as deep as needed, including multi-file refactors and migrations."
              : "",
          ]
            .filter(Boolean)
            .join("\n")
        : memberBriefing(member);

    const answer = await callChat(resolved.model, [
      { role: "system", content: system },
      ...(memory ? [{ role: "system", content: memory }] : []),
      ...(page && effectiveMode === "assistant" ? [{ role: "system", content: page }] : []),
      ...history,
      { role: "user", content: data.question },
    ]);
    if (!answer) throw new Error("Apex AI came back empty — try rephrasing.");

    const turns: ChatTurn[] = [...history, { role: "user", content: data.question }, { role: "assistant", content: answer }];
    const note = await summarizeConversation(turns);

    await supabase.from("ai_messages").insert([
      { conversation_id: conversationId, user_id: userId, role: "user", content: data.question },
      { conversation_id: conversationId, user_id: userId, role: "assistant", content: answer },
    ]);
    await supabase
      .from("ai_conversations")
      .update({
        last_message_at: new Date().toISOString(),
        mode: effectiveMode,
        ...(note.title ? { title: note.title } : {}),
        ...(note.summary ? { summary: note.summary } : {}),
      })
      .eq("id", conversationId);

    return {
      conversationId,
      answer,
      title: note.title,
      mode: effectiveMode,
      tier,
      downgraded: resolved.downgraded,
    };
  });

/** Thread list for the signed-in person, plus whether builder mode is unlocked. */
export const listApexConversations = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context as { supabase: any; userId: string };
    const [{ data: rows }, { data: allowed }, { data: access }] = await Promise.all([
      supabase
        .from("ai_conversations")
        .select("id, mode, title, summary, page_path, last_message_at, created_at")
        .eq("archived", false)
        .order("last_message_at", { ascending: false })
        .limit(50),
      supabase.rpc("can_i_build"),
      supabase.from("ai_builder_access").select("tier").eq("user_id", userId).maybeSingle(),
    ]);
    const canBuild = !!allowed;
    return {
      conversations: (rows ?? []) as any[],
      canBuild,
      tier: (canBuild ? ((access?.tier as BuilderTier) ?? "standard") : null) as BuilderTier,
    };
  });

/** Full transcript of one remembered thread. */
export const loadApexConversation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const id = trimText((input as Record<string, unknown>)?.["conversationId"], 60);
    if (!id) throw new Error("Missing conversation.");
    return { conversationId: id };
  })
  .handler(async ({ data, context }) => {
    const { supabase } = context as { supabase: any };
    const { data: rows, error } = await supabase
      .from("ai_messages")
      .select("id, role, content, created_at")
      .eq("conversation_id", data.conversationId)
      .order("created_at", { ascending: true })
      .limit(200);
    if (error) throw new Error(error.message);
    return { messages: (rows ?? []) as any[] };
  });

/** Forgets a thread for good. */
export const deleteApexConversation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const id = trimText((input as Record<string, unknown>)?.["conversationId"], 60);
    if (!id) throw new Error("Missing conversation.");
    return { conversationId: id };
  })
  .handler(async ({ data, context }) => {
    const { supabase } = context as { supabase: any };
    const { error } = await supabase.from("ai_conversations").delete().eq("id", data.conversationId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
