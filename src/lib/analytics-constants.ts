export type HealthLabel = "Healthy" | "Watch" | "Needs Attention" | "Critical";

export const HEALTH_TONE: Record<HealthLabel, string> = {
  Healthy: "bg-emerald-500/15 text-emerald-300 border-emerald-500/20",
  Watch: "bg-amber-500/15 text-amber-300 border-amber-500/20",
  "Needs Attention": "bg-orange-500/15 text-orange-300 border-orange-500/20",
  Critical: "bg-rose-500/15 text-rose-300 border-rose-500/20",
};

export const METRIC_CATEGORIES = [
  "Leads",
  "Organizations",
  "Discovery",
  "Roadmaps",
  "Projects",
  "Pricing Requests",
  "Agreements",
  "Billing",
  "Messages",
  "Automations",
  "Integrations",
  "Platform Health",
] as const;

export function formatMoney(n: number | string | null | undefined, currency = "USD") {
  if (n === null || n === undefined) return "—";
  const num = typeof n === "string" ? Number(n) : n;
  if (!Number.isFinite(num)) return "—";
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(num);
  } catch {
    return `$${num.toFixed(0)}`;
  }
}

export function formatNum(n: number | string | null | undefined) {
  if (n === null || n === undefined) return "—";
  const num = typeof n === "string" ? Number(n) : n;
  if (!Number.isFinite(num)) return "—";
  return num.toLocaleString();
}

export function healthLabelFrom(score: number): HealthLabel {
  if (score >= 80) return "Healthy";
  if (score >= 60) return "Watch";
  if (score >= 40) return "Needs Attention";
  return "Critical";
}
