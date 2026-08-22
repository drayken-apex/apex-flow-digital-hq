// Detects which of Apex's services a prospect appears to be shopping for, and
// records each one as a demand signal on that company.
import { DEMAND_SERVICES, type DemandServiceKey } from "@/lib/demand-signals";

type OwnerContext = { supabase: any; userId: string };

export type DemandScanInput = { prospectIds: string[]; limit: number };

export type DemandScanResult = {
  scanned: number;
  added: number;
  companies: Array<{ id: string; name: string; services: string[] }>;
};

const SERVICE_KEYS = new Set(DEMAND_SERVICES.map((s) => s.value as string));

export function validateDemandScanInput(input: unknown): DemandScanInput {
  const i = (input ?? {}) as { prospectIds?: unknown; limit?: unknown };
  const ids = Array.isArray(i.prospectIds)
    ? i.prospectIds.filter((v): v is string => typeof v === "string").slice(0, 40)
    : [];
  const limit = Math.min(Math.max(Number(i.limit) || ids.length || 12, 1), 40);
  return { prospectIds: ids, limit };
}

async function assertOwner(context: OwnerContext) {
  const { data } = await context.supabase.rpc("is_platform_owner", { _user_id: context.userId });
  if (!data) throw new Error("Forbidden");
}

const text = (v: unknown, max: number): string | null => {
  if (typeof v !== "string") return null;
  const t = v.trim();
  return t ? t.slice(0, max) : null;
};

export async function scanProspectDemandHandler({
  data,
  context,
}: {
  data: DemandScanInput;
  context: OwnerContext;
}): Promise<DemandScanResult> {
  await assertOwner(context);
  return scanProspectDemand(data);
}

/** Demand-signal detection core — shared by the owner console and the autopilot. */
export async function scanProspectDemand(data: DemandScanInput): Promise<DemandScanResult> {
  const apiKey = process.env["LOVABLE_API_KEY"];
  if (!apiKey) throw new Error("AI research is not configured on this project yet");

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");


  let query = (supabaseAdmin.from("prospect_companies") as any)
    .select("id, name, website, industry, niche, location, company_size, fit_reason, call_notes")
    .limit(data.limit);
  if (data.prospectIds.length) query = query.in("id", data.prospectIds);
  else query = query.order("created_at", { ascending: false });

  const { data: prospects, error } = await query;
  if (error) throw new Error(error.message);
  const rows = (prospects ?? []) as Array<Record<string, any>>;
  if (!rows.length) return { scanned: 0, added: 0, companies: [] };

  const catalog = DEMAND_SERVICES.map((s) => `- ${s.value}: ${s.label} (${s.hint})`).join("\n");

  const prompt = [
    "For each organization below, judge which kinds of help they are most likely shopping for right now — the sort of request they would post publicly, ask a peer group for referrals about, or put out for quotes.",
    "Only use these service keys:",
    catalog,
    "",
    "Organizations:",
    ...rows.map(
      (r, idx) =>
        `${idx + 1}. id=${r["id"]} | ${r["name"]} | industry: ${r["industry"] ?? "unknown"} | niche: ${r["niche"] ?? "unknown"} | location: ${r["location"] ?? "unknown"} | size: ${r["company_size"] ?? "unknown"} | website: ${r["website"] ?? "none listed"} | notes: ${String(r["fit_reason"] ?? "").slice(0, 240)}`,
    ),
    "",
    "Return JSON only:",
    '{"results":[{"id":"","signals":[{"service":"crm","summary":"","evidence":"","confidence":0}]}]}',
    "summary is one short sentence describing the request in the company's own terms.",
    "evidence is why you believe they are looking (public pattern, missing capability, typical for their size) — never invent a quote or a URL.",
    "confidence is 0-100. Return at most 4 signals per organization and skip anything you are not reasonably confident about.",
  ].join("\n");

  const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "google/gemini-2.5-flash",
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "You are a B2B demand-signal analyst. You answer with valid JSON only — no commentary, no markdown fences. Unknown details are omitted rather than invented.",
        },
        { role: "user", content: prompt },
      ],
    }),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    if (res.status === 429) throw new Error("AI research is rate limited — try again in a minute");
    if (res.status === 402) throw new Error("AI credits are exhausted — add credits in Lovable to keep scanning");
    throw new Error(`Request scan failed: ${detail.slice(0, 200)}`);
  }

  const payload = (await res.json()) as any;
  const raw = String(payload?.choices?.[0]?.message?.content ?? "").replace(/```json|```/g, "").trim();
  let results: Array<{ id?: string; signals?: unknown }> = [];
  try {
    const parsed = JSON.parse(raw);
    results = Array.isArray(parsed?.results) ? parsed.results : [];
  } catch {
    throw new Error("The scan result came back unreadable — try again.");
  }

  const valid = new Map(rows.map((r) => [String(r["id"]), String(r["name"])]));

  // Existing signals stop the same request from being logged twice.
  const { data: existing } = await (supabaseAdmin.from("prospect_demand_signals") as any)
    .select("prospect_id, service")
    .in("prospect_id", [...valid.keys()]);
  const seen = new Set(
    ((existing ?? []) as Array<{ prospect_id: string; service: string }>).map((e) => `${e.prospect_id}:${e.service}`),
  );

  const inserts: Array<Record<string, unknown>> = [];
  const companies: DemandScanResult["companies"] = [];

  for (const entry of results) {
    const id = typeof entry?.id === "string" ? entry.id : "";
    if (!valid.has(id)) continue;
    const services: string[] = [];
    for (const s of Array.isArray(entry.signals) ? entry.signals : []) {
      const o = (s ?? {}) as Record<string, unknown>;
      const service = String(o["service"] ?? "").trim() as DemandServiceKey;
      if (!SERVICE_KEYS.has(service)) continue;
      const key = `${id}:${service}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const confidence = Number(o["confidence"]);
      inserts.push({
        prospect_id: id,
        service,
        summary: text(o["summary"], 400),
        evidence: text(o["evidence"], 600),
        confidence: Number.isFinite(confidence) ? Math.max(0, Math.min(100, Math.round(confidence))) : null,
        source: "ai_scan",
        status: "open",
      });
      services.push(service);
    }
    if (services.length) companies.push({ id, name: valid.get(id)!, services });
  }

  if (inserts.length) {
    const { error: insertError } = await (supabaseAdmin.from("prospect_demand_signals") as any).insert(inserts);
    if (insertError) throw new Error(insertError.message);
  }

  return { scanned: rows.length, added: inserts.length, companies };
}
