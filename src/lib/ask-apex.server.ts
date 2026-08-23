// Answers visitor questions about Apex Flow Solutions and logs each exchange so
// the owner can review, reply, and tune the wording later.
import { capabilityAreas, getCapabilityBySlug } from "@/lib/capabilities-catalog";

export type AskApexVisitor = {
  name?: string;
  organization?: string;
  orgType?: string;
  teamSize?: string;
  goal?: string;
};

export type AskApexContext = {
  pagePath: string | null;
  pageTitle: string | null;
  pageHeading: string | null;
  serviceSlug: string | null;
  visitor: AskApexVisitor;
};

export type AskApexInput = AskApexContext & {
  question: string;
  history: Array<{ role: "user" | "assistant"; content: string }>;
  sessionId: string | null;
};

export type AskApexPrimerInput = AskApexContext & { sessionId: string | null };

function str(value: unknown, max = 200): string | null {
  return typeof value === "string" && value.trim() ? value.trim().slice(0, max) : null;
}

function parseContext(i: Record<string, unknown>): AskApexContext {
  const v = (i["visitor"] ?? {}) as Record<string, unknown>;
  const visitor: AskApexVisitor = {};
  for (const key of ["name", "organization", "orgType", "teamSize", "goal"] as const) {
    const value = str(v[key], key === "goal" ? 600 : 160);
    if (value) visitor[key] = value;
  }
  return {
    pagePath: str(i["pagePath"]),
    pageTitle: str(i["pageTitle"], 240),
    pageHeading: str(i["pageHeading"], 240),
    serviceSlug: str(i["serviceSlug"], 120),
    visitor,
  };
}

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
    ...parseContext(i),
    question: question.slice(0, 1200),
    history,
    sessionId: str(i["sessionId"], 80),
  };
}

export function validateAskApexPrimerInput(input: unknown): AskApexPrimerInput {
  const i = (input ?? {}) as Record<string, unknown>;
  return { ...parseContext(i), sessionId: str(i["sessionId"], 80) };
}

export function apexBriefing() {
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

/** The page the visitor is reading, the offering in focus, and who they are. */
export function buildContextBriefing(ctx: AskApexContext): string {
  const lines: string[] = [];
  if (ctx.pagePath) lines.push(`They are reading the page ${ctx.pagePath}${ctx.pageTitle ? ` ("${ctx.pageTitle}")` : ""}.`);
  if (ctx.pageHeading) lines.push(`The section headline in front of them: "${ctx.pageHeading}".`);

  if (ctx.serviceSlug) {
    const match = getCapabilityBySlug(ctx.serviceSlug);
    if (match) {
      const related = match.area.items
        .filter((i) => i.slug !== match.item.slug)
        .slice(0, 4)
        .map((i) => i.title)
        .join(", ");
      lines.push(
        `Offering in focus: ${match.item.title} — part of ${match.area.name}. ${match.item.body}`.trim(),
      );
      if (related) lines.push(`Neighbouring modules you can bridge to: ${related}.`);
    } else {
      lines.push(`Offering in focus: ${ctx.serviceSlug}.`);
    }
  }

  const v = ctx.visitor;
  const who = [
    v.name && `name ${v.name}`,
    v.organization && `organization ${v.organization}`,
    v.orgType && `type of operation: ${v.orgType}`,
    v.teamSize && `team size ${v.teamSize}`,
  ]
    .filter(Boolean)
    .join(", ");
  if (who) lines.push(`What the visitor already told us: ${who}.`);
  if (v.goal) lines.push(`The problem they said they want solved: "${v.goal}".`);

  if (!lines.length) return "";
  return [
    "CONTEXT FOR THIS CONVERSATION (use it — do not ask for details already listed):",
    ...lines.map((l) => `- ${l}`),
    v.organization || v.orgType
      ? "- Address them as that kind of operation by name and use their own words for the problem."
      : "- If you still don't know their type of operation, ask one short qualifying question at the end.",
  ].join("\n");
}

async function callGateway(messages: Array<{ role: string; content: string }>): Promise<string> {
  const apiKey = process.env["LOVABLE_API_KEY"];
  if (!apiKey) throw new Error("The assistant is not configured yet — reach out through the contact page.");

  const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: "google/gemini-2.5-flash", messages }),
  });

  if (!res.ok) {
    if (res.status === 429) throw new Error("A lot of people are asking at once — try again in a moment.");
    if (res.status === 402)
      throw new Error("The assistant is briefly unavailable. Book a consultation and Drayken will answer directly.");
    const detail = await res.text().catch(() => "");
    throw new Error(`The assistant could not answer that right now. ${detail.slice(0, 120)}`);
  }

  const payload = (await res.json()) as any;
  return String(payload?.choices?.[0]?.message?.content ?? "").trim();
}

