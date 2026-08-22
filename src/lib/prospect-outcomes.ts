/**
 * Outcome labels for prospect outreach, plus the shared math that turns those
 * labels into a learning signal. Labeling what actually happened (replied,
 * bounced, ignored) is what teaches the picker which segments to favor and the
 * writer which wording earns answers.
 */

export type OutcomeValue =
  | "replied"
  | "interested"
  | "meeting"
  | "won"
  | "bounced"
  | "ignored"
  | "declined"
  | "unsubscribed";

export const POSITIVE_OUTCOMES: OutcomeValue[] = ["replied", "interested", "meeting", "won"];
export const NEGATIVE_OUTCOMES: OutcomeValue[] = ["bounced", "ignored", "declined", "unsubscribed"];

export const OUTCOME_OPTIONS: Array<{
  value: OutcomeValue;
  label: string;
  short: string;
  tone: string;
  help: string;
}> = [
  {
    value: "replied",
    label: "Replied",
    short: "Reply",
    tone: "border-sky-400/40 bg-sky-400/10 text-sky-200",
    help: "They wrote back — any answer at all",
  },
  {
    value: "interested",
    label: "Interested",
    short: "Warm",
    tone: "border-primary/40 bg-primary/10 text-primary",
    help: "They replied and want to hear more",
  },
  {
    value: "meeting",
    label: "Meeting booked",
    short: "Meeting",
    tone: "border-emerald-400/40 bg-emerald-400/10 text-emerald-200",
    help: "A call is on the calendar",
  },
  {
    value: "won",
    label: "Won",
    short: "Won",
    tone: "border-emerald-400/50 bg-emerald-400/15 text-emerald-100",
    help: "They became a customer",
  },
  {
    value: "ignored",
    label: "Ignored",
    short: "Quiet",
    tone: "border-white/15 bg-white/[0.04] text-silver-dim",
    help: "Delivered but no answer",
  },
  {
    value: "bounced",
    label: "Bounced",
    short: "Bounce",
    tone: "border-amber-400/40 bg-amber-400/10 text-amber-200",
    help: "The address rejected the email",
  },
  {
    value: "declined",
    label: "Declined",
    short: "No",
    tone: "border-rose-400/40 bg-rose-400/10 text-rose-200",
    help: "They said no thanks",
  },
  {
    value: "unsubscribed",
    label: "Unsubscribed",
    short: "Opt-out",
    tone: "border-rose-400/30 bg-rose-400/[0.07] text-rose-200/80",
    help: "They asked to be removed",
  },
];

export const OUTCOME_LABEL: Record<string, string> = Object.fromEntries(
  OUTCOME_OPTIONS.map((o) => [o.value, o.label]),
);

export function outcomeTone(value?: string | null) {
  return OUTCOME_OPTIONS.find((o) => o.value === value)?.tone ?? "border-white/10 text-silver-dim";
}

export function isPositiveOutcome(value?: string | null) {
  return !!value && POSITIVE_OUTCOMES.includes(value as OutcomeValue);
}

export type SegmentStat = { key: string; labeled: number; wins: number; rate: number };

export type OutcomeLearning = {
  totals: { labeled: number; positive: number; negative: number; bounced: number; ignored: number; replied: number };
  by_niche: SegmentStat[];
  by_industry: SegmentStat[];
  by_service: SegmentStat[];
};

export const EMPTY_LEARNING: OutcomeLearning = {
  totals: { labeled: 0, positive: 0, negative: 0, bounced: 0, ignored: 0, replied: 0 },
  by_niche: [],
  by_industry: [],
  by_service: [],
};

const MIN_SAMPLE = 3;

/** Overall share of labeled prospects that answered, as a percent. */
export function baselineRate(learning: OutcomeLearning) {
  const t = learning.totals;
  if (!t || t.labeled < MIN_SAMPLE) return null;
  return Math.round((t.positive / Math.max(t.labeled, 1)) * 100);
}

function pick(list: SegmentStat[], key?: string | null) {
  if (!key) return null;
  const needle = key.trim().toLowerCase();
  if (!needle) return null;
  const hit = list.find((s) => s.key.trim().toLowerCase() === needle);
  return hit && hit.labeled >= MIN_SAMPLE ? hit : null;
}

/**
 * How much a prospect's segment history should nudge their odds, in points.
 * Only segments with enough labeled history count, and the nudge is capped so
 * one lucky niche can never dominate the estimate.
 */
export function segmentAdjustment(
  learning: OutcomeLearning,
  prospect: { niche?: string | null; industry?: string | null; services?: string[] | null },
): { points: number; reasons: string[] } {
  const base = baselineRate(learning);
  if (base == null) return { points: 0, reasons: [] };

  const reasons: string[] = [];
  let points = 0;

  const consider = (stat: SegmentStat | null, label: string) => {
    if (!stat) return;
    const delta = Math.round((stat.rate - base) / 3);
    if (delta === 0) return;
    const capped = Math.max(-10, Math.min(10, delta));
    points += capped;
    reasons.push(
      `${label} "${stat.key}" answers ${stat.rate}% of the time across ${stat.labeled} labeled sends (${
        capped > 0 ? "+" : ""
      }${capped})`,
    );
  };

  consider(pick(learning.by_niche, prospect.niche), "Niche");
  consider(pick(learning.by_industry, prospect.industry), "Industry");
  for (const service of prospect.services ?? []) {
    consider(pick(learning.by_service, service), "Request type");
  }

  return { points: Math.max(-18, Math.min(18, points)), reasons };
}

/** Segments worth leaning into / backing off, for briefing the email writer. */
export function learningGuidance(learning: OutcomeLearning) {
  const base = baselineRate(learning);
  if (base == null) return null;
  const rank = (list: SegmentStat[]) => list.filter((s) => s.labeled >= MIN_SAMPLE);
  const strong = [...rank(learning.by_niche), ...rank(learning.by_industry), ...rank(learning.by_service)]
    .filter((s) => s.rate > base)
    .sort((a, b) => b.rate - a.rate)
    .slice(0, 4);
  const weak = [...rank(learning.by_niche), ...rank(learning.by_industry), ...rank(learning.by_service)]
    .filter((s) => s.rate < base)
    .sort((a, b) => a.rate - b.rate)
    .slice(0, 4);
  return { base, strong, weak };
}
