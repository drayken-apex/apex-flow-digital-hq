// Turns open demand signals into an owner-facing brief: a plain summary of what
// the company is asking for, the Apex offering that best fits it, and a ready
// outreach message. Server-only: reads the AI gateway key and uses admin reads.
import { DEMAND_SERVICES, DEMAND_SERVICE_LABEL } from "@/lib/demand-signals";

type OwnerContext = { supabase: any; userId: string };

export type SignalBriefInput = { signalIds: string[]; limit: number };

export type SignalBrief = {
  signal_id: string;
  prospect_id: string;
  company: string;
  service: string;
  service_label: string;
  headline: string;
  summary: string;
  match_capability: string;
  match_reason: string;
  talking_points: string[];
  likelihood: number | null;
  subject: string;
  message: string;
};

export type SignalBriefResult = { briefs: SignalBrief[]; skipped: number };

export function validateSignalBriefInput(input: unknown): SignalBriefInput {
  const i = (input ?? {}) as { signalIds?: unknown; limit?: unknown };
  const ids = Array.isArray(i.signalIds)
    ? i.signalIds.filter((v): v is string => typeof v === "string").slice(0, 12)
    : [];
  const limit = Math.min(Math.max(Number(i.limit) || ids.length || 6, 1), 12);
  return { signalIds: ids, limit };
}

async function assertOwner(context: OwnerContext) {
  const { data } = await context.supabase.rpc("is_platform_owner", { _user_id: context.userId });
  if (!data) throw new Error("Forbidden");
}

const str = (v: unknown, max: number, fallback = ""): string => {
  if (typeof v !== "string") return fallback;
  const t = v.trim();
  return t ? t.slice(0, max) : fallback;
};

