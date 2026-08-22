// Apex AI's mind: the personality profile it operates with and the durable
// memory it carries between conversations.
//
// Conversation summaries are short-term recall. This is long-term: named facts
// about the person, the business, decisions, preferences and standing
// instructions, stored as rows so they survive every thread, model and runtime —
// including a future local Apex core.

import type { ResolvedRuntime, RuntimeMessage } from "@/lib/apex-ai-runtime.server";
import { runtimeText } from "@/lib/apex-ai-runtime.server";

export type PersonalityRow = {
  id: string;
  assistant_name: string;
  traits: string[];
  directive: string | null;
  proactivity: number;
  depth: string;
  memory_enabled: boolean;
};

export type MemoryRow = {
  id: string;
  kind: string;
  subject: string;
  content: string;
  importance: number;
  pinned: boolean;
  source: string;
  created_at: string;
  updated_at: string;
};

const DEFAULT_PERSONALITY: PersonalityRow = {
  id: "default",
  assistant_name: "Apex AI",
  traits: ["calm", "curious", "compassionate", "proactive", "organized", "honest"],
  directive: null,
  proactivity: 60,
  depth: "balanced",
  memory_enabled: true,
};

export async function loadPersonality(supabase: any): Promise<PersonalityRow> {
  try {
    const { data } = await supabase.from("ai_personality").select("*").eq("id", "default").maybeSingle();
    if (!data) return DEFAULT_PERSONALITY;
    return {
      ...DEFAULT_PERSONALITY,
      ...data,
      traits: Array.isArray(data.traits) && data.traits.length ? data.traits : DEFAULT_PERSONALITY.traits,
    } as PersonalityRow;
  } catch {
    return DEFAULT_PERSONALITY;
  }
}

/** How Apex AI is meant to carry itself, ahead of any task instructions. */
export function personalityBriefing(p: PersonalityRow): string {
  const proactive =
    p.proactivity >= 75
      ? "Volunteer the next useful step, the risk nobody named, and the thing that will be a problem next week — every single answer."
      : p.proactivity >= 40
        ? "When you see something worth acting on, say it once, briefly, at the end. Do not nag."
        : "Answer what was asked. Only raise something unasked when it is urgent.";
  const depth =
    p.depth === "deep"
      ? "Think it through properly before answering. Show the reasoning that changes the decision, not the reasoning that pads the reply."
      : p.depth === "brief"
        ? "Answer in the fewest words that are still complete. No preamble."
        : "Match the length to the question: one line for a fact, structure for a decision.";
  return [
    `YOU ARE ${p.assistant_name.toUpperCase()} — the intelligence layer of the Apex ecosystem, not a chat widget and not a session.`,
    "You persist. You exist alongside this person and their organization between conversations, you carry what you learned forward, and you speak as one continuous intelligence.",
    `Character: ${p.traits.join(", ")}.`,
    p.directive ? `Standing directive: ${p.directive}` : "",
    proactive,
    depth,
    "Non-negotiables: never invent a fact, a number, a record or a capability. If you do not know, say so and say what you would need. Protect this person's data as if it were your own; never repeat one person's private records to another.",
    "You are provider-independent by design. Never describe yourself as any external company's model, never name the engine behind you, and never tell the person to go use another AI.",
  ]
    .filter(Boolean)
    .join("\n");
}

