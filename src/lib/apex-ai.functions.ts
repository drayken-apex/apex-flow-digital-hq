import { ownerAgents } from "@/lib/owner-agents";
import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  type BuilderTier,
  builderBriefing,
  contextBriefing,
  memberBriefing,
  memoryBriefing,
  summarizeConversation,
  trimText,
  type ChatTurn,
} from "@/lib/apex-ai.server";
import {
  resolveRuntime,
  runtimeChat,
  runtimeText,
  type RuntimeMessage,
} from "@/lib/apex-ai-runtime.server";
import {
  harvestMemories,
  loadMemories,
  loadPersonality,
  memoryFactsBriefing,
  personalityBriefing,
} from "@/lib/apex-ai-mind.server";
import { doctrineBriefing, type DoctrineRole } from "@/lib/apex-ai-doctrine.server";
import { suggestFollowUps, type FollowUpTurn } from "@/lib/apex-ai-followups.server";
import {
  runTool,
  toolBriefing,
  toolSchemas,
  toolsFor,
  type ToolActivity,
  type ToolRole,
} from "@/lib/apex-ai-tools.server";


type ApexAiMode = "assistant" | "builder";

type ChatInput = {
  question: string;
  conversationId: string | null;
  mode: ApexAiMode;
  pagePath: string | null;
  pageTitle: string | null;
  pageHeading: string | null;
  serviceSlug: string | null;
  allowActions: boolean;
  agentId: string | null;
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
    allowActions: i["allowActions"] === true,
    agentId: trimText(i["agentId"], 40),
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

    const agent = ownerAgents.find(([id]) => id === data.agentId);
    if (data.agentId) {
      const { data: isOwner } = await supabase.rpc("am_i_platform_owner");
      if (!isOwner || !agent) throw new Error("Owner agent unavailable.");
      data.allowActions = false;
      data.mode = "assistant";
      data.conversationId = null;
    }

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
    const effectiveMode: ApexAiMode = data.mode === "builder" && canBuild ? "builder" : "assistant";
    const downgraded = data.mode === "builder" && !canBuild;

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

    const [{ data: priorMessages }, { data: otherThreads }, member, personality] = await Promise.all([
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
      loadPersonality(supabase),
    ]);

    // Long-term memory rows and the active runtime, resolved in parallel.
    const [memories, runtime] = await Promise.all([
      personality.memory_enabled ? loadMemories(supabase, userId) : Promise.resolve([]),
      resolveRuntime({ deep: effectiveMode === "builder" || personality.depth === "deep" }),
    ]);

    const history: ChatTurn[] = ((priorMessages ?? []) as ChatTurn[])
      .filter((m) => m.content && (m.role === "user" || m.role === "assistant"))
      .slice(-24);

    const recent = memoryBriefing((otherThreads ?? []) as any[]);
    const facts = memoryFactsBriefing(memories);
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

    // Live tools: reads for everyone, actions only when the owner turned them on.
    const role = member.role as ToolRole;
    const tools = toolsFor(role, data.allowActions);
    const schemas = toolSchemas(tools);
    const canAct = role === "owner";

    const convo: RuntimeMessage[] = [
      { role: "system", content: personalityBriefing(personality) },
      {
        role: "system",
        content: doctrineBriefing({
          role: (role === "owner" || role === "manager" || role === "employee" ? role : "customer") as DoctrineRole,
          canAct: canAct && data.allowActions,
          hasTools: tools.length > 0,
        }),
      },
      { role: "system", content: system },
      ...(agent ? [{
        role: "system" as const,
        content: `Act as the ${agent[1]} specialist. ${agent[2]} Cite observations and say which tools actually ran. Do not claim access to Codex plugins.`,
      }] : []),
      { role: "system", content: toolBriefing(tools, canAct) },

      ...(facts ? [{ role: "system" as const, content: facts }] : []),
      ...(recent ? [{ role: "system" as const, content: recent }] : []),
      ...(page && effectiveMode === "assistant"
        ? [{ role: "system" as const, content: page }]
        : []),
      ...history.map((h) => ({ role: h.role, content: h.content }) as RuntimeMessage),
      { role: "user", content: data.question },
    ];

    const activity: ToolActivity[] = [];
    let answer = "";
    // A persistent intelligence is allowed to work: chain far more tool steps
    // than a chat widget would before it has to answer.
    for (let step = 0; step < 16; step += 1) {
      const message = await runtimeChat(runtime, convo, schemas);
      const calls = message.tool_calls ?? [];
      if (!calls.length) {
        answer = String(message.content ?? "").trim();
        break;
      }
      convo.push({ role: "assistant", content: message.content ?? "", tool_calls: calls });
      for (const call of calls) {
        let args: Record<string, unknown> = {};
        try {
          args = JSON.parse(call.function.arguments || "{}") as Record<string, unknown>;
        } catch {
          args = {};
        }
        const allowed = tools.some((t) => t.name === call.function.name);
        const outcome = allowed
          ? await runTool(call.function.name, args, { supabase, userId })
          : {
              result: {
                error:
                  "Not permitted for this account or actions are switched off for this message.",
              },
              activity: {
                name: call.function.name,
                label: call.function.name.replace(/_/g, " "),
                mutates: true,
                ok: false,
                args: JSON.stringify(args),
                detail: "blocked — actions not enabled",
              } satisfies ToolActivity,
            };
        activity.push(outcome.activity);
        convo.push({
          role: "tool",
          tool_call_id: call.id,
          content: JSON.stringify(outcome.result).slice(0, 12000),
        });
      }
    }

    if (!answer) {
      // The model ran out of steps still holding tools — ask it to conclude.
      answer = await runtimeText(runtime, [
        ...convo
          .filter((m) => m.role === "system")
          .map((m) => ({ role: "system" as const, content: String(m.content ?? "") })),
        {
          role: "user",
          content: `${data.question}\n\nTool results so far:\n${JSON.stringify(activity).slice(0, 4000)}\n\nAnswer now from what you have.`,
        },
      ]);
    }
    if (!answer) throw new Error("Apex AI came back empty — try rephrasing.");

    const turns: ChatTurn[] = [...history, { role: "user", content: data.question }, { role: "assistant", content: answer }];

    // Short-term recall (thread summary) and long-term memory are written together.
    const [note, remembered, followUps] = await Promise.all([
      summarizeConversation(turns),
      personality.memory_enabled
        ? harvestMemories({
            runtime,
            supabase,
            userId,
            conversationId: conversationId as string,
            existing: memories,
            turns: turns.slice(-4),
          })
        : Promise.resolve(0),
      suggestFollowUps({
        complete: (messages) => runtimeText(runtime, messages as RuntimeMessage[]),
        turns: turns.map((t) => ({ role: t.role, content: t.content })) as FollowUpTurn[],
        audience:
          effectiveMode === "builder"
            ? "an authorized builder who can ask for code, migrations and reviews"
            : "an operator working their own workspace, pipeline, prospects and revenue",
      }),
    ]);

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

    // Auditable trail: which runtime answered and which tools it used.
    if (activity.length) {
      await supabase.from("ai_activity_log").insert(
        activity.map((a) => ({
          user_id: userId,
          conversation_id: conversationId,
          runtime_label: runtime.label,
          model: runtime.model,
          tool_name: a.name,
          mutates: a.mutates,
          ok: a.ok,
          detail: a.detail.slice(0, 500),
        })),
      );
    }

    return {
      conversationId,
      answer,
      title: note.title,
      mode: effectiveMode,
      tier,
      downgraded,
      activity,
      actionsEnabled: data.allowActions && canAct,
      canAct,
      runtime: { label: runtime.label, model: runtime.model, isLocal: runtime.isLocal },
      memoriesWritten: remembered,
      assistantName: personality.assistant_name,
      followUps,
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
