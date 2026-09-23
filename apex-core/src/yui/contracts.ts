// Shared Yui contracts: permission ladder, evidence grading, tool shape.
//
// These live in their own module so both the Yui runtime and the developer
// subsystem can depend on them without importing each other.

export const PERMISSION_LEVELS = [
  "READ",
  "ANALYZE",
  "DRAFT",
  "SANDBOX_EXECUTE",
  "LOW_RISK_EXECUTE",
  "HIGH_IMPACT_APPROVAL_REQUIRED",
  "OWNER_ONLY",
] as const;
export type PermissionLevel = (typeof PERMISSION_LEVELS)[number];

/** Yui must never promote UNKNOWN to FACT. Every tool result is graded. */
export const EVIDENCE_GRADES = [
  "VERIFIED_DATABASE_FACT",
  "VERIFIED_EXTERNAL_FACT",
  "OBSERVATION",
  "INFERENCE",
  "ESTIMATE",
  "STALE_DATA",
  "UNKNOWN",
  "TOOL_FAILURE",
] as const;
export type EvidenceGrade = (typeof EVIDENCE_GRADES)[number];

export type ToolResult = {
  ok: boolean;
  grade: EvidenceGrade;
  data: unknown;
  /** Where the claim came from, so the answer can cite it. */
  source: string;
  observedAt: string;
  failure?: string;
};

export type ToolSpec = {
  name: string;
  version: string;
  purpose: string;
  permission: PermissionLevel;
  input: Record<string, string>;
  reversible: boolean;
  failures: string[];
};