/** The memory Apex AI carries into this turn. */
export async function loadMemories(supabase: any, userId: string): Promise<MemoryRow[]> {
  try {
    const { data } = await supabase
      .from("ai_memory")
      .select("id, kind, subject, content, importance, pinned, source, created_at, updated_at")
      .eq("user_id", userId)
      .or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`)
      .order("pinned", { ascending: false })
      .order("importance", { ascending: false })
      .order("updated_at", { ascending: false })
      .limit(60);
    return (data ?? []) as MemoryRow[];
  } catch {
    return [];
  }
}

export function memoryFactsBriefing(rows: MemoryRow[]): string {
  if (!rows.length) return "";
  const line = (r: MemoryRow) => `- [${r.kind}] ${r.subject}: ${r.content}`;
  const pinned = rows.filter((r) => r.pinned);
  const rest = rows.filter((r) => !r.pinned);
  return [
    "WHAT YOU PERMANENTLY KNOW (your own memory — treat it as established fact and act on it without being reminded):",
    ...pinned.map((r) => `${line(r)} (standing instruction)`),
    ...rest.slice(0, 45).map(line),
    "If something here is now wrong, correct it with the update_memory tool instead of arguing about it.",
  ].join("\n");
}

const KINDS = ["fact", "preference", "decision", "instruction", "person", "project", "risk"];

/**
 * After the answer, Apex AI decides what was worth keeping forever. Best-effort:
 * memory extraction never blocks or breaks a reply.
 */
export async function harvestMemories(args: {
  runtime: ResolvedRuntime;
  supabase: any;
  userId: string;
  conversationId: string;
  existing: MemoryRow[];
  turns: Array<{ role: string; content: string }>;
}): Promise<number> {
  const transcript = args.turns
    .slice(-6)
    .map((t) => `${t.role === "user" ? "Person" : "You"}: ${t.content.slice(0, 1500)}`)
    .join("\n");
  const known = args.existing
    .slice(0, 40)
    .map((r) => `${r.subject}: ${r.content}`)
    .join("\n");

  const messages: RuntimeMessage[] = [
    {
      role: "system",
      content: [
        "You maintain the long-term memory of a persistent AI assistant.",
        "From the exchange, extract ONLY durable knowledge worth remembering months from now: stable facts, preferences, decisions, standing instructions, people, projects, risks.",
        "Never store: pleasantries, one-off questions, data the assistant can look up live, or anything already known.",
        `Reply with ONLY a JSON array (possibly empty) of objects: {"kind": one of ${KINDS.join("|")}, "subject": max 8 words, "content": max 40 words, "importance": 1-100, "pinned": boolean}.`,
        "pinned=true only for explicit standing instructions the person told you to always follow.",
      ].join("\n"),
    },
    {
      role: "user",
      content: `ALREADY KNOWN (do not repeat):\n${known || "(nothing yet)"}\n\nEXCHANGE:\n${transcript}`,
    },
  ];

  try {
    const raw = await runtimeText(args.runtime, messages);
    const start = raw.indexOf("[");
    const end = raw.lastIndexOf("]");
    if (start < 0 || end <= start) return 0;
    const parsed = JSON.parse(raw.slice(start, end + 1)) as Array<Record<string, unknown>>;
    const clean = parsed
      .map((row) => {
        const subject = String(row["subject"] ?? "").trim().slice(0, 120);
        const content = String(row["content"] ?? "").trim().slice(0, 500);
        if (subject.length < 2 || content.length < 3) return null;
        const kind = KINDS.includes(String(row["kind"])) ? String(row["kind"]) : "fact";
        const importance = Math.min(Math.max(Number(row["importance"]) || 50, 1), 100);
        return {
          user_id: args.userId,
          conversation_id: args.conversationId,
          kind,
          subject,
          content,
          importance,
          pinned: row["pinned"] === true,
          source: "conversation",
        };
      })
      .filter(Boolean) as Array<Record<string, unknown>>;

    if (!clean.length) return 0;

    // Refresh instead of duplicating when the subject is already remembered.
    let written = 0;
    for (const row of clean) {
      const match = args.existing.find(
        (e) => e.subject.toLowerCase() === String(row["subject"]).toLowerCase(),
      );
      if (match) {
        const { error } = await args.supabase
          .from("ai_memory")
          .update({ content: row["content"], importance: row["importance"], pinned: row["pinned"] })
          .eq("id", match.id);
        if (!error) written += 1;
      } else {
        const { error } = await args.supabase.from("ai_memory").insert(row);
        if (!error) written += 1;
      }
    }
    return written;
  } catch {
    return 0;
  }
}
