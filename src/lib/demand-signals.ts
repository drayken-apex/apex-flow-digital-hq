// Catalog of the work Apex actually takes over. A "demand signal" is a company
// asking around for one of these — a request for quotes, a job post, a notice
// that they're switching systems. Client-safe: no server imports here.

export type DemandServiceKey =
  | "phone_system"
  | "website"
  | "crm"
  | "scheduling"
  | "email_marketing"
  | "reviews"
  | "automation"
  | "ai_receptionist"
  | "invoicing"
  | "reporting"
  | "hiring_admin"
  | "other";

export const DEMAND_SERVICES: Array<{
  value: DemandServiceKey;
  label: string;
  short: string;
  hint: string;
}> = [
  {
    value: "phone_system",
    label: "Phone number / phone system update",
    short: "Phones",
    hint: "New line, number port, missed-call handling, answering service",
  },
  {
    value: "website",
    label: "Website build or refresh",
    short: "Website",
    hint: "Redesign request, outdated site, asking for web quotes",
  },
  {
    value: "crm",
    label: "CRM / customer records",
    short: "CRM",
    hint: "Moving off spreadsheets, replacing a CRM, asking for recommendations",
  },
  {
    value: "scheduling",
    label: "Scheduling & online booking",
    short: "Scheduling",
    hint: "Booking software, dispatch board, calendar coordination",
  },
  {
    value: "email_marketing",
    label: "Email / newsletters",
    short: "Email",
    hint: "Email marketing help, deliverability trouble, list management",
  },
  {
    value: "reviews",
    label: "Reviews & reputation",
    short: "Reviews",
    hint: "Asking how to collect reviews or clean up ratings",
  },
  {
    value: "automation",
    label: "Workflow automation",
    short: "Automation",
    hint: "Manual data entry, paperwork chains, hand-offs between tools",
  },
  {
    value: "ai_receptionist",
    label: "AI receptionist / call answering",
    short: "AI calls",
    hint: "Overflow calls, after-hours coverage, front-desk load",
  },
  {
    value: "invoicing",
    label: "Invoicing & payments",
    short: "Billing",
    hint: "Quotes, invoices, card payments, collections",
  },
  {
    value: "reporting",
    label: "Reporting & dashboards",
    short: "Reporting",
    hint: "Owner visibility, KPIs, month-end reporting",
  },
  {
    value: "hiring_admin",
    label: "Back-office staffing pressure",
    short: "Back office",
    hint: "Hiring admin/office help because the work is manual",
  },
  { value: "other", label: "Something else we offer", short: "Other", hint: "Any other request we can serve" },
];

export const DEMAND_SERVICE_LABEL: Record<string, string> = Object.fromEntries(
  DEMAND_SERVICES.map((s) => [s.value, s.label]),
);

export const DEMAND_SERVICE_SHORT: Record<string, string> = Object.fromEntries(
  DEMAND_SERVICES.map((s) => [s.value, s.short]),
);

export const DEMAND_STATUSES = [
  { value: "open", label: "Open request" },
  { value: "pitched", label: "We pitched it" },
  { value: "won", label: "We won it" },
  { value: "lost", label: "Went elsewhere" },
  { value: "ignored", label: "Not worth chasing" },
] as const;

export const DEMAND_STATUS_LABEL: Record<string, string> = Object.fromEntries(
  DEMAND_STATUSES.map((s) => [s.value, s.label]),
);

export type DemandSignal = {
  id: string;
  prospect_id: string;
  service: string;
  summary: string | null;
  evidence: string | null;
  source_url: string | null;
  confidence: number | null;
  status: string;
  detected_at: string;
  source: string;
};

export function signalTone(status: string) {
  switch (status) {
    case "won":
      return "border-emerald-400/40 bg-emerald-400/10 text-emerald-200";
    case "pitched":
      return "border-sky-400/40 bg-sky-400/10 text-sky-200";
    case "lost":
      return "border-rose-400/40 bg-rose-400/10 text-rose-200";
    case "ignored":
      return "border-white/10 bg-white/[0.03] text-silver-dim";
    default:
      return "border-primary/40 bg-primary/10 text-primary";
  }
}
