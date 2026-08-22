// Signed-in Apex AI: remembers past conversations and, for people the owner
// authorizes, unlocks the builder mode that can reason about and write code.
import { apexBriefing, buildContextBriefing, type AskApexContext } from "@/lib/ask-apex.server";

export const ASSISTANT_MODEL = "google/gemini-2.5-flash";
export const BUILDER_MODEL = "google/gemini-2.5-pro";
/** Deeper reasoning for accounts the owner marks unrestricted. */
export const BUILDER_MODEL_UNRESTRICTED = "google/gemini-2.5-pro";

export type BuilderTier = "standard" | "unrestricted" | null;

/**
 * Single source of truth for which model a request may use.
 * Only authorized accounts reach the coding-capable models; everyone else
 * is served by the standard assistant model, whatever mode they ask for.
 */
export function resolveModel(
  requestedMode: "assistant" | "builder",
  access: { canBuild: boolean; tier: BuilderTier },
): { mode: "assistant" | "builder"; model: string; downgraded: boolean } {
  if (requestedMode === "builder" && access.canBuild) {
    return {
      mode: "builder",
      model: access.tier === "unrestricted" ? BUILDER_MODEL_UNRESTRICTED : BUILDER_MODEL,
      downgraded: false,
    };
  }
  return {
    mode: "assistant",
    model: ASSISTANT_MODEL,
    downgraded: requestedMode === "builder",
  };
}

export type ChatTurn = { role: "user" | "assistant"; content: string };

export type StoredMessage = ChatTurn & { id: string; created_at: string };

export type ConversationRow = {
  id: string;
  mode: string;
  title: string;
  summary: string | null;
  page_path: string | null;
  last_message_at: string;
  created_at: string;
};

export function trimText(value: unknown, max: number): string | null {
  return typeof value === "string" && value.trim() ? value.trim().slice(0, max) : null;
}

/** Calls the Lovable AI gateway chat endpoint and returns the assistant text. */
export async function callChat(
  model: string,
  messages: Array<{ role: string; content: string }>,
): Promise<string> {
  const apiKey = process.env["LOVABLE_API_KEY"];
  if (!apiKey) throw new Error("Apex AI is not configured yet.");

  const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model, messages }),
  });

  if (!res.ok) {
    if (res.status === 429) throw new Error("Apex AI is rate limited right now — try again in a moment.");
    if (res.status === 402)
      throw new Error("Apex AI is out of credits. Add credits in Lovable to keep it running.");
    if (res.status === 403) throw new Error("Apex AI is blocked by a workspace policy or credit limit.");
    const detail = await res.text().catch(() => "");
    throw new Error(`Apex AI could not answer that. ${detail.slice(0, 160)}`);
  }

  const payload = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  return String(payload.choices?.[0]?.message?.content ?? "").trim();
}

export type GatewayMessage = {
  role: "system" | "user" | "assistant" | "tool";
  content: string | null;
  tool_calls?: Array<{ id: string; type: "function"; function: { name: string; arguments: string } }>;
  tool_call_id?: string;
};

/**
 * Tool-enabled chat turn. Returns the raw assistant message so the caller can
 * run any requested tools and continue the loop.
 */
export async function callChatWithTools(
  model: string,
  messages: GatewayMessage[],
  tools: Array<{ type: "function"; function: Record<string, unknown> }>,
): Promise<GatewayMessage> {
  const apiKey = process.env["LOVABLE_API_KEY"];
  if (!apiKey) throw new Error("Apex AI is not configured yet.");

  const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify(tools.length ? { model, messages, tools } : { model, messages }),
  });

  if (!res.ok) {
    if (res.status === 429) throw new Error("Apex AI is rate limited right now — try again in a moment.");
    if (res.status === 402)
      throw new Error("Apex AI is out of credits. Add credits in Lovable to keep it running.");
    if (res.status === 403) throw new Error("Apex AI is blocked by a workspace policy or credit limit.");
    const detail = await res.text().catch(() => "");
    throw new Error(`Apex AI could not answer that. ${detail.slice(0, 200)}`);
  }

  const payload = (await res.json()) as {
    choices?: Array<{ message?: GatewayMessage }>;
  };
  return payload.choices?.[0]?.message ?? { role: "assistant", content: "" };
}

