/**
 * Lightweight visitor profile the Apex assistant uses to personalise answers.
 * Whatever a prospect types into a lead/consultation form (or into the
 * assistant's own "about you" card) is remembered locally so every later
 * question is already framed around their organisation.
 */
export type VisitorDetails = {
  name?: string;
  organization?: string;
  orgType?: string;
  teamSize?: string;
  goal?: string;
  email?: string;
  phone?: string;
};

const KEY = "apex.visitor.details";
const EVENT = "apex:visitor-details";

export function readVisitorDetails(): VisitorDetails {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return {};
    return parsed as VisitorDetails;
  } catch {
    return {};
  }
}

/** Merges new fields into the stored profile and notifies open listeners. */
export function saveVisitorDetails(patch: VisitorDetails): VisitorDetails {
  if (typeof window === "undefined") return {};
  const next: VisitorDetails = { ...readVisitorDetails() };
  for (const [k, v] of Object.entries(patch)) {
    const value = typeof v === "string" ? v.trim().slice(0, 200) : "";
    if (value) (next as Record<string, string>)[k] = value;
    else delete (next as Record<string, string>)[k];
  }
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(EVENT, { detail: next }));
  } catch {
    // Private-mode browsers simply lose the personalisation.
  }
  return next;
}

export function subscribeVisitorDetails(fn: (details: VisitorDetails) => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => fn(readVisitorDetails());
  window.addEventListener(EVENT, handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener(EVENT, handler);
    window.removeEventListener("storage", handler);
  };
}

export function hasVisitorDetails(details: VisitorDetails): boolean {
  return Boolean(details.organization || details.orgType || details.goal || details.name);
}

export function describeVisitor(details: VisitorDetails): string {
  const parts = [
    details.name && `Name: ${details.name}`,
    details.organization && `Organization: ${details.organization}`,
    details.orgType && `Type of operation: ${details.orgType}`,
    details.teamSize && `Team size: ${details.teamSize}`,
    details.goal && `What they want fixed: ${details.goal}`,
  ].filter(Boolean);
  return parts.join("\n");
}
