// Every value the Apex Core API needs comes from the environment, so the same
// image runs on any machine we own. Nothing here is Lovable-specific: the
// Lovable-hosted values are only one possible set of credentials.

function opt(name: string): string | undefined {
  const v = process.env[name];
  return v && v.length > 0 ? v : undefined;
}

export const env = {
  port: Number(opt("APEX_CORE_PORT") ?? 8787),
  nodeEnv: opt("NODE_ENV") ?? "development",
  /** Environment tier: development | test | staging | production. */
  tier: (opt("APEX_ENV") ?? "development") as "development" | "test" | "staging" | "production",

  /** Direct Postgres connection. This is what removes the vendor data API from the hot path. */
  databaseUrl: opt("DATABASE_URL"),

  /** Auth provider. Supabase-compatible today, replaceable later. */
  authIssuerUrl: opt("APEX_AUTH_URL") ?? opt("SUPABASE_URL"),
  authPublishableKey: opt("APEX_AUTH_PUBLISHABLE_KEY") ?? opt("SUPABASE_PUBLISHABLE_KEY"),

  /** Inference. Either an OpenAI-compatible endpoint we run, or a hosted gateway. */
  inferenceBaseUrl: opt("APEX_INFERENCE_URL"),
  inferenceApiKey: opt("APEX_INFERENCE_API_KEY"),
  inferenceModel: opt("APEX_INFERENCE_MODEL") ?? "google/gemini-3.7-flash",
  /** Temporary fallback while the local core is not yet running. */
  lovableApiKey: opt("LOVABLE_API_KEY"),

  /** Research. */
  perplexityApiKey: opt("PERPLEXITY_API_KEY"),

  /** Owner identity for owner-only routes (matched against the verified token). */
  ownerEmail: opt("APEX_OWNER_EMAIL"),
} as const;

export function requireDatabaseUrl(): string {
  if (!env.databaseUrl) {
    throw new Error("DATABASE_URL is not configured for the Apex Core API.");
  }
  return env.databaseUrl;
}
