// Real, read-only web research for Apex AI. Perplexity is used as a TOOL here —
// the active Apex runtime still does all reasoning. No results are ever faked:
// when the connector is not configured the tool says so explicitly.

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

const FOCUS_HINT: Record<ResearchFocus, string> = {
  general: "Answer factually and concisely.",
  news: "Focus on the most recent reporting and give dates.",
  company: "Focus on verifiable company facts: leadership, size, location, offerings.",
  market: "Focus on current market/industry data and name the reporting period.",
  fact_check: "Verify or refute the claim and state which sources support each side.",
};

function hostOf(url: string): string | null {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

export async function webResearch(args: {
  query: string;
  focus?: string;
  max_results?: number;
}): Promise<ResearchResult> {
  const query = typeof args.query === "string" ? args.query.trim().slice(0, 400) : "";
  const focus = (["general", "news", "company", "market", "fact_check"] as const).includes(
    args.focus as ResearchFocus,
  )
    ? (args.focus as ResearchFocus)
    : "general";
  const max = Math.min(Math.max(Number(args.max_results) || 5, 1), 8);

  if (query.length < 3)
    return { ok: false, provenance: "UNKNOWN", query, error: "Empty research query.", configured: true };

  const key = process.env["PERPLEXITY_API_KEY"];
  if (!key)
    return {
      ok: false,
      provenance: "UNKNOWN",
      query,
      configured: false,
      error:
        "Live web research is not configured on this deployment, so this fact could not be externally verified. Do not claim it was researched.",
    };

  let res: Response;
  try {
    res = await fetch("https://api.perplexity.ai/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: focus === "general" ? "sonar" : "sonar-pro",
        messages: [
          {
            role: "system",
            content: `You are a research retriever. ${FOCUS_HINT[focus]} Be terse and cite sources. Include dates for time-sensitive facts.`,
          },
          { role: "user", content: query },
        ],
        max_tokens: 700,
      }),
    });
  } catch (err) {
    return {
      ok: false,
      provenance: "UNKNOWN",
      query,
      configured: true,
      error: `Web research request failed: ${err instanceof Error ? err.message : String(err)}`,
    };
  }

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    const quota = res.status === 401 && body.includes("insufficient_quota");
    return {
      ok: false,
      provenance: "UNKNOWN",
      query,
      configured: true,
      error: quota
        ? "Web research credits are exhausted on the connected Perplexity account. Buy API credits at https://console.perplexity.ai."
        : `Web research failed [${res.status}]: ${body.slice(0, 200)}`,
    };
  }

  const payload = (await res.json()) as any;
  const answer = String(payload?.choices?.[0]?.message?.content ?? "").trim();
  const raw: unknown[] = Array.isArray(payload?.search_results)
    ? payload.search_results
    : Array.isArray(payload?.citations)
      ? payload.citations
      : [];

  const sources: ResearchSource[] = raw
    .map((r) => {
      if (typeof r === "string") {
        return { title: null, url: r, source: hostOf(r), published_at: null, summary_or_snippet: null };
      }
      const o = (r ?? {}) as Record<string, unknown>;
      const url = typeof o["url"] === "string" ? o["url"] : null;
      if (!url) return null;
      return {
        title: typeof o["title"] === "string" ? o["title"] : null,
        url,
        source: hostOf(url),
        published_at:
          typeof o["date"] === "string"
            ? o["date"]
            : typeof o["last_updated"] === "string"
              ? (o["last_updated"] as string)
              : null,
        summary_or_snippet: typeof o["snippet"] === "string" ? o["snippet"] : null,
      };
    })
    .filter(Boolean)
    .slice(0, max) as ResearchSource[];

  if (!answer && !sources.length)
    return {
      ok: false,
      provenance: "UNKNOWN",
      query,
      configured: true,
      error: "Web research returned nothing usable.",
    };

  return {
    ok: true,
    provenance: "EXTERNAL_VERIFIED",
    query,
    focus,
    retrieved_at: new Date().toISOString(),
    answer,
    sources,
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
  "Live read-only web research with real source URLs. Call this whenever the answer depends on current or outside-Apex facts: 'research', 'look up', 'find out', 'latest', 'current', 'today', news, other companies, competitors, products, markets, regulations, stocks, public industry data, or any claim the person asks you to verify. Do NOT use it for stable Apex platform facts you already have from Apex data. Returns { ok, answer, sources[{title,url,source,published_at,summary_or_snippet}] }. If ok is false, say plainly you could not verify it externally — never present model memory as research.";
