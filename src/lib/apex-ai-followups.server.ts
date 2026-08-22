// Follow-up question generation.
//
// After every answer Apex AI proposes fresh questions the person could ask next,
// so the conversation keeps opening new doors instead of dead-ending. The caller
// supplies its own completion function (studio runtime or public gateway) so the
// same wording rules apply everywhere.

export type FollowUpTurn = { role: "user" | "assistant"; content: string };

const SYSTEM = [
  "You propose the NEXT questions a person could ask an operations/engineering assistant.",
  "Reply with ONLY a JSON array of 4 to 6 short strings — no prose, no numbering, no keys.",
  "Rules: each item is a question the PERSON asks the assistant, written in first person, under 12 words,",
  "specific to what was just discussed, and each one must open a DIFFERENT direction",
  "(go deeper, take an action, check a number, compare an option, spot a risk, decide the next step).",
  "Never repeat a question already asked in the conversation. Never ask the person a question back.",
].join(" ");

function parse(raw: string, exclude: string[]): string[] {
  const start = raw.indexOf("[");
  const end = raw.lastIndexOf("]");
  if (start < 0 || end <= start) return [];
  let list: unknown;
  try {
    list = JSON.parse(raw.slice(start, end + 1));
  } catch {
    return [];
  }
  if (!Array.isArray(list)) return [];
  const seen = new Set(exclude.map((e) => e.toLowerCase().trim()));
  const out: string[] = [];
  for (const item of list) {
    const text = String(item ?? "")
      .replace(/^[-*\d.)\s]+/, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 120);
    const key = text.toLowerCase();
    if (!text || seen.has(key)) continue;
    seen.add(key);
    out.push(text);
    if (out.length >= 6) break;
  }
  return out;
}

/**
 * Suggest the next questions for a conversation. Best-effort: never throws, so a
 * missing suggestion set can never cost the person their answer.
 */
export async function suggestFollowUps(args: {
  complete: (messages: Array<{ role: string; content: string }>) => Promise<string>;
  turns: FollowUpTurn[];
  audience?: string;
}): Promise<string[]> {
  const { complete, turns } = args;
  if (!turns.length) return [];
  const transcript = turns
    .slice(-8)
    .map((t) => `${t.role === "user" ? "Person" : "Assistant"}: ${t.content.slice(0, 1500)}`)
    .join("\n");
  const asked = turns.filter((t) => t.role === "user").map((t) => t.content);

  try {
    const raw = await complete([
      { role: "system", content: SYSTEM },
      ...(args.audience ? [{ role: "system", content: `Audience: ${args.audience}` }] : []),
      { role: "user", content: transcript },
    ]);
    return parse(raw, asked);
  } catch {
    return [];
  }
}
