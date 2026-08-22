// Validation for the autopilot configuration form.

const clamp = (value: unknown, min: number, max: number, fallback: number) => {
  const n = Number(value);
  return Number.isFinite(n) ? Math.min(Math.max(Math.round(n), min), max) : fallback;
};

const optionalText = (value: unknown, max: number): string | null => {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, max) : null;
};

const optionalNumber = (value: unknown, min: number, max: number): number | null => {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) && n >= min && n <= max ? n : null;
};

export function validateAutopilotSettings(input: unknown) {
  const i = (input ?? {}) as Record<string, unknown>;
  const subject = typeof i["outreach_subject"] === "string" ? i["outreach_subject"].trim() : "";
  const body = typeof i["outreach_body"] === "string" ? i["outreach_body"].trim() : "";
  if (subject.length < 3) throw new Error("Add an outreach subject line");
  if (body.length < 20) throw new Error("Write the outreach message body");

  return {
    enabled: Boolean(i["enabled"]),
    profile: optionalText(i["profile"], 2000),
    niche: optionalText(i["niche"], 120),
    location: optionalText(i["location"], 120),
    origin_lat: optionalNumber(i["origin_lat"], -90, 90),
    origin_lng: optionalNumber(i["origin_lng"], -180, 180),
    radius_miles: clamp(i["radius_miles"], 1, 3000, 50),
    discover_count: clamp(i["discover_count"], 0, 60, 12),
    enrich_limit: clamp(i["enrich_limit"], 0, 100, 25),
    scan_limit: clamp(i["scan_limit"], 0, 40, 12),
    min_fit_score: clamp(i["min_fit_score"], 0, 100, 50),
    min_confidence: clamp(i["min_confidence"], 0, 100, 60),
    outreach_enabled: Boolean(i["outreach_enabled"]),
    outreach_subject: subject.slice(0, 200),
    outreach_body: body.slice(0, 8000),
    personalize_with_ai: Boolean(i["personalize_with_ai"]),
    max_outreach_per_run: clamp(i["max_outreach_per_run"], 0, 50, 8),
    daily_outreach_cap: clamp(i["daily_outreach_cap"], 0, 300, 40),
    send_delay_hours: clamp(i["send_delay_hours"], 0, 168, 0),
  };
}
