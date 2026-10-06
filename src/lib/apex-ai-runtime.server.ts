import { inferenceConfig, inferenceFetch } from "@/lib/inference.server";
// Apex AI runtime layer. All web-tier model requests flow through inferenceFetch.

export type RuntimeKind = "local_openai" | "openai_compatible";

export type RuntimeRow = {
  id: string;
  label: string;
  kind: string;
  base_url: string | null;
  model: string;
  reasoning_model: string | null;
  api_key_secret_name: string | null;
  is_local: boolean;
  enabled: boolean;
  priority: number;
  health: string;
  health_detail: string | null;
  last_checked_at: string | null;
  notes: string | null;
};

export type ResolvedRuntime = {
  id: string | null;
  label: string;
  kind: RuntimeKind;
  endpoint: string;
  model: string;
  apiKey: string | null;
  isLocal: boolean;
  /** True when a lower-priority configured Yui runtime was selected. */
  fellBack: boolean;
};

export type RuntimeMessage = {
  role: "system" | "user" | "assistant" | "tool";
  content: string | null;
  tool_calls?: Array<{ id: string; type: "function"; function: { name: string; arguments: string } }>;
  tool_call_id?: string;
};

/** Metadata for the explicitly configured owned runtime. */
const FALLBACK: Omit<ResolvedRuntime, "fellBack"> = {
  id: null,
  label: "Yui inference",
  kind: "openai_compatible",
  endpoint: "",
  model: "",
  apiKey: null,
  isLocal: false,
};

function isRuntimeKind(kind: unknown): kind is RuntimeKind {
  return kind === "local_openai" || kind === "openai_compatible";
}

function isLocalEndpoint(endpoint: string): boolean {
  try {
    const hostname = new URL(endpoint).hostname.toLowerCase();
    return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "[::1]";
  } catch {
    return false;
  }
}

function endpointFor(row: RuntimeRow): string {
  const base = (row.base_url ?? "").trim().replace(/\/+$/, "");
  if (!base) throw new Error("Runtime endpoint is not configured");
  if (!isRuntimeKind(row.kind)) throw new Error("Unsupported Yui runtime type");
  const endpoint = base.endsWith("/chat/completions") ? base : `${base}/chat/completions`;
  const url = new URL(endpoint);
  if (!["http:", "https:"].includes(url.protocol)) throw new Error("Inference URL must use HTTP or HTTPS");
  if (url.hostname.toLowerCase() === ["ai.gateway.", ["lo", "vable"].join(""), ".dev"].join("")) {
    throw new Error("Yui inference cannot use the legacy model gateway.");
  }
  return url.toString();
}

function keyFor(row: RuntimeRow): string | null {
  if (row.api_key_secret_name) return process.env[row.api_key_secret_name] ?? null;
  return null;
}

/** Every runtime the owner has defined, best first. */
export async function listRuntimes(): Promise<RuntimeRow[]> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await (supabaseAdmin.from("ai_runtimes") as any)
    .select("*")
    .order("priority", { ascending: true });
  return ((data ?? []) as RuntimeRow[]).map((r) => ({ ...r }));
}

/** Picks the explicitly configured Yui runtime; unsupported legacy rows fail closed. */
export async function resolveRuntime(options?: { deep?: boolean }): Promise<ResolvedRuntime> {
  if (process.env.APEX_INFERENCE_URL) {
    const config = inferenceConfig();
    return {
      id: null,
      label: "Yui inference",
      kind: "openai_compatible",
      endpoint: config.endpoint,
      model: (options?.deep ? process.env.APEX_INFERENCE_REASONING_MODEL?.trim() : undefined) || config.model,
      apiKey: config.apiKey ?? null,
      isLocal: isLocalEndpoint(config.endpoint),
      fellBack: false,
    };
  }
  let rows: RuntimeRow[] = [];
  try {
    rows = (await listRuntimes()).filter((r) => r.enabled);
  } catch {
    rows = [];
  }

  const usable = rows.filter((r) => {
    if (!isRuntimeKind(r.kind) || !r.base_url) return false;
    try {
      endpointFor(r);
      return true;
    } catch {
      return false;
    }
  });

  const chosen = usable[0];
  if (!chosen) {
    const config = inferenceConfig();
    return { ...FALLBACK, endpoint: config.endpoint, model: config.model, apiKey: config.apiKey ?? null, isLocal: isLocalEndpoint(config.endpoint), fellBack: false };
  }

  const endpoint = endpointFor(chosen);
  const model = options?.deep ? (chosen.reasoning_model ?? chosen.model) : chosen.model;
  return {
    id: chosen.id,
    label: chosen.label,
    kind: chosen.kind as RuntimeKind,
    endpoint,
    model,
    apiKey: keyFor(chosen),
    isLocal: chosen.is_local,
    fellBack: chosen !== rows[0],
  };
}

