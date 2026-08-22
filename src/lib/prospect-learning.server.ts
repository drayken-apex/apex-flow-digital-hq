// Reads the labeled outcome history and turns it into (a) segment response
// rates the picker can lean on and (b) concrete examples of wording that did
// and did not earn answers, for briefing the email writer.

import { EMPTY_LEARNING, learningGuidance, type OutcomeLearning } from "@/lib/prospect-outcomes";

export type WordingExample = { subject: string; opener: string; outcome: string };

export type LearningReport = OutcomeLearning & {
  wins: WordingExample[];
  misses: WordingExample[];
  /** Short plain-language brief a writer (or the AI) can act on. */
  brief: string;
};

const POSITIVE = ["replied", "interested", "meeting", "won"];
const NEGATIVE = ["ignored", "bounced", "declined", "unsubscribed"];

function opener(body: string | null) {
  const text = String(body ?? "").replace(/\s+/g, " ").trim();
  return text.slice(0, 220);
}

/** Full learning report. Uses the service role, so callers must authorize first. */
export async function buildLearningReport(): Promise<LearningReport> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const admin = supabaseAdmin as any;

  const { data: raw } = await admin.rpc("prospect_outcome_learning_admin");
  let learning: OutcomeLearning = EMPTY_LEARNING;
  if (raw) learning = raw as OutcomeLearning;

  const examples = async (outcomes: string[]) => {
    const { data } = await admin
      .from("prospect_outcomes")
      .select("outcome, created_at, prospect_signal_emails(subject, body)")
      .in("outcome", outcomes)
      .order("created_at", { ascending: false })
      .limit(6);
    return ((data ?? []) as Array<any>)
      .filter((row) => row["prospect_signal_emails"])
      .map((row) => ({
        outcome: String(row["outcome"]),
        subject: String(row["prospect_signal_emails"]["subject"] ?? ""),
        opener: opener(row["prospect_signal_emails"]["body"]),
      }))
      .filter((e) => e.opener.length > 20);
  };

  const [wins, misses] = await Promise.all([examples(POSITIVE), examples(NEGATIVE)]);

  const g = learningGuidance(learning);
  const lines: string[] = [];
  if (g) {
    lines.push(`Across ${learning.totals.labeled} labeled sends, ${g.base}% answered.`);
    if (g.strong.length) lines.push(`Answer more often: ${g.strong.map((s) => `${s.key} (${s.rate}%)`).join(", ")}.`);
    if (g.weak.length) lines.push(`Answer less often: ${g.weak.map((s) => `${s.key} (${s.rate}%)`).join(", ")}.`);
  }
  if (wins.length) lines.push(`Openers that earned replies: ${wins.map((w) => `"${w.opener.slice(0, 120)}"`).join(" | ")}`);
  if (misses.length)
    lines.push(`Openers that were ignored — do not reuse this shape: ${misses.map((w) => `"${w.opener.slice(0, 90)}"`).join(" | ")}`);

  return { ...learning, wins, misses, brief: lines.join("\n") };
}

export async function getLearningReportHandler({ context }: { context: any }) {
  const { data: isOwner } = await context.supabase.rpc("am_i_platform_owner");
  const { data: isManager } = await context.supabase.rpc("am_i_manager");
  if (!isOwner && !isManager) throw new Error("Not authorized");
  return buildLearningReport();
}
