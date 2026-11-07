// Concrete adapters, selected from the environment.
//
// The local/self-hosted option is always preferred when it is configured; the
// hosted gateway is a fallback we intend to delete, not the design centre.

import { env } from "../env.js";
import {
  type AuthProvider,
  type ChatMessage,
  type EmbeddingProvider,
  type ImageAnalysisProvider,
  type ImageGenerationProvider,
  type InferenceProvider,
  type MailProvider,
  type BrowserProvider,
  type PreviewProvider,
  type SearchProvider,
  type SpeechRecognitionProvider,
  type SpeechSynthesisProvider,
  type StorageProvider,
  type VideoGenerationProvider,
  unconfigured,
} from "./types.js";
import { s3StorageProvider } from "./storage-s3.js";
import { smtpMailProvider } from "./mail-smtp.js";
import { routeChat, selectRoutes, validateRoute, type InferenceRoute } from "./inference-router.js";

/**
 * OpenAI-compatible inference.
 *
 * Independence rule: the Lovable gateway is NEVER a silent default. Yui points at
 * her own runtime (or any OpenAI-compatible endpoint) through APEX_INFERENCE_URL.
 * The Lovable gateway is only used when the owner explicitly opts in with
 * APEX_ALLOW_LOVABLE_GATEWAY=true, and it is reported as a transitional
 * dependency. With nothing configured, inference fails honestly and every
 * deterministic Developer tool keeps working.
 */
export function inferenceProvider(): InferenceProvider {
  const primary: InferenceRoute | null = env.inferenceBaseUrl
    ? { label: "general", baseUrl: env.inferenceBaseUrl, model: env.inferenceModel, apiKey: env.inferenceApiKey }
    : env.allowLovableGateway && env.lovableApiKey
      ? { label: "lovable-transitional", baseUrl: "https://ai.gateway.lovable.dev/v1", model: env.inferenceModel, apiKey: env.lovableApiKey }
      : null;
  const development: InferenceRoute | null =
    env.inferenceDevelopmentUrl && env.inferenceDevelopmentModel
      ? { label: "development", baseUrl: env.inferenceDevelopmentUrl, model: env.inferenceDevelopmentModel, apiKey: env.inferenceDevelopmentApiKey }
      : null;
  const fallback: InferenceRoute | null =
    env.inferenceFallbackUrl && env.inferenceFallbackModel
      ? { label: "fallback", baseUrl: env.inferenceFallbackUrl, model: env.inferenceFallbackModel, apiKey: env.inferenceFallbackApiKey }
      : null;
  const localUrl = (url: string) => {
    const hostname = new URL(url).hostname;
    return ["127.0.0.1", "localhost", "[::1]", "host.docker.internal"].includes(hostname);
  };
  const allowedFallback = fallback && (env.inferenceAllowRemoteFallback || localUrl(fallback.baseUrl))
    ? fallback : null;
  const taskRoutes = (task: "general" | "development") =>
    selectRoutes({ general: primary, development, fallback: allowedFallback }, task);
  const configured = taskRoutes("general").length > 0 || taskRoutes("development").length > 0;
  return {
    name: "InferenceProvider",
    implementation: configured ? "multi-provider (" + [primary, development, fallback].filter(Boolean).map((r) => r!.label).join(", ") + ")" : "none",
    // A custom endpoint is not proof of physical self-hosting; this is only a local routing indicator.
    selfHosted: [primary, development, fallback].filter((r): r is InferenceRoute => r !== null)
      .some((r) => /^(http:\/\/)(localhost|127\.0\.0\.1|\[::1\]|host\.docker\.internal)(:|\/)/.test(r.baseUrl)),
    async health() {
      if (!configured) return { ok: false, detail: "No inference route configured. Set APEX_INFERENCE_URL or development model route." };
      try {
        for (const route of [...taskRoutes("general"), ...taskRoutes("development")]) validateRoute(route);
        return { ok: true, detail: "Configuration validated (not a live model health check): " + [primary, development, fallback].filter(Boolean).map((r) => r!.label).join(", ") };
      } catch (err) { return { ok: false, detail: err instanceof Error ? err.message : String(err) }; }
    },
    async chat(messages, options) {
      const task = options?.task ?? "general";
      const routes = taskRoutes(task);
      if (options?.model && routes[0]) {
        routes[0] = { ...routes[0], model: options.model };
      }
      const output = await routeChat(routes, messages, options?.tools);
      return output.message;
    },
  };
}

