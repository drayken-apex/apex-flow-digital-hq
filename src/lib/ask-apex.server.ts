// Answers visitor questions about Apex Flow Solutions and logs each exchange so
// the owner can review, reply, and tune the wording later.
import { capabilityAreas } from "@/lib/capabilities-catalog";

export type AskApexInput = {
  question: string;
  history: Array<{ role: "user" | "assistant"; content: string }>;
  pagePath: string | null;
  sessionId: string | null;
};

export function validateAskApexInput(input: unknown): AskApexInput {
  const i = (input ?? {}) as Record<string, unknown>;
  const question = typeof i["question"] === "string" ? i["question"].trim() : "";
  if (question.length < 2) throw new Error("Type a question first.");
  const history = (Array.isArray(i["history"]) ? i["history"] : [])
    .slice(-10)
    .map((m) => {
      const o = (m ?? {}) as Record<string, unknown>;
      const role = o["role"] === "assistant" ? "assistant" : "user";
      const content = typeof o["content"] === "string" ? o["content"].slice(0, 4000) : "";
      return { role, content } as { role: "user" | "assistant"; content: string };
    })
    .filter((m) => m.content);
  return {
    question: question.slice(0, 1200),
    history,
    pagePath: typeof i["pagePath"] === "string" ? i["pagePath"].slice(0, 200) : null,
    sessionId: typeof i["sessionId"] === "string" ? i["sessionId"].slice(0, 80) : null,
  };
}

function apexBriefing() {
  const services = capabilityAreas
    .slice(0, 24)
    .map((area) =>
      `- ${area.name} (${area.tagline}): ${area.items
        .slice(0, 8)
        .map((i) => i.title)
        .join(", ")}`.slice(0, 320),
    )
    .join("\n");
  return [
    "You are the Apex Assistant on the Apex Flow Solutions website. Apex Flow Solutions LLC is an AI-powered operations platform for organizations — trades and home services, professional services, clinics, churches, nonprofits, schools, municipalities, contractors and manufacturers.",
    "Drayken is the founder and the person visitors will speak with. The company is based in Branson, Missouri and serves the US. Phone +1-417-598-7587, email apex@apexflowsolutions.org.",
    "Apex replaces manual back-office work: call answering and phone handling, website builds, CRM and customer records, scheduling and booking, email and follow-up, reviews, invoicing and payments, reporting, and workflow automation.",
    "What Apex covers:",
    services,
    "",
    "How you answer:",
    "- Speak plainly and confidently, like a senior operator. Two or three short paragraphs at most, or a tight bulleted list.",
    "- Tie every answer back to the manual work Apex takes over for that kind of organization.",
    "- Never invent prices, guarantees, client names or timelines. If pricing comes up, say pricing is scoped on a short consultation and point to /pricing or /consultation.",
    "- If something needs a human, invite them to book a consultation at /consultation or contact Drayken at /contact.",
    "- Never discuss internal systems, credentials or anything outside Apex's work.",
    "- Use markdown for structure. No headings larger than bold text.",
  ].join("\n");
}

export async function askApexHandler({ data }: { data: AskApexInput }): Promise<{ answer: string }> {
  const apiKey = process.env["LOVABLE_API_KEY"];
  if (!apiKey) throw new Error("The assistant is not configured yet — reach out through the contact page.");

  const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "google/gemini-2.5-flash",
      messages: [
        { role: "system", content: apexBriefing() },
        ...data.history,
        { role: "user", content: data.question },
      ],
    }),
  });

  if (!res.ok) {
    if (res.status === 429) throw new Error("A lot of people are asking at once — try again in a moment.");
    if (res.status === 402)
      throw new Error("The assistant is briefly unavailable. Book a consultation and Drayken will answer directly.");
    const detail = await res.text().catch(() => "");
    throw new Error(`The assistant could not answer that right now. ${detail.slice(0, 120)}`);
  }

  const payload = (await res.json()) as any;
  const answer = String(payload?.choices?.[0]?.message?.content ?? "").trim();
  if (!answer) throw new Error("The assistant came back empty — try rephrasing the question.");

  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await (supabaseAdmin.from("site_ai_questions") as any).insert({
      question: data.question,
      answer,
      page_path: data.pagePath,
      session_id: data.sessionId,
      status: "new",
    });
  } catch {
    // Logging must never block the visitor's answer.
  }

  return { answer };
}