export async function briefDemandSignalsHandler({
  data,
  context,
}: {
  data: SignalBriefInput;
  context: OwnerContext;
}): Promise<SignalBriefResult> {
  await assertOwner(context);
  const apiKey = process.env["LOVABLE_API_KEY"];
  if (!apiKey) throw new Error("AI briefing is not configured on this project yet");

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

  let query = (supabaseAdmin.from("prospect_demand_signals") as any)
    .select(
      "id, prospect_id, service, summary, evidence, source_url, confidence, status, detected_at, prospect_companies(name, industry, niche, location, company_size, website, contact_name, contact_email, phone, fit_reason, call_notes, call_status, outcome)",
    )
    .limit(data.limit);

  if (data.signalIds.length) query = query.in("id", data.signalIds);
  else query = query.eq("status", "open").order("detected_at", { ascending: false });

  const { data: rows, error } = await query;
  if (error) throw new Error(error.message);
  const signals = (rows ?? []) as Array<Record<string, any>>;
  if (!signals.length) return { briefs: [], skipped: 0 };

  const { data: caps } = await (supabaseAdmin.from("capabilities") as any)
    .select("name, category, short_description")
    .eq("is_active", true)
    .order("display_order", { ascending: true })
    .limit(60);

  const offerings = ((caps ?? []) as Array<Record<string, any>>).map(
    (c) => `- ${c["name"]} (${String(c["category"] ?? "other").replace(/_/g, " ")})${c["short_description"] ? `: ${String(c["short_description"]).slice(0, 160)}` : ""}`,
  );
  const serviceCatalog = DEMAND_SERVICES.map((s) => `- ${s.value}: ${s.label} — ${s.hint}`).join("\n");

  const prompt = [
    "You are briefing the owner of Apex Flow Solutions before he reaches out about each open request below.",
    "",
    "Apex offerings you may match against (use the exact name):",
    offerings.length ? offerings.join("\n") : "- Website Development\n- CRM Setup\n- Workflow Automation\n- AI Receptionist",
    "",
    "Request categories for context:",
    serviceCatalog,
    "",
    "Open requests:",
    ...signals.map((s, idx) => {
      const p = (s["prospect_companies"] ?? {}) as Record<string, any>;
      return [
        `${idx + 1}. signal_id=${s["id"]}`,
        `company: ${p["name"] ?? "unknown"}`,
        `request category: ${DEMAND_SERVICE_LABEL[String(s["service"])] ?? s["service"]}`,
        `logged summary: ${str(s["summary"], 300, "none")}`,
        `evidence: ${str(s["evidence"], 300, "none")}`,
        `industry: ${p["industry"] ?? "unknown"} | niche: ${p["niche"] ?? "unknown"} | location: ${p["location"] ?? "unknown"} | size: ${p["company_size"] ?? "unknown"}`,
        `contact: ${p["contact_name"] ?? "unknown"} | called before: ${p["call_status"] && p["call_status"] !== "not_called" ? `yes (${p["outcome"] ?? p["call_status"]})` : "no"}`,
        `fit notes: ${str(p["fit_reason"], 240, "none")}`,
        `call notes: ${str(p["call_notes"], 240, "none")}`,
      ].join(" | ");
    }),
    "",
    "Return JSON only:",
    '{"briefs":[{"signal_id":"","headline":"","summary":"","match_capability":"","match_reason":"","talking_points":["",""],"likelihood":0,"subject":"","message":""}]}',
    "headline: under 60 characters, the request in the owner's words.",
    "summary: 2 short sentences — what they need and why it is open right now.",
    "match_capability: the single best Apex offering name from the list above.",
    "match_reason: one sentence on why that offering fits this request.",
    "talking_points: 2-3 short bullets to raise on the call.",
    "likelihood: 0-100 chance they say yes to a first conversation.",
    "subject: a specific email subject line, no exclamation marks, no all caps.",
    "message: a 90-140 word outreach email body signed 'Drayken' from Apex Flow Solutions. Plain, direct, no fluff, no fake urgency, no invented facts, quotes, prices, or URLs. Reference their actual request. End with one clear low-friction ask.",
    "Never invent a claim you cannot support from the details given.",
  ].join("\n");

  const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "google/gemini-3.7-flash",
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "You are a senior B2B sales strategist writing internal briefs. You answer with valid JSON only — no commentary, no markdown fences. You never fabricate facts, prices, quotes, or links.",
        },
        { role: "user", content: prompt },
      ],
    }),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    if (res.status === 429) throw new Error("AI briefing is rate limited — try again in a minute");
    if (res.status === 402) throw new Error("AI credits are exhausted — add credits in Lovable to keep briefing requests");
    if (res.status === 403) throw new Error("AI access is blocked for this workspace — check the workspace AI settings");
    throw new Error(`Briefing failed: ${detail.slice(0, 200)}`);
  }

  const payload = (await res.json()) as any;
  const raw = String(payload?.choices?.[0]?.message?.content ?? "").replace(/```json|```/g, "").trim();
  let parsed: Array<Record<string, any>> = [];
  try {
    const json = JSON.parse(raw);
    parsed = Array.isArray(json?.briefs) ? json.briefs : [];
  } catch {
    throw new Error("The brief came back unreadable — try again.");
  }

  const bySignal = new Map(signals.map((s) => [String(s["id"]), s]));
  const briefs: SignalBrief[] = [];

  for (const b of parsed) {
    const id = str(b["signal_id"], 60);
    const signal = bySignal.get(id);
    if (!signal) continue;
    const prospect = (signal["prospect_companies"] ?? {}) as Record<string, any>;
    const likelihoodRaw = Number(b["likelihood"]);
    briefs.push({
      signal_id: id,
      prospect_id: String(signal["prospect_id"]),
      company: str(prospect["name"], 120, "Unnamed company"),
      service: String(signal["service"]),
      service_label: DEMAND_SERVICE_LABEL[String(signal["service"])] ?? String(signal["service"]),
      headline: str(b["headline"], 120, "Open request"),
      summary: str(b["summary"], 600),
      match_capability: str(b["match_capability"], 120),
      match_reason: str(b["match_reason"], 400),
      talking_points: Array.isArray(b["talking_points"])
        ? b["talking_points"].map((t: unknown) => str(t, 200)).filter(Boolean).slice(0, 4)
        : [],
      likelihood: Number.isFinite(likelihoodRaw) ? Math.min(Math.max(Math.round(likelihoodRaw), 0), 100) : null,
      subject: str(b["subject"], 160),
      message: str(b["message"], 2400),
    });
  }

  return { briefs, skipped: signals.length - briefs.length };
}
