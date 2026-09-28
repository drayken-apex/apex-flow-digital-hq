// Browser client for the independent Apex Core API.
//
// This is the only path the Yui Developer Console uses. It never calls a Lovable
// service: the base URL points at the Apex Core API (local machine, container
// host or our own domain), and the bearer token is either a token pasted by the
// owner or the current auth session's access token, which Apex Core verifies
// itself through its AuthProvider.

const URL_KEY = "apex.core.url";
const TOKEN_KEY = "apex.core.token";

function ls(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

/** Configured Apex Core base URL, or null when the owner has not set one. */
export function coreUrl(): string | null {
  const stored = ls()?.getItem(URL_KEY)?.trim();
  if (stored && import.meta.env.DEV) return stored.replace(/\/+$/, "");
  const fromEnv = (import.meta.env.VITE_APEX_CORE_URL as string | undefined)?.trim();
  return fromEnv ? fromEnv.replace(/\/+$/, "") : "/api/core";
}

export function setCoreUrl(value: string) {
  ls()?.setItem(URL_KEY, value.trim().replace(/\/+$/, ""));
}

export function coreToken(): string | null {
  return ls()?.getItem(TOKEN_KEY)?.trim() || null;
}

export function setCoreToken(value: string) {
  const v = value.trim();
  if (v) ls()?.setItem(TOKEN_KEY, v);
  else ls()?.removeItem(TOKEN_KEY);
}

export class ApexCoreError extends Error {
  status: number;
  detail: string;
  constructor(status: number, message: string, detail = "") {
    super(message);
    this.status = status;
    this.detail = detail;
  }
}

/**
 * A directly stored Apex Core token wins, so the console keeps working when the
 * hosted auth session is unavailable. Otherwise we hand Apex Core the current
 * session token and let it verify identity server-side.
 */
async function bearer(): Promise<string | null> {
  const direct = coreToken();
  if (direct) return direct;
  try {
    const { supabase } = await import("@/integrations/supabase/client");
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token ?? null;
  } catch {
    return null;
  }
}

export async function coreFetch<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  const base = coreUrl();
  if (!base) {
    throw new ApexCoreError(
      0,
      "Apex Core API address is not configured",
      "Set the Apex Core address in the console so this browser knows where your independent backend runs.",
    );
  }
  const token = await bearer();
  let res: Response;
  try {
    res = await fetch(`${base}${path}`, {
      method: init?.method ?? "GET",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(init?.body === undefined ? {} : { body: JSON.stringify(init.body) }),
    });
  } catch (err) {
    throw new ApexCoreError(0, "Apex Core API is unreachable", err instanceof Error ? err.message : String(err));
  }

  const text = await res.text();
  let payload: unknown = null;
  try {
    payload = text ? JSON.parse(text) : null;
  } catch {
    payload = { raw: text.slice(0, 500) };
  }
  if (!res.ok) {
    const p = payload as { error?: string; detail?: string; note?: string } | null;
    throw new ApexCoreError(res.status, p?.error ?? `request failed (${res.status})`, p?.detail ?? p?.note ?? "");
  }
  return payload as T;
}

// --- Shapes the console relies on -------------------------------------------

export type ServiceHealthRow = {
  service: string;
  state: "OPERATIONAL" | "DEGRADED" | "UNCONFIGURED" | "FAILED" | "MIGRATION";
  implementation: string;
  selfHosted: boolean;
  detail: string;
};

export type DependencyRow = {
  dependency: string;
  required: "NOT REQUIRED" | "STILL REQUIRED" | "UNCONFIGURED";
  implementation: string;
  detail: string;
};

export type ProjectRow = {
  id: string;
  slug: string;
  name: string;
  repository_path: string;
  default_branch?: string | null;
  language_summary?: string | null;
  framework_summary?: string | null;
  authorization_policy: string;
  protected_paths?: string[];
  writable_paths?: string[];
  commands?: Record<string, string | undefined>;
};

export type ChangeRow = {
  id: string;
  change_key: string;
  project_id: string;
  request_text: string;
  plan: Record<string, unknown>;
  risk_level: string;
  status: string;
  approval_status: string;
  branch: string | null;
  workspace_path: string | null;
  base_commit: string | null;
  files_changed: string[];
  files_created: string[];
  files_deleted: string[];
  change_summary: Record<string, unknown>;
  diff_summary: Record<string, unknown>;
  test_results: Record<string, unknown>;
  build_result: Record<string, unknown>;
  last_safe_step: string | null;
  failure_reason: string | null;
  iterations: number;
  updated_at: string;
  created_at: string;
};

export type CommandRunRow = {
  id: string;
  change_id: string;
  operation: string;
  command: string;
  exit_code: number | null;
  ok: boolean;
  timed_out: boolean;
  not_configured: boolean;
  stdout: string | null;
  stderr: string | null;
  duration_ms: number;
  created_at: string;
};

export type ActivityRow = {
  id: string;
  tool_name: string;
  permission?: string | null;
  ok: boolean;
  failure?: string | null;
  summary?: string | null;
  created_at: string;
};

export type ToolResultEnvelope<T = unknown> = {
  ok: boolean;
  grade: string;
  data: T;
  source: string;
  observedAt: string;
  failure?: string;
};

export type DeveloperStep = {
  tool: string;
  args: Record<string, unknown>;
  ok: boolean;
  grade: string;
  failure?: string;
  observedAt: string;
};

export type DeveloperChatResult = {
  reply: string;
  phase: string;
  steps: DeveloperStep[];
  runtime: string;
  changeKey: string | null;
  inferenceFailed?: string;
};

/**
 * Authorization resolved by Apex Core, server-side. The console only displays
 * it — the backend decides and re-checks on every privileged action.
 */
export type CoreAuthorization = {
  authenticated: boolean;
  owner: boolean;
  builder_approval: "allowed" | "denied";
  role: string | null;
  roles: string[];
  permissions: string[];
  organization_id: string | null;
  auth_source: "apex_session" | "bootstrap_token";
  role_source: string;
  detail: string;
};

export type ConsoleSnapshot = {
  identity: {
    user: { id: string; email: string | null };
    isOwner: boolean;
    ownerEmailConfigured: boolean;
    authorization?: CoreAuthorization;
  };
  projects: ProjectRow[];
  changes: ChangeRow[];
  health: { tier: string; sovereign: boolean; services: ServiceHealthRow[] };
  independence: { at: string; sovereign: boolean; blockers: string[]; dependencies: DependencyRow[] } | null;
  activity: ActivityRow[];
  commandRuns: CommandRunRow[];
  phases: string[];
  tools: Array<{ name: string; purpose: string; permission: string }>;
  deployment: string;
};

export const apexCore = {
  snapshot: () => coreFetch<ConsoleSnapshot>("/yui/developer/console"),
  whoami: () => coreFetch<{ user: { id: string; email: string | null }; isOwner: boolean }>("/auth/whoami"),
  change: (ref: string) =>
    coreFetch<{ change: ChangeRow; commandRuns: CommandRunRow[] }>(`/yui/changes/${encodeURIComponent(ref)}`),
  tool: <T = unknown>(name: string, args: Record<string, unknown>) =>
    coreFetch<ToolResultEnvelope<T>>(`/yui/developer/${encodeURIComponent(name)}`, { method: "POST", body: args }),
  chat: (body: { messages: Array<{ role: string; content: string }>; project?: string; change?: string }) =>
    coreFetch<DeveloperChatResult>("/yui/developer/chat", { method: "POST", body }),
  independence: () => coreFetch<ConsoleSnapshot["independence"]>("/health/independence"),
};
