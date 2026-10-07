export type ResearchFocus = "general" | "news" | "company" | "market" | "fact_check";

export type ResearchSource = {
  title: string | null;
  url: string;
  source: string | null;
  published_at: string | null;
  summary_or_snippet: string | null;
};

export type ResearchResult =
  | {
      ok: true;
      provenance: "EXTERNAL_VERIFIED";
      query: string;
      focus: ResearchFocus;
      retrieved_at: string;
      answer: string;
      sources: ResearchSource[];
    }
  | { ok: false; provenance: "UNKNOWN"; query: string; error: string; configured: boolean };

export async function webResearch(args: {
  query: string;
  focus?: string;
  max_results?: number;
}): Promise<ResearchResult> {
  const query = typeof args.query === "string" ? args.query.trim().slice(0, 400) : "";
  if (query.length < 3) {
    return { ok: false, provenance: "UNKNOWN", query, error: "Empty research query.", configured: false };
  }

  // Research stays fail-closed until an owner-controlled source-only retrieval adapter exists.
  // Never synthesize a substitute answer or silently call a paid provider.
  return {
    ok: false,
    provenance: "UNKNOWN",
    query,
    configured: false,
    error: "Owned source-only research retrieval is not configured. No search provider was called.",
  };
}

export const WEB_RESEARCH_PARAMETERS = {
  type: "object",
  properties: {
    query: { type: "string" },
    focus: { type: "string", enum: ["general", "news", "company", "market", "fact_check"] },
    max_results: { type: "number" },
  },
  required: ["query"],
  additionalProperties: false,
} as const;

export const WEB_RESEARCH_DESCRIPTION =
  "Read-only research. Until an owned source-only retrieval service is configured, this tool returns UNKNOWN rather than making paid API calls or presenting model memory as research.";
