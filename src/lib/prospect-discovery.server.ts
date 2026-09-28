import { collectSourcedProspects } from "@/lib/prospect-source.server";
import { inferenceFetch } from "@/lib/inference.server";
// Prospect research core: builds a shortlist of real organizations that match a
// described profile and saves them to the prospect list. Server-only so both the
// owner console and the scheduled autopilot can run the exact same sweep.

export type ProspectSuggestion = {
  name: string;
  website: string | null;
  industry: string | null;
  location: string | null;
  company_size: string | null;
  contact_email: string | null;
  contact_name: string | null;
  fit_score: number | null;
  fit_reason: string | null;
  latitude?: number | null;
  longitude?: number | null;
  phone?: string | null;
  address?: string | null;
  owner_name?: string | null;
  owner_title?: string | null;
  owner_email?: string | null;
  owner_phone?: string | null;
  managers?: Array<{ name?: string; title?: string; email?: string; phone?: string }> | null;
};

export type DiscoveryInput = {
  description: string;
  niche: string;
  location: string;
  count: number;
  originLat: number | null;
  originLng: number | null;
  radiusMiles: number | null;
};

const num = (v: unknown): number | null => {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

/** Coordinates the model isn't sure about come back as 0 — treat those as unknown. */
const coord = (v: unknown): number | null => {
  const n = num(v);
  if (n === null || n === 0) return null;
  return n;
};

/** Turns coordinates into a human place name so the research prompt reads naturally. */
async function placeNameFor(lat: number, lng: number): Promise<string> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=10`,
      { headers: { "User-Agent": "ApexFlowSolutions/1.0 (prospect research)" } },
    );
    if (!res.ok) return "";
    const j = (await res.json()) as any;
    const a = j?.address ?? {};
    return [a.city || a.town || a.village || a.county, a.state, a.country].filter(Boolean).join(", ");
  } catch {
    return "";
  }
}

const text = (v: unknown, max: number): string | null => {
  if (typeof v !== "string") return null;
  const t = v.trim();
  return t ? t.slice(0, max) : null;
};

const email = (v: unknown): string | null => {
  const t = text(v, 200);
  return t && /.+@.+\..+/.test(t) ? t.toLowerCase() : null;
};

const phoneOf = (v: unknown): string | null => {
  const t = text(v, 40);
  return t && /\d{7}/.test(t.replace(/\D/g, "")) ? t : null;
};

/** Straight-line distance in miles between two coordinates. */
function milesBetween(aLat: number, aLng: number, bLat: number, bLng: number) {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const R = 3958.8;
  const dLat = toRad(bLat - aLat);
  const dLng = toRad(bLng - aLng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

const normalizeKey = (name: string, website: string | null) => {
  const host = (website ?? "")
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .split("/")[0];
  return host || name.trim().toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
};

const cleanManagers = (v: unknown) =>
  (Array.isArray(v) ? v : [])
    .map((m) => {
      const o = (m ?? {}) as Record<string, unknown>;
      const entry = {
        name: text(o["name"], 120),
        title: text(o["title"] ?? o["role"], 120),
        email: email(o["email"]),
        phone: phoneOf(o["phone"]),
      };
      return entry.name ? entry : null;
    })
    .filter(Boolean)
    .slice(0, 12);

export function validateDiscoveryInput(input: unknown): DiscoveryInput {
  const i = (input ?? {}) as Record<string, unknown>;
  const description = typeof i["description"] === "string" ? i["description"].trim() : "";
  if (description.length < 10) {
    throw new Error("Describe the kind of organization you want to find (at least a sentence).");
  }
  return {
    description: description.slice(0, 2000),
    niche: typeof i["niche"] === "string" ? i["niche"].trim().slice(0, 120) : "",
    location: typeof i["location"] === "string" ? i["location"].trim().slice(0, 120) : "",
    count: Math.min(Math.max(Number(i["count"]) || 10, 1), 60),
    originLat: (() => {
      const n = num(i["originLat"]);
      return n !== null && n >= -90 && n <= 90 ? n : null;
    })(),
    originLng: (() => {
      const n = num(i["originLng"]);
      return n !== null && n >= -180 && n <= 180 ? n : null;
    })(),
    radiusMiles: (() => {
      const n = num(i["radiusMiles"]);
      return n !== null ? Math.min(Math.max(n, 1), 3000) : null;
    })(),
  };
}

export type DiscoveryResult = {
  saved: number;
  removedDuplicates: number;
  suggestions: ProspectSuggestion[];
  savedIds: string[];
};

/**
 * Researches organizations matching the profile and saves the new ones. Results
 * are research leads to verify — never treated as confirmed contact data.
 */
export async function discoverProspects(data: DiscoveryInput): Promise<DiscoveryResult> {

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

  // The list itself has no cap — but we never add the same organization twice.
  const { data: existing } = await (supabaseAdmin.from("prospect_companies") as any).select("name, website");
  const existingRows = (existing ?? []) as Array<{ name: string; website: string | null }>;
  const seen = new Set(existingRows.map((e) => normalizeKey(e.name, e.website)));

  let suggestions: ProspectSuggestion[] = [];
  const sourced = Boolean(process.env.APEX_PROSPECT_SOURCE_URL);
  if (sourced) {
    suggestions = await collectSourcedProspects(data);
  } else {
  const place =
    data.originLat !== null && data.originLng !== null
      ? await placeNameFor(data.originLat, data.originLng)
      : "";
  const area =
    place ||
    data.location ||
    (data.originLat !== null && data.originLng !== null
      ? `latitude ${data.originLat.toFixed(3)}, longitude ${data.originLng.toFixed(3)}`
      : "");

  const alreadyListed = existingRows.map((e) => e.name).filter(Boolean).slice(-120);

  const prompt = [
    area
      ? `List up to ${data.count} real organizations located in or near ${area} (within about ${Math.round(data.radiusMiles ?? 50)} miles).`
      : `List up to ${data.count} real organizations that match this profile.`,
    data.niche ? `Niche to prioritize: ${data.niche}` : "",
    `Kind of organization we serve: ${data.description}`,
    "Include a mix of trades and home services, professional services firms, clinics and healthcare practices, churches, nonprofits, schools, manufacturers, contractors and local employers.",
    "Use only public knowledge you already have — you are not browsing the web. Where a detail is uncertain, return null for that field instead of guessing.",
    alreadyListed.length
      ? `Do NOT repeat any of these organizations, which are already on the list: ${alreadyListed.join("; ")}`
      : "",
    "Always return at least 10 organizations you are confident exist.",
    "",
    "Return JSON only, shaped as:",
    '{"companies":[{"name":"","website":"","industry":"","location":"","address":"","company_size":"","phone":"","contact_email":"","contact_name":"","owner_name":"","owner_title":"","owner_email":"","owner_phone":"","managers":[{"name":"","title":"","email":"","phone":""}],"fit_score":0,"fit_reason":"","latitude":0,"longitude":0}]}',
    "latitude/longitude are decimal degrees for the organization's main address (city-level is fine); use null if unknown.",
    "address is the full street address including city, state and ZIP when you know it.",
    "phone is the organization's main published business line — include it whenever you know the listed number, formatted (555) 555-5555. Prefer organizations whose main line and website you actually know.",
    "contact_email is the organization's published general inbox (for example info@ or office@ on their own domain) when you know it is published; otherwise null.",
    "owner_name / owner_title / owner_email / owner_phone describe the owner, founder, or top executive if publicly listed.",
    "managers lists publicly known managers or department leads with their title.",
    "fit_score is 0-100 for how well they match the kind of organization we serve.",
    "fit_reason is one short sentence on why they'd benefit — mention the manual work an AI operations platform would take over.",
  ]
    .filter(Boolean)
    .join("\n");

  const res = await inferenceFetch({
      model: "google/gemini-2.5-flash",
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "You are a B2B research assistant with broad knowledge of organizations in US cities and towns. You always answer with valid JSON only — no commentary, no markdown fences, no refusals. Unknown details are returned as null.",
        },
        { role: "user", content: prompt },
      ],
    });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(
      res.status === 429
        ? "AI research is rate limited — try again in a minute"
        : `Research failed: ${detail.slice(0, 200)}`,
    );
  }
  const payload = (await res.json()) as any;
  const cleaned = String(payload?.choices?.[0]?.message?.content ?? "").replace(/```json|```/g, "").trim();

  try {
    const parsed = JSON.parse(cleaned);
    suggestions = Array.isArray(parsed?.companies) ? parsed.companies : [];
  } catch {
    throw new Error(
      `The research result came back unreadable — try again or reword the description. (${cleaned.slice(0, 120)})`,
    );
  }

  }

  const rows = suggestions
    .filter((s) => s && typeof s.name === "string" && s.name.trim())
    .filter((s) => {
      const key = normalizeKey(String(s.name), s.website ? String(s.website) : null);
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .map((s) => {
      const lat = coord(s.latitude);
      const lng = coord(s.longitude);
      return {
        name: String(s.name).slice(0, 200),
        website: s.website ? String(s.website).slice(0, 300) : null,
        industry: s.industry ? String(s.industry).slice(0, 120) : null,
        niche: data.niche || null,
        location: s.location ? String(s.location).slice(0, 160) : null,
        company_size: s.company_size ? String(s.company_size).slice(0, 80) : null,
        contact_name: s.contact_name ? String(s.contact_name).slice(0, 120) : null,
        contact_email:
          s.contact_email && /.+@.+\..+/.test(String(s.contact_email))
            ? String(s.contact_email).toLowerCase()
            : null,
        fit_score:
          typeof s.fit_score === "number" ? Math.max(0, Math.min(100, Math.round(s.fit_score))) : null,
        fit_reason: s.fit_reason ? String(s.fit_reason).slice(0, 500) : null,
        phone: phoneOf(s.phone),
        address: text(s.address, 300),
        owner_name: text(s.owner_name, 120),
        owner_title: text(s.owner_title, 120),
        owner_email: email(s.owner_email),
        owner_phone: phoneOf(s.owner_phone),
        managers: cleanManagers(s.managers),
        latitude: lat,
        longitude: lng,
        distance_miles:
          data.originLat !== null && data.originLng !== null && lat !== null && lng !== null
            ? Math.round(milesBetween(data.originLat, data.originLng, lat, lng) * 10) / 10
            : null,
        search_origin_miles: data.radiusMiles,
        call_status: "not_called",
        source: sourced ? "source_collection" : "ai_research",
        notes: sourced ? `Source: ${(s as any).source_url} · Retrieved: ${(s as any).retrieved_at}. Collection is not proof of buying intent.` : null,
        status: "new",
      };
    });

  // Every organization we scan is saved, even when its coordinates are unknown
  // or fall outside the radius — the distance is recorded so the list can filter.
  let savedIds: string[] = [];
  if (rows.length) {
    const { data: inserted, error } = await (supabaseAdmin.from("prospect_companies") as any)
      .insert(rows)
      .select("id");
    if (error) throw new Error(error.message);
    savedIds = ((inserted ?? []) as Array<{ id: string }>).map((r) => r.id);
  }

  const { purgeDuplicateProspects } = await import("./prospect-dedupe.server");
  const removedDuplicates = await purgeDuplicateProspects(supabaseAdmin);

  return { saved: rows.length, removedDuplicates, suggestions, savedIds };
}
