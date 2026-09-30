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
  const selfHosted = Boolean(env.inferenceBaseUrl);
  const endpoint = selfHosted
    ? `${env.inferenceBaseUrl!.replace(/\/+$/, "")}${
        env.inferenceBaseUrl!.endsWith("/chat/completions") ? "" : "/chat/completions"
      }`
    : "";
  const apiKey = env.inferenceApiKey;

  return {
    name: "InferenceProvider",
    implementation: selfHosted
      ? `openai-compatible (${env.inferenceBaseUrl})`
      : "none",
    selfHosted,
    async health() {
      if (selfHosted && new URL(endpoint).hostname !== "ai.gateway.lovable.dev") return { ok: true, detail: endpoint };
      return {
        ok: false,
        detail:
          "APEX_INFERENCE_URL is not set. Point it at a local or third-party OpenAI-compatible endpoint; deterministic Developer tools work without it.",
      };
    },
    async chat(messages, options) {
      if (!selfHosted || new URL(endpoint).hostname === "ai.gateway.lovable.dev") {
        throw new Error(
          "Owned inference is unavailable: set APEX_INFERENCE_URL. Lovable credits are not used.",
        );
      }
      const body: Record<string, unknown> = {
        model: options?.model ?? env.inferenceModel,
        messages,
        max_tokens: 1200,
        temperature: 0.15,
      };
      if (options?.tools?.length) body["tools"] = options.tools;

      const res = await fetch(endpoint, {
        signal: AbortSignal.timeout(120_000),
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
        },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const detail = await res.text().catch(() => "");
        throw new Error(`inference ${res.status}: ${detail.slice(0, 300)}`);
      }
      const payload = (await res.json()) as { choices?: Array<{ message?: ChatMessage }> };
      return payload.choices?.[0]?.message ?? { role: "assistant", content: "" };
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
        signal: AbortSignal.timeout(60_000),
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
        signal: AbortSignal.timeout(10_000),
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