/** Research. Perplexity today; a self-hosted crawler/index can replace it behind this shape. */
export function searchProvider(): SearchProvider {
  const key = env.perplexityApiKey;
  return {
    name: "SearchProvider",
    implementation: key ? "perplexity" : "none",
    selfHosted: false,
    async health() {
      return key ? { ok: true, detail: "perplexity key present" } : { ok: false, detail: "PERPLEXITY_API_KEY not set" };
    },
    async research(question) {
      if (!key) throw new Error("research is not configured");
      const res = await fetch("https://api.perplexity.ai/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
        body: JSON.stringify({
          model: "sonar",
          messages: [
            { role: "system", content: "Answer factually and briefly. Always ground claims in the cited sources." },
            { role: "user", content: question },
          ],
        }),
      });
      if (!res.ok) throw new Error(`research ${res.status}: ${(await res.text()).slice(0, 200)}`);
      const payload = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
        citations?: string[];
      };
      return {
        answer: payload.choices?.[0]?.message?.content ?? "",
        sources: (payload.citations ?? []).map((url) => ({ url })),
      };
    },
  };
}

/** Auth. Supabase-compatible GoTrue endpoint; any GoTrue-shaped service works. */
export function authProvider(): AuthProvider {
  const issuer = env.authIssuerUrl;
  const key = env.authPublishableKey;
  return {
    name: "AuthProvider",
    implementation: issuer ? `gotrue (${issuer})` : "none",
    selfHosted: Boolean(issuer && !/\.supabase\.co$/.test(new URL(issuer).hostname)),
    async health() {
      return issuer && key ? { ok: true, detail: issuer } : { ok: false, detail: "auth issuer/key not configured" };
    },
    async verify(token) {
      if (!issuer || !key) return null;
      const res = await fetch(`${issuer.replace(/\/+$/, "")}/auth/v1/user`, {
        headers: { apikey: key, Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return null;
      const user = (await res.json()) as { id?: string; email?: string | null };
      return user.id ? { id: user.id, email: user.email ?? null } : null;
    },
  };
}

/** Object storage on our own S3-compatible service (MinIO in the container stack). */
export const storageProvider = (): StorageProvider => s3StorageProvider();
/** Outbound mail over SMTP — our own relay, or any relay we choose. */
export const mailProvider = (): MailProvider => smtpMailProvider();

export const embeddingProvider = (): EmbeddingProvider =>
  unconfigured<EmbeddingProvider>("EmbeddingProvider", "embed(texts) -> number[][]");
export const imageGenerationProvider = (): ImageGenerationProvider =>
  unconfigured<ImageGenerationProvider>("ImageGenerationProvider", "generate({prompt, width, height})");
export const imageAnalysisProvider = (): ImageAnalysisProvider =>
  unconfigured<ImageAnalysisProvider>("ImageAnalysisProvider", "analyze({url, question})");
export const videoGenerationProvider = (): VideoGenerationProvider =>
  unconfigured<VideoGenerationProvider>("VideoGenerationProvider", "generate({prompt, seconds})");
export const speechRecognitionProvider = (): SpeechRecognitionProvider =>
  unconfigured<SpeechRecognitionProvider>("SpeechRecognitionProvider", "transcribe({audio, mimeType})");
export const speechSynthesisProvider = (): SpeechSynthesisProvider =>
  unconfigured<SpeechSynthesisProvider>("SpeechSynthesisProvider", "speak({text, voice})");

/** Isolated preview runtime for a change workspace. No adapter yet — reports UNCONFIGURED. */
export const previewProvider = (): PreviewProvider =>
  unconfigured<PreviewProvider>("PreviewProvider", "start({changeKey, workspacePath}) -> {url}");
/** Headless browser used to test a preview. No adapter yet — reports UNCONFIGURED. */
export const browserProvider = (): BrowserProvider =>
  unconfigured<BrowserProvider>("BrowserProvider", "visit({url, actions}) -> {consoleErrors, networkErrors, screenshotKey}");

export async function providerReport() {
  const list = [inferenceProvider(), searchProvider(), authProvider(), storageProvider(), mailProvider(), imageGenerationProvider(), videoGenerationProvider(), speechRecognitionProvider(), speechSynthesisProvider(), embeddingProvider(), imageAnalysisProvider(), previewProvider(), browserProvider()];
  return Promise.all(
    list.map(async (p) => ({
      provider: p.name,
      implementation: p.implementation,
      selfHosted: p.selfHosted,
      health: await p.health().catch((e) => ({ ok: false, detail: String(e) })),
    })),
  );
}