type LoopMessage = {
  role: string;
  content: string | null;
  tool_calls?: Array<{ id: string; type: "function"; function: { name: string; arguments: string } }>;
  tool_call_id?: string;
};

/**
 * The public assistant gets exactly one tool: read-only live web research.
 * Everything else stays behind authentication.
 */
async function answerWithResearch(messages: LoopMessage[]): Promise<string> {
  const { webResearch, WEB_RESEARCH_DESCRIPTION, WEB_RESEARCH_PARAMETERS } = await import(
    "@/lib/web-research.server"
  );
  const { callChatWithTools } = await import("@/lib/apex-ai.server");
  const tools = [
    {
      type: "function" as const,
      function: {
        name: "web_research",
        description: WEB_RESEARCH_DESCRIPTION,
        parameters: WEB_RESEARCH_PARAMETERS as unknown as Record<string, unknown>,
      },
    },
  ];

  const thread = [...messages];
  for (let step = 0; step < 3; step += 1) {
    const reply = (await callChatWithTools("google/gemini-2.5-flash", thread as any, tools)) as LoopMessage;
    const calls = reply.tool_calls ?? [];
    if (!calls.length) return String(reply.content ?? "").trim();
    thread.push(reply);
    for (const call of calls) {
      let args: Record<string, unknown> = {};
      try {
        args = JSON.parse(call.function.arguments || "{}");
      } catch {
        args = {};
      }
      const result = await webResearch(args as { query: string; focus?: string; max_results?: number });
      thread.push({
        role: "tool",
        tool_call_id: call.id,
        content: JSON.stringify(result).slice(0, 12000),
      });
    }
  }
  const final = (await callChatWithTools("google/gemini-2.5-flash", thread as any, [])) as LoopMessage;
  return String(final.content ?? "").trim();
}

export async function askApexHandler({
  data,
}: {
  data: AskApexInput;
}): Promise<{ answer: string; followUps: string[] }> {
  const contextBlock = buildContextBriefing(data);
  const { doctrineBriefing } = await import("@/lib/apex-ai-doctrine.server");
  const answer = await answerWithResearch([
    { role: "system", content: apexBriefing() },
    { role: "system", content: doctrineBriefing({ role: "visitor", canAct: false, hasTools: true }) },
    {
      role: "system",
      content:
        "Today's date is " +
        new Date().toISOString().slice(0, 10) +
        ". You have one tool: web_research (live, read-only, returns real source URLs). Call it for any current or outside-Apex fact; never claim to have researched something you did not call it for.",
    },
    ...(contextBlock ? [{ role: "system", content: contextBlock }] : []),
    ...data.history,
    { role: "user", content: data.question },
  ]);

  if (!answer) throw new Error("The assistant came back empty — try rephrasing the question.");

  // Fresh directions the visitor can take next, generated from this exchange.
  const { suggestFollowUps } = await import("@/lib/apex-ai-followups.server");
  const followUps = await suggestFollowUps({
    complete: callGateway,
    turns: [
      ...data.history.map((h) => ({ role: h.role, content: h.content })),
      { role: "user" as const, content: data.question },
      { role: "assistant" as const, content: answer },
    ],
    audience: "a business owner evaluating Apex Flow Solutions for their own operation",
  });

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

  return { answer, followUps };
}

