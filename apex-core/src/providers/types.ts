// Provider abstractions.
//
// Rule: no route, worker or Yui skill talks to a vendor SDK directly. They talk
// to these interfaces. Swapping a provider is then an adapter change with no
// callers to rewrite — which is what stops us trading one lock-in for another.

export type ProviderHealth = { ok: boolean; detail: string };

export interface Provider {
  readonly name: string;
  /** Human label for the concrete implementation currently in use. */
  readonly implementation: string;
  /** True when this implementation runs on infrastructure we control. */
  readonly selfHosted: boolean;
  health(): Promise<ProviderHealth>;
}

export type ChatMessage = {
  role: "system" | "user" | "assistant" | "tool";
  content: string | null;
  tool_calls?: Array<{ id: string; type: "function"; function: { name: string; arguments: string } }>;
  tool_call_id?: string;
};

export interface InferenceProvider extends Provider {
  chat(
    messages: ChatMessage[],
    options?: { model?: string; tools?: Array<{ type: "function"; function: Record<string, unknown> }> },
  ): Promise<ChatMessage>;
}

export type ResearchResult = {
  answer: string;
  sources: Array<{ title?: string; url: string }>;
};

export interface SearchProvider extends Provider {
  research(question: string): Promise<ResearchResult>;
}

export interface AuthProvider extends Provider {
  /** Verifies a bearer token and returns the caller, or null when invalid. */
  verify(token: string): Promise<{ id: string; email: string | null } | null>;
}

// --- Interfaces declared now, adapters deliberately not faked. -------------
// Each of these has a defined contract so callers can be written against it,
// and an explicit "not configured" adapter so nothing silently pretends.

export interface StorageProvider extends Provider {
  put(key: string, body: Uint8Array, contentType: string): Promise<{ url: string }>;
  signedUrl(key: string, expiresInSeconds: number): Promise<string>;
}

export interface EmbeddingProvider extends Provider {
  embed(texts: string[]): Promise<number[][]>;
}

export interface MailProvider extends Provider {
  send(input: { to: string; subject: string; html: string; from?: string }): Promise<{ id: string }>;
}

export interface ImageGenerationProvider extends Provider {
  generate(input: { prompt: string; width?: number; height?: number }): Promise<{ url: string }>;
}

export interface ImageAnalysisProvider extends Provider {
  analyze(input: { url: string; question: string }): Promise<{ answer: string }>;
}

export interface VideoGenerationProvider extends Provider {
  generate(input: { prompt: string; seconds?: number }): Promise<{ jobId: string }>;
}

export interface SpeechRecognitionProvider extends Provider {
  transcribe(input: { audio: Uint8Array; mimeType: string }): Promise<{ text: string }>;
}

export interface SpeechSynthesisProvider extends Provider {
  speak(input: { text: string; voice?: string }): Promise<{ audio: Uint8Array; mimeType: string }>;
}

export interface QueueProvider extends Provider {
  enqueue(kind: string, payload: unknown, runAt?: Date): Promise<{ id: string }>;
  claim(kind: string, limit: number): Promise<Array<{ id: string; payload: unknown; leaseToken: string }>>;
  complete(id: string, result: unknown, leaseToken: string): Promise<void>;
  renew(id: string, leaseToken: string): Promise<boolean>;
  fail(id: string, error: string, leaseToken: string): Promise<void>;
}

export class NotConfiguredError extends Error {
  readonly providerName: string;
  constructor(providerName: string, detail = "no adapter configured") {
    super(`${providerName}: ${detail}`);
    this.providerName = providerName;
  }
}

/** Builds a provider stub that reports honestly instead of faking work. */
export function unconfigured<T extends Provider>(name: string, contract: string): T {
  const base: Provider = {
    name,
    implementation: "none",
    selfHosted: false,
    async health() {
      return { ok: false, detail: `not configured (contract: ${contract})` };
    },
  };
  return new Proxy(base, {
    get(target, prop, receiver) {
      if (prop in target) return Reflect.get(target, prop, receiver);
      return () => {
        throw new NotConfiguredError(name);
      };
    },
  }) as T;
}

// --- Preview and browser surfaces -------------------------------------------
// Declared as contracts now so the Developer Console has a real boundary to
// talk to. Until an adapter exists these report "none" / UNCONFIGURED; the
// console shows that state rather than pretending a preview or browser exists.

export interface PreviewProvider extends Provider {
  /** Starts an isolated preview for a change workspace and returns its URL. */
  start(input: { changeKey: string; workspacePath: string }): Promise<{ url: string; sessionId: string }>;
  stop(sessionId: string): Promise<void>;
  status(sessionId: string): Promise<{ running: boolean; url: string | null; detail: string }>;
}

export interface BrowserProvider extends Provider {
  /** Opens a URL, returns observable page facts: console errors, network errors, screenshot key. */
  visit(input: { url: string; actions?: string[] }): Promise<{
    url: string;
    title: string;
    consoleErrors: string[];
    networkErrors: string[];
    screenshotKey: string | null;
  }>;
}
