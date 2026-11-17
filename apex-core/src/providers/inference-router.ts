// Configurable multi-provider inference routing for the single Yui runtime.
// This module does not own memory or tools. It selects a model endpoint and
// refuses to convert failed tool calls into apparently successful text.
import type { ChatMessage } from "./types.js";

export type InferenceTask = "general" | "development";
export type InferenceRoute = {
  label: string;
  baseUrl: string;
  model: string;
  apiKey?: string;
};

function completionUrl(base: string): string {
  const url = new URL(base);
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password ||
      url.search || url.hash) throw new Error("Invalid inference base URL");
  const clean = url.toString().replace(/\/+$/, "");
  return clean.endsWith("/chat/completions") ? clean : clean + "/chat/completions";
}

/** Reject remote cleartext connections before any model prompt or API key is sent. */
export function validateRoute(route: InferenceRoute): string {
  const url = new URL(completionUrl(route.baseUrl));
  const local = ["127.0.0.1", "localhost", "[::1]", "host.docker.internal"].includes(url.hostname);
  if (url.protocol !== "https:" && !(url.protocol === "http:" && local)) {
    throw new Error("Remote inference endpoints must use HTTPS; use a secured reverse proxy for LAN inference");
  }
  if (!route.model?.trim()) throw new Error("Model name is required");
  return url.toString();
}

export function selectRoutes(input: {
  general?: InferenceRoute | null;
  development?: InferenceRoute | null;
  fallback?: InferenceRoute | null;
}, task: InferenceTask): InferenceRoute[] {
  const choices = task === "development"
    ? [input.development, input.general, input.fallback]
    : [input.general, input.fallback];
  const seen = new Set<string>();
  return choices.filter((item): item is InferenceRoute => {
    if (!item?.baseUrl || !item.model) return false;
    const key = item.baseUrl + "|" + item.model;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export class InferenceRouteError extends Error {
  constructor(message: string, readonly retryable: boolean) { super(message); }
}

/** A failure to authenticate or a malformed model/tool payload is never a fallback trigger. */
export async function routeChat(
  routes: InferenceRoute[],
  messages: ChatMessage[],
  tools?: Array<{ type: "function"; function: Record<string, unknown> }>,
  fetcher: typeof fetch = fetch,
): Promise<{ message: ChatMessage; route: string }> {
  if (routes.length === 0) throw new Error("Inference not configured: set APEX_INFERENCE_URL or a development model route");
  let lastError: unknown;
  for (let i = 0; i < routes.length; i++) {
    const route = routes[i]!;
    const endpoint = validateRoute(route);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 120000);
    try {
      const response = await fetcher(endpoint, {
        method: "POST", redirect: "error", signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          ...(route.apiKey ? { Authorization: "Bearer " + route.apiKey } : {})
        },
        body: JSON.stringify({
          model: route.model, messages,
          ...(tools?.length ? { tools } : {})
        })
      });
      if (!response.ok) {
        // Never retry credentials, malformed requests or invalid model selection
        // on a different provider. Only load shedding/server failures retry.
        const retryable = [408, 429, 500, 502, 503, 504].includes(response.status);
        throw new InferenceRouteError("Inference " + route.label + " returned HTTP " + response.status, retryable);
      }
      const data = (await response.json()) as { choices?: Array<{ message?: ChatMessage }> };
      const message = data.choices?.[0]?.message;
      if (!message || message.role !== "assistant") {
        throw new InferenceRouteError("Inference " + route.label + " returned malformed chat output", false);
      }
      return { message, route: route.label };
    } catch (error) {
      const retryable = error instanceof InferenceRouteError
        ? error.retryable
        : error instanceof Error && (error.name === "AbortError" || error instanceof TypeError);
      lastError = error;
      if (!retryable || i === routes.length - 1) throw error;
    } finally { clearTimeout(timer); }
  }
  throw lastError ?? new Error("No usable inference route");
}
