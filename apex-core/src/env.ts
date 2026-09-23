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

  /** Object storage: MinIO or any S3-compatible service we run. */
  storageEndpoint: opt("APEX_STORAGE_ENDPOINT"),
  storageBucket: opt("APEX_STORAGE_BUCKET"),
  storageRegion: opt("APEX_STORAGE_REGION") ?? "us-east-1",
  storageAccessKey: opt("APEX_STORAGE_ACCESS_KEY"),
  storageSecretKey: opt("APEX_STORAGE_SECRET_KEY"),
  /** Public base URL used to hand out object links; defaults to the endpoint. */
  storagePublicBaseUrl: opt("APEX_STORAGE_PUBLIC_URL"),

  /** Outbound mail: any SMTP server, including one we host. */
  smtpHost: opt("APEX_SMTP_HOST"),
  smtpPort: Number(opt("APEX_SMTP_PORT") ?? 587),
  smtpUser: opt("APEX_SMTP_USER"),
  smtpPassword: opt("APEX_SMTP_PASSWORD"),
  smtpFrom: opt("APEX_MAIL_FROM"),
  smtpSecure: opt("APEX_SMTP_SECURE") === "true",

  /** Worker loop. */
  workerBatchSize: Number(opt("APEX_WORKER_BATCH") ?? 5),
  workerIntervalMs: Number(opt("APEX_WORKER_INTERVAL_MS") ?? 5000),
  workerMaxAttempts: Number(opt("APEX_WORKER_MAX_ATTEMPTS") ?? 5),

  /** Owner identity for owner-only routes (matched against the verified token). */
  ownerEmail: opt("APEX_OWNER_EMAIL"),
} as const;

export function requireDatabaseUrl(): string {
  if (!env.databaseUrl) {
    throw new Error("DATABASE_URL is not configured for the Apex Core API.");
  }
  return env.databaseUrl;
}
