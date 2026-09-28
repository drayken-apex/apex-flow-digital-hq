import type { DiscoveryInput, ProspectSuggestion } from "./prospect-discovery.server";

export type SourcedProspect = ProspectSuggestion & { source_url: string; retrieved_at: string };

/** A directory/crawler can collect prospects while inference is unavailable. */
export async function collectSourcedProspects(input: DiscoveryInput): Promise<SourcedProspect[]> {
  const endpoint = process.env.APEX_PROSPECT_SOURCE_URL;
  if (!endpoint) throw new Error("Configure APEX_PROSPECT_SOURCE_URL for prospect collection without AI");
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(process.env.APEX_PROSPECT_SOURCE_KEY ? { Authorization: `Bearer ${process.env.APEX_PROSPECT_SOURCE_KEY}` } : {}),
    },
    body: JSON.stringify(input), signal: AbortSignal.timeout(60_000),
  });
  if (!response.ok) throw new Error(`Prospect source returned HTTP ${response.status}`);
  const body = await response.text();
  if (body.length > 2_000_000) throw new Error("Prospect source response is too large");
  return normalizeSourcedProspects(JSON.parse(body), input.count);
}

export function normalizeSourcedProspects(payload: unknown, count: number): SourcedProspect[] {
  const companies = (payload as { companies?: unknown })?.companies;
  if (!Array.isArray(companies)) throw new Error("Prospect source must return a companies array");
  const seen = new Set<string>();
  return companies.flatMap((row): SourcedProspect[] => {
    if (!row || typeof row !== "object" || typeof row.name !== "string" || !row.name.trim()) return [];
    let evidence: URL;
    try { evidence = new URL(row.source_url); } catch { return []; }
    if (!["https:", "http:"].includes(evidence.protocol)) return [];
    const key = `${row.name.trim().toLowerCase()}|${evidence.href}`;
    if (seen.has(key)) return [];
    seen.add(key);
    const text = (key: string, max = 300) => typeof row[key] === "string" ? row[key].trim().slice(0, max) || null : null;
    let website = text("website");
    try { if (website && !["https:", "http:"].includes(new URL(website).protocol)) website = null; } catch { website = null; }
    return [{
      name: row.name.trim().slice(0, 200), website, industry: text("industry"), location: text("location"),
      company_size: text("company_size"), contact_email: text("contact_email"), contact_name: text("contact_name"),
      phone: text("phone"), address: text("address"), fit_score: null,
      fit_reason: "Collected from a cited source. Fit and buying intent have not been verified.",
      source_url: evidence.href, retrieved_at: new Date().toISOString(),
    }];
  }).slice(0, Math.max(0, Math.min(count, 60)));
}