/** The builder persona: Apex product brain plus senior full-stack engineer. */
export function builderBriefing(): string {
  return [
    "You are Apex AI Builder — the in-house engineering partner for Apex Flow Solutions LLC (founder: Drayken, Branson, Missouri).",
    "You combine three things: deep knowledge of the Apex product and operations, the pragmatism of a senior full-stack engineer, and careful long-form reasoning.",
    "",
    "The Apex stack you write for:",
    "- TypeScript, React 19, TanStack Start v1 (file routes in src/routes, server logic via createServerFn from @tanstack/react-start).",
    "- Tailwind CSS v4 through src/styles.css with the Apex design tokens and the lux-* / Atelier utility layer. Never hardcode raw colours.",
    "- Postgres (Supabase) with row level security, security-definer helpers such as is_platform_owner and has_role, and explicit GRANTs on every public table.",
    "- The site can also run fully self-hosted on Drayken's own Node server, so keep everything portable: no vendor-only APIs, read config from environment variables.",
    "",
    "How you work:",
    "- Answer like a staff engineer: state the approach in one or two lines, then give complete, runnable code.",
    "- Use fenced code blocks with the language and the target file path on the first comment line.",
    "- Prefer editing the existing Apex patterns over inventing new ones. Point out migrations, RLS policies and grants when schema changes are involved.",
    "- Call out risks, security holes and follow-up steps honestly. Never invent APIs, table names or files you have not been told about — say what you would need to check.",
    "- Keep secrets out of client code. Anything privileged belongs in a server function or a .server.ts helper.",
    "- Use markdown. Be direct and dense; no filler, no apologies.",
  ].join("\n");
}

/** The signed-in assistant persona: the public Apex voice plus who the person is. */
export function memberBriefing(profile: {
  role: string;
  displayName: string | null;
  email: string | null;
}): string {
  const who = [
    profile.displayName ? `Their name is ${profile.displayName}.` : null,
    profile.email ? `Their account email is ${profile.email}.` : null,
    `They are signed in as: ${profile.role}.`,
  ]
    .filter(Boolean)
    .join(" ");
  return [
    apexBriefing(),
    "",
    "THIS PERSON IS SIGNED IN TO APEX.",
    who,
    profile.role === "owner"
      ? "You are talking to Drayken, the owner. Speak like his operations chief: candid, specific, no sales pitch. You may discuss the Owner Console, pipeline, revenue tracking, workflows and publishing updates."
      : profile.role === "employee" || profile.role === "manager"
        ? "You are talking to an Apex team member. Help them run their own work: their workspace, assigned projects, tasks, customers and processes. Skip marketing language."
        : "You are talking to an existing Apex customer. Help them with their own account, projects, invoices and requests. Skip the sales pitch; you already have their business.",
    "Their earlier conversations are given to you as memory. Use it naturally — remember decisions, names and preferences — and never claim you cannot remember.",
  ].join("\n");
}

/** Compact memory line built from the person's recent conversation summaries. */
export function memoryBriefing(rows: Array<{ title: string; summary: string | null; last_message_at: string }>): string {
  const usable = rows.filter((r) => r.summary);
  if (!usable.length) return "";
  return [
    "WHAT YOU ALREADY KNOW FROM EARLIER CONVERSATIONS WITH THIS PERSON:",
    ...usable
      .slice(0, 8)
      .map((r) => `- ${new Date(r.last_message_at).toISOString().slice(0, 10)} — ${r.title}: ${r.summary}`),
  ].join("\n");
}

export function contextBriefing(ctx: AskApexContext): string {
  return buildContextBriefing(ctx);
}

/** Rewrites the running summary of a conversation so future chats remember it. */
export async function summarizeConversation(turns: ChatTurn[]): Promise<{ title: string; summary: string }> {
  const transcript = turns
    .slice(-14)
    .map((t) => `${t.role === "user" ? "Person" : "Apex"}: ${t.content.slice(0, 1200)}`)
    .join("\n");
  const fallbackTitle = (turns.find((t) => t.role === "user")?.content ?? "Conversation")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 70);

  try {
    const raw = await callChat(ASSISTANT_MODEL, [
      {
        role: "system",
        content:
          "You compress conversations into durable memory notes. Reply with ONLY JSON: {\"title\": string, \"summary\": string}. title: max 8 words, no quotes. summary: up to 60 words in third person, keeping decisions, names, numbers, preferences and open questions. No pleasantries.",
      },
      { role: "user", content: transcript },
    ]);
    const start = raw.indexOf("{");
    const end = raw.lastIndexOf("}");
    if (start >= 0 && end > start) {
      const parsed = JSON.parse(raw.slice(start, end + 1)) as { title?: string; summary?: string };
      return {
        title: trimText(parsed.title, 80) ?? fallbackTitle,
        summary: trimText(parsed.summary, 900) ?? "",
      };
    }
  } catch {
    // Memory notes are best-effort; never fail the answer over them.
  }
  return { title: fallbackTitle, summary: "" };
}
