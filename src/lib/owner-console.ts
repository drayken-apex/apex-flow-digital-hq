// Shared option catalogs for the owner-only console areas.

export const NICHE_STATUSES = [
  { value: "active", label: "Actively serving" },
  { value: "building", label: "Building offer" },
  { value: "testing", label: "Testing demand" },
  { value: "paused", label: "Paused" },
  { value: "retired", label: "Retired" },
] as const;

export const NICHE_STATUS_LABEL: Record<string, string> = Object.fromEntries(
  NICHE_STATUSES.map((s) => [s.value, s.label]),
);

export const DESIGNATION_LEVELS = [
  { value: "executive", label: "Executive" },
  { value: "director", label: "Director" },
  { value: "manager", label: "Manager" },
  { value: "lead", label: "Team lead" },
  { value: "staff", label: "Staff" },
  { value: "contractor", label: "Contractor" },
] as const;

export const DESIGNATION_LEVEL_LABEL: Record<string, string> = Object.fromEntries(
  DESIGNATION_LEVELS.map((s) => [s.value, s.label]),
);

export const PROSPECT_STATUSES = [
  { value: "new", label: "New" },
  { value: "queued", label: "Queued for outreach" },
  { value: "contacted", label: "Contacted" },
  { value: "replied", label: "Replied" },
  { value: "meeting", label: "Meeting booked" },
  { value: "won", label: "Client" },
  { value: "disqualified", label: "Not a fit" },
] as const;

export const PROSPECT_STATUS_LABEL: Record<string, string> = Object.fromEntries(
  PROSPECT_STATUSES.map((s) => [s.value, s.label]),
);

export const INITIATIVE_STATUSES = [
  { value: "idea", label: "Idea" },
  { value: "planned", label: "Planned" },
  { value: "building", label: "Building" },
  { value: "coming_soon", label: "Coming soon" },
  { value: "live", label: "Live" },
  { value: "shelved", label: "Shelved" },
] as const;

export const INITIATIVE_STATUS_LABEL: Record<string, string> = Object.fromEntries(
  INITIATIVE_STATUSES.map((s) => [s.value, s.label]),
);

export function money(cents: number, currency = "USD") {
  return new Intl.NumberFormat(undefined, { style: "currency", currency }).format((cents ?? 0) / 100);
}

export function shortDate(value: string | null | undefined) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}
