// All web-tier AI calls use the same explicitly configured Yui endpoint.
// Ordinary business routes never choose a provider or model of their own.
export function inferenceConfig() {
  const base = process.env.APEX_INFERENCE_URL?.trim();
  if (!base) {
    throw new Error("Yui is offline: the configured inference endpoint is unavailable. Set APEX_INFERENCE_URL and APEX_INFERENCE_MODEL; no fallback model is used.");
  }
  const endpoint = `${base.replace(/\/+$/, "").replace(/\/chat\/completions$/, "")}/chat/completions`;
  const url = new URL(endpoint);
  if (!["http:", "https:"].includes(url.protocol)) throw new Error("Inference URL must use HTTP or HTTPS");
  const lovable = url.hostname === "ai.gateway.lovable.dev";
  if (lovable) throw new Error("Lovable inference is disabled; configure the Yui inference endpoint.");
  const model = process.env.APEX_INFERENCE_MODEL?.trim();
  if (!model) throw new Error("APEX_INFERENCE_MODEL must name a model installed on the Yui inference server.");
  const apiKey = process.env.APEX_INFERENCE_API_KEY;
  return { endpoint, apiKey, model, lovable };
}

export async function inferenceFetch(body: Record<string, unknown>): Promise<Response> {
  const config = inferenceConfig();
  return fetch(config.endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(config.apiKey ? { Authorization: `Bearer ${config.apiKey}` } : {}) },
    body: JSON.stringify({ ...body, model: config.model || body.model }),
    signal: AbortSignal.timeout(120_000),
  });
}