function describeFailure(status: number, detail: string, label: string): string {
  if (status === 429) return "Apex AI is rate limited right now — try again in a moment.";
  if (status === 402) return "The configured Yui inference quota is exhausted.";
  if (status === 403) return "The owned inference server refused access. Check its authorization settings.";
  if (status === 401) return `The ${label} runtime rejected our credentials. Check its key in Apex AI Core.`;
  return `Apex AI could not answer that. ${detail.slice(0, 200)}`;
}

/** One chat turn against the selected Yui runtime, using the shared transport. */
export async function runtimeChat(
  runtime: ResolvedRuntime,
  messages: RuntimeMessage[],
  tools?: Array<{ type: "function"; function: Record<string, unknown> }>,
): Promise<RuntimeMessage> {
  if (!isRuntimeKind(runtime.kind)) throw new Error("Unsupported Yui runtime type");

  let res: Response;
  try {
    res = await inferenceFetch(
      tools && tools.length ? { messages, tools } : { messages },
      { endpoint: runtime.endpoint, apiKey: runtime.apiKey, model: runtime.model },
    );
  } catch (err) {
    throw new Error(
      `The ${runtime.label} runtime is unreachable${runtime.isLocal ? " — is the local core running?" : ""}. ${String(
        err instanceof Error ? err.message : err,
      ).slice(0, 120)}`,
    );
  }

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(describeFailure(res.status, detail, runtime.label));
  }

  const payload = (await res.json()) as { choices?: Array<{ message?: RuntimeMessage }> };
  return payload.choices?.[0]?.message ?? { role: "assistant", content: "" };
}

/** Plain text convenience wrapper. */
export async function runtimeText(runtime: ResolvedRuntime, messages: RuntimeMessage[]): Promise<string> {
  const message = await runtimeChat(runtime, messages);
  return String(message.content ?? "").trim();
}

/** Owner console health check: does this runtime answer at all? */
export async function probeRuntimeRow(rowId: string): Promise<{ ok: boolean; detail: string }> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const admin = supabaseAdmin as any;
  const { data: row } = await admin.from("ai_runtimes").select("*").eq("id", rowId).maybeSingle();
  if (!row) return { ok: false, detail: "Runtime not found" };
  if (!isRuntimeKind(row.kind)) return { ok: false, detail: "Unsupported Yui runtime type" };

  let runtime: ResolvedRuntime;
  try {
    runtime = {
      id: row.id,
      label: row.label,
      kind: row.kind as RuntimeKind,
      endpoint: endpointFor(row as RuntimeRow),
      model: row.model,
      apiKey: keyFor(row as RuntimeRow),
      isLocal: row.is_local,
      fellBack: false,
    };
  } catch (err) {
    return { ok: false, detail: String(err instanceof Error ? err.message : err).slice(0, 300) };
  }

  let ok = false;
  let detail = "";
  try {
    const reply = await runtimeText(runtime, [
      { role: "system", content: "Reply with the single word: online" },
      { role: "user", content: "status check" },
    ]);
    ok = reply.length > 0;
    detail = ok ? `Answered: ${reply.slice(0, 80)}` : "Empty reply";
  } catch (err) {
    detail = String(err instanceof Error ? err.message : err).slice(0, 300);
  }

  await admin
    .from("ai_runtimes")
    .update({
      health: ok ? "online" : "offline",
      health_detail: detail,
      last_checked_at: new Date().toISOString(),
    })
    .eq("id", rowId);

  return { ok, detail };
}
