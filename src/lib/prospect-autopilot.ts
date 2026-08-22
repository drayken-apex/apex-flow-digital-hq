// Client-safe types for the prospect autopilot: the loop that finds companies,
// fills in their contact details, detects what they're shopping for, and queues
// the first personal outreach email — with no manual step in between.

export type AutopilotSettings = {
  id: string;
  enabled: boolean;
  profile: string | null;
  niche: string | null;
  location: string | null;
  origin_lat: number | null;
  origin_lng: number | null;
  radius_miles: number;
  discover_count: number;
  enrich_limit: number;
  scan_limit: number;
  min_fit_score: number;
  min_confidence: number;
  outreach_enabled: boolean;
  outreach_subject: string;
  outreach_body: string;
  personalize_with_ai: boolean;
  max_outreach_per_run: number;
  daily_outreach_cap: number;
  send_delay_hours: number;
  last_run_at: string | null;
  updated_at: string;
};

export type AutopilotRun = {
  id: string;
  started_at: string;
  finished_at: string | null;
  ok: boolean;
  trigger_source: string;
  discovered: number;
  duplicates_removed: number;
  enriched: number;
  emails_found: number;
  signals_added: number;
  outreach_queued: number;
  skipped: number;
  note: string | null;
  error: string | null;
};

export const AUTOPILOT_TOKENS = ["{{company}}", "{{contact}}", "{{service}}", "{{summary}}"] as const;

export function whenLabel(value: string | null) {
  if (!value) return "never";
  const diff = Date.now() - new Date(value).getTime();
  const mins = Math.round(diff / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.round(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}
