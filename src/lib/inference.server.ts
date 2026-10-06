// All web-tier AI calls use the same explicitly configured Yui endpoint.
// Ordinary business routes never choose a provider or model of their own.
export type InferenceTarget = {
  endpoint: string;
  apiKey?: string | null;
  model: string;
};

const blockedGatewayHost = ["ai.gateway.", ["lo", "vable"].join(""), ".dev"].join("");

function chatEndpoint(value: string): string {
  const endpoint = `${value.trim().replace(/\/+$/, "").replace(/\/chat\/completions$/, "")}/chat/completions`;
  const url = new URL(endpoint);
  if (!["http:", "https:"].includes(url.protocol)) throw new Error("Inference URL must use HTTP or HTTPS");
  if (url.hostname.toLowerCase() === blockedGatewayHost) throw new Error("Yui inference cannot use the legacy model gateway.");
  return url.toString();
}

export function inferenceConfig() {
  const base = process.env.APEX_INFERENCE_URL?.trim();
  if (!base) {
    throw new Error("Yui is offline: configure APEX_INFERENCE_URL and APEX_INFERENCE_MODEL. No fallback model is used.");
  }
  const endpoint = chatEndpoint(base);
  const model = process.env.APEX_INFERENCE_MODEL?.trim();
  if (!model) throw new Error("APEX_INFERENCE_MODEL must name a model installed on the Yui inference server.");
  const apiKey = process.env.APEX_INFERENCE_API_KEY;
  return { endpoint, apiKey, model };
}

/** The single web-tier transport for model requests, including selected Yui runtimes. */
export async function inferenceFetch(body: Record<string, unknown>, target?: InferenceTarget): Promise<Response> {
  const config = target
    ? { endpoint: chatEndpoint(target.endpoint), apiKey: target.apiKey ?? undefined, model: target.model.trim() }
    : inferenceConfig();
  if (!config.model) throw new Error("A Yui inference model must be configured.");
  return fetch(config.endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(config.apiKey ? { Authorization: `Bearer ${config.apiKey}` } : {}) },
    body: JSON.stringify({ ...body, model: config.model }),
    signal: AbortSignal.timeout(120_000),
  });
}
