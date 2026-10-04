// All web-tier AI calls use one explicitly configured Yui inference endpoint.
// Ordinary business routes never select a provider or model of their own.
export function inferenceConfig() {
  const base = process.env.APEX_INFERENCE_URL?.trim();
  if (!base) {
    throw new Error("Yui is offline: configure the owned APEX_INFERENCE_URL and APEX_INFERENCE_MODEL. No fallback model is used.");
  }
  const endpoint = `${base.replace(/\/+$/, "").replace(/\/chat\/completions$/, "")}/chat/completions`;
  const url = new URL(endpoint);
  if (!["http:", "https:"].includes(url.protocol)) throw new Error("Inference URL must use HTTP or HTTPS");
  if (url.hostname === "ai.gateway.lovable.dev") {
    throw new Error("Lovable inference is disabled; configure the Yui inference endpoint.");
  }

  const model = process.env.APEX_INFERENCE_MODEL?.trim();
  if (!model) {
    throw new Error("Yui is offline: APEX_INFERENCE_MODEL must name a model installed on the Yui inference server.");
  }
  const apiKey = process.env.APEX_INFERENCE_API_KEY?.trim() || undefined;
  const accessClientId = process.env.CF_ACCESS_CLIENT_ID?.trim() || undefined;
  const accessClientSecret = process.env.CF_ACCESS_CLIENT_SECRET?.trim() || undefined;
  const accessHostname = process.env.CF_ACCESS_HOSTNAME?.trim().toLowerCase() || undefined;
  if (Boolean(accessClientId) !== Boolean(accessClientSecret)) {
    throw new Error("Configure both CF_ACCESS_CLIENT_ID and CF_ACCESS_CLIENT_SECRET for the protected Yui tunnel.");
  }
  if (accessClientId && (!accessHostname || url.protocol !== "https:" || url.hostname.toLowerCase() !== accessHostname)) {
    throw new Error("CF_ACCESS_HOSTNAME must match the HTTPS Yui endpoint before Access credentials can be sent.");
  }
  return { endpoint, apiKey, model, accessClientId, accessClientSecret };
}

export async function inferenceFetch(body: Record<string, unknown>): Promise<Response> {
  const config = inferenceConfig();
  try {
    return await fetch(config.endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(config.apiKey ? { Authorization: `Bearer ${config.apiKey}` } : {}),
        ...(config.accessClientId && config.accessClientSecret
          ? {
              "CF-Access-Client-Id": config.accessClientId,
              "CF-Access-Client-Secret": config.accessClientSecret,
            }
          : {}),
      },
      body: JSON.stringify({ ...body, model: config.model }),
      signal: AbortSignal.timeout(120_000),
    });
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    throw new Error(`Yui is offline: the configured inference endpoint could not be reached. ${detail.slice(0, 160)}`);
  }
}
