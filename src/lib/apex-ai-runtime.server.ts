import { inferenceConfig } from "@/lib/inference.server";
// Apex AI runtime layer.
//
// Apex AI is not tied to one AI provider. Every answer is produced by whichever
// "runtime" is currently active: the hosted Apex intelligence, any
// OpenAI-compatible endpoint, or — the long-term goal — the Apex core running on
// Drayken's own hardware, offline. The rest of the system only ever talks to the
// interface below, so swapping in the local core later changes nothing upstream.

export type RuntimeKind = "lovable_gateway" | "local_openai" | "openai_compatible";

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
  /** True when we fell back because the preferred runtime was unreachable. */
  fellBack: boolean;
};

export type RuntimeMessage = {
  role: "system" | "user" | "assistant" | "tool";
  content: string | null;
  tool_calls?: Array<{ id: string; type: "function"; function: { name: string; arguments: string } }>;
  tool_call_id?: string;
};

/** Metadata for the explicitly configured owned runtime. No paid fallback. */
const FALLBACK: Omit<ResolvedRuntime, "fellBack"> = {
  id: null,
  label: "Apex owned intelligence",
  kind: "openai_compatible",
  endpoint: "",
  model: "",
  apiKey: null,
  isLocal: true,
};

function endpointFor(row: RuntimeRow): string {
  if (row.kind === "lovable_gateway") throw new Error("Lovable inference is disabled");
  const base = (row.base_url ?? "").replace(/\/+$/, "");
  if (!base) throw new Error("Runtime endpoint is not configured");
  return base.endsWith("/chat/completions") ? base : `${base}/chat/completions`;
}

function keyFor(row: RuntimeRow): string | null {
  if (row.kind === "lovable_gateway") return null;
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

/**
 * Picks the runtime that should answer this turn.
 *
 * Local, enabled runtimes win on priority — that is what makes the local-first
 * goal real rather than aspirational — and anything unreachable is skipped so a
 * dead local core never takes the assistant down with it.
 */
export async function resolveRuntime(options?: { deep?: boolean }): Promise<ResolvedRuntime> {
  if (process.env.APEX_INFERENCE_URL || process.env.AI_GATEWAY_URL) {
    const config = inferenceConfig();
    return { id: null, label: "Apex production inference", kind: config.lovable ? "lovable_gateway" : "openai_compatible", endpoint: config.endpoint, model: (options?.deep ? process.env.APEX_INFERENCE_REASONING_MODEL : undefined) || config.model || FALLBACK.model, apiKey: config.apiKey ?? null, isLocal: !config.lovable, fellBack: false };
  }
  let rows: RuntimeRow[] = [];
  try {
    rows = (await listRuntimes()).filter((r) => r.enabled);
  } catch {
    rows = [];
  }

  const usable = rows.filter((r) => {
    if (r.kind === "lovable_gateway") return false;
    try { if (new URL(r.base_url ?? "").hostname === "ai.gateway.lovable.dev") return false; } catch { return false; }
    return !!r.base_url;
  });

  const chosen = usable[0];
  if (!chosen) { const config = inferenceConfig(); return { ...FALLBACK, endpoint: config.endpoint, model: config.model || FALLBACK.model, apiKey: config.apiKey ?? null, fellBack: false }; }

  const model = options?.deep ? (chosen.reasoning_model ?? chosen.model) : chosen.model;
  return {
    id: chosen.id,
    label: chosen.label,
    kind: (chosen.kind as RuntimeKind) ?? "lovable_gateway",
    endpoint: endpointFor(chosen),
    model,
    apiKey: keyFor(chosen),
    isLocal: chosen.is_local,
    fellBack: usable.length > 1 && chosen !== rows[0],
  };
}

function describeFailure(status: number, detail: string, label: string): string {
  if (status === 429) return "Apex AI is rate limited right now — try again in a moment.";
  if (status === 402) return "The configured AI provider quota is exhausted.";
  if (status === 403) return "The owned inference server refused access. Check its authorization settings.";
  if (status === 401) return `The ${label} runtime rejected our credentials. Check its key in Apex AI Core.`;
  return `Apex AI could not answer that. ${detail.slice(0, 200)}`;
}

/**
 * One chat turn against the active runtime. Provider-agnostic: any endpoint that
 * speaks the OpenAI chat shape works, including a local Apex core.
 */
export async function runtimeChat(
  runtime: ResolvedRuntime,
  messages: RuntimeMessage[],
  tools?: Array<{ type: "function"; function: Record<string, unknown> }>,
): Promise<RuntimeMessage> {
  if (runtime.kind === "lovable_gateway") {
    throw new Error("Lovable AI is disabled. Connect the owned Apex inference runtime.");
  }

  let res: Response;
  try {
    if (new URL(runtime.endpoint).hostname === "ai.gateway.lovable.dev") throw new Error("Lovable inference is disabled");
    res = await fetch(runtime.endpoint, {
      signal: AbortSignal.timeout(120_000),
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(runtime.apiKey ? { Authorization: `Bearer ${runtime.apiKey}` } : {}),
      },
      body: JSON.stringify(
        tools && tools.length
          ? { model: runtime.model, messages, tools }
          : { model: runtime.model, messages },
      ),
    });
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
  if (row.kind === "lovable_gateway") return { ok: false, detail: "Lovable AI is disabled. Configure the owned runtime." };

  const runtime: ResolvedRuntime = {
    id: row.id,
    label: row.label,
    kind: (row.kind as RuntimeKind) ?? "lovable_gateway",
    endpoint: endpointFor(row as RuntimeRow),
    model: row.model,
    apiKey: keyFor(row as RuntimeRow),
    isLocal: row.is_local,
    fellBack: false,
  };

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