export type AskApexPrimer = {
  intro: string;
  questions: string[];
  nextSteps: Array<{ label: string; detail: string; href?: string }>;
};

const FALLBACK_PRIMER: AskApexPrimer = {
  intro: "Ask anything about how Apex would run your operation — phones, website, CRM, scheduling, invoicing.",
  questions: [
    "What would Apex actually take off my plate?",
    "How does the AI receptionist handle my calls?",
    "Can Apex replace my scheduling and CRM?",
    "What does getting started look like?",
  ],
  nextSteps: [
    { label: "Book a consultation", detail: "Twenty minutes with Drayken to scope your build.", href: "/consultation" },
    { label: "See pricing", detail: "How scoping and pricing works.", href: "/pricing" },
  ],
};

function extractJson(text: string): unknown {
  const fenced = text.replace(/```json|```/g, "");
  const start = fenced.indexOf("{");
  const end = fenced.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    return JSON.parse(fenced.slice(start, end + 1));
  } catch {
    return null;
  }
}

/**
 * Generates the opening line, personalised starter questions, and next steps
 * for whatever page/offering/prospect details the assistant was opened with.
 */
export async function askApexPrimerHandler({
  data,
}: {
  data: AskApexPrimerInput;
}): Promise<{ primer: AskApexPrimer }> {
  const contextBlock = buildContextBriefing(data);
  if (!contextBlock) return { primer: FALLBACK_PRIMER };

  try {
    const raw = await callGateway([
      { role: "system", content: apexBriefing() },
      { role: "system", content: contextBlock },
      {
        role: "user",
        content: [
          "Prepare the assistant's opening panel for this exact visitor.",
          'Return ONLY JSON: {"intro": string, "questions": string[], "nextSteps": [{"label": string, "detail": string, "href": string}]}',
          "intro: one sentence, max 22 words, referencing what they are reading or the problem they described.",
          "questions: 4 questions the VISITOR would ask Apex, written in their voice and about their own operation (e.g. \"Can Apex answer my after-hours calls?\"). Never questions Apex would ask them. Max 14 words each.",
          "nextSteps: 2 or 3 concrete moves for them, href chosen from real site paths like /consultation, /pricing, /contact, /capabilities, /how-it-works, /demo.",
          "No prices, no guarantees, no invented client names.",
        ].join("\n"),
      },
    ]);
    const parsed = extractJson(raw) as Partial<AskApexPrimer> | null;
    const questions = (Array.isArray(parsed?.questions) ? parsed!.questions : [])
      .filter((q): q is string => typeof q === "string" && q.trim().length > 4)
      .slice(0, 4)
      .map((q) => q.trim().slice(0, 140));
    const nextSteps = (Array.isArray(parsed?.nextSteps) ? parsed!.nextSteps : [])
      .map((s) => {
        const o = (s ?? {}) as Record<string, unknown>;
        const label = str(o["label"], 60);
        if (!label) return null;
        const href = str(o["href"], 120);
        return {
          label,
          detail: str(o["detail"], 160) ?? "",
          ...(href && href.startsWith("/") ? { href } : {}),
        };
      })
      .filter(Boolean)
      .slice(0, 3) as AskApexPrimer["nextSteps"];

    return {
      primer: {
        intro: str(parsed?.intro, 220) ?? FALLBACK_PRIMER.intro,
        questions: questions.length ? questions : FALLBACK_PRIMER.questions,
        nextSteps: nextSteps.length ? nextSteps : FALLBACK_PRIMER.nextSteps,
      },
    };
  } catch {
    return { primer: FALLBACK_PRIMER };
  }
}
