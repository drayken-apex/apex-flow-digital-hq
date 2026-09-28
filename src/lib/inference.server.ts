// All web-tier AI calls use the same explicit production provider.
// A local model is optional; ordinary business routes never import this module.
export function inferenceConfig() {
  const base = process.env.APEX_INFERENCE_URL?.trim() || process.env.AI_GATEWAY_URL?.trim();
  const allowLovable = process.env.APEX_ALLOW_LOVABLE_GATEWAY === "true";
  if (!base && !allowLovable) throw new Error("Apex Mind is unavailable: configure APEX_INFERENCE_URL and APEX_INFERENCE_MODEL.");
  const endpoint = base ? `${base.replace(/\/+$/, "").replace(/\/chat\/completions$/, "")}/chat/completions` : "https://ai.gateway.lovable.dev/v1/chat/completions";
  const url = new URL(endpoint);
  if (!["http:", "https:"].includes(url.protocol)) throw new Error("Inference URL must use HTTP or HTTPS");
  const lovable = url.hostname === "ai.gateway.lovable.dev";
  if (lovable && !allowLovable) throw new Error("Lovable inference is disabled; configure an owned inference endpoint.");
  const model = process.env.APEX_INFERENCE_MODEL?.trim();
  if (!lovable && !model) throw new Error("APEX_INFERENCE_MODEL must name a model installed on the inference server.");
  const apiKey = lovable ? process.env.LOVABLE_API_KEY : process.env.APEX_INFERENCE_API_KEY;
  if (lovable && !apiKey) throw new Error("Explicit Lovable fallback requires LOVABLE_API_KEY");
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
