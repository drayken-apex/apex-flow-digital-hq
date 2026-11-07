// Every value the Apex Core API needs comes from the environment, so the same
// image runs on any machine we own. Nothing here is Lovable-specific: the
// Lovable-hosted values are only one possible set of credentials.

function opt(name: string): string | undefined {
  const v = process.env[name];
  return v && v.length > 0 ? v : undefined;
}

export const env = {
  port: Number(opt("APEX_CORE_PORT") ?? 8787),
  host: opt("APEX_CORE_HOST") ?? "0.0.0.0",
  nodeEnv: opt("NODE_ENV") ?? "development",
  /** Environment tier: development | test | staging | production. */
  tier: (opt("APEX_ENV") ?? "development") as "development" | "test" | "staging" | "production",

  /** Direct Postgres connection. This is what removes the vendor data API from the hot path. */
  databaseUrl: opt("DATABASE_URL"),

  /** Auth provider. Supabase-compatible today, replaceable later. */
  authIssuerUrl: opt("APEX_AUTH_URL") ?? opt("SUPABASE_URL"),
  authPublishableKey: opt("APEX_AUTH_PUBLISHABLE_KEY") ?? opt("SUPABASE_PUBLISHABLE_KEY"),
  /** Explicitly opt in after configuring Google OAuth and allowed callback URLs. */
  googleSigninEnabled: opt("APEX_GOOGLE_SIGNIN_ENABLED") === "true",
  /** SMS sends may cost money; disabled unless the owner opts in. */
  phoneSigninEnabled: opt("APEX_PHONE_SIGNIN_ENABLED") === "true",

  /** Inference. Either an OpenAI-compatible endpoint we run, or a hosted gateway. */
  inferenceBaseUrl: opt("APEX_INFERENCE_URL"),
  inferenceApiKey: opt("APEX_INFERENCE_API_KEY"),
  inferenceModel: opt("APEX_INFERENCE_MODEL") ?? "google/gemini-3.7-flash",
  /** Optional specialist for Builder tasks: OpenAI-compatible, local or HTTPS. */
  inferenceDevelopmentUrl: opt("APEX_INFERENCE_DEVELOPMENT_URL"),
  inferenceDevelopmentModel: opt("APEX_INFERENCE_DEVELOPMENT_MODEL"),
  inferenceDevelopmentApiKey: opt("APEX_INFERENCE_DEVELOPMENT_API_KEY"),
  /** Optional backup model used only after 408/429/5xx or connectivity failures. */
  inferenceFallbackUrl: opt("APEX_INFERENCE_FALLBACK_URL"),
  inferenceFallbackModel: opt("APEX_INFERENCE_FALLBACK_MODEL"),
  inferenceFallbackApiKey: opt("APEX_INFERENCE_FALLBACK_API_KEY"),
  inferenceAllowRemoteFallback: opt("APEX_INFERENCE_ALLOW_REMOTE_FALLBACK") === "true",
  /** Temporary fallback while the local core is not yet running. */
  lovableApiKey: opt("LOVABLE_API_KEY"),

  /** Research. */
  perplexityApiKey: opt("PERPLEXITY_API_KEY"),
  /** Optional local no-key metasearch (JSON endpoint on loopback only). */
  ysaiSearxngUrl: opt("YSAI_SEARXNG_URL"),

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

  /**
   * TEMPORARY bootstrap owner credential. Lets the owner authorize Builder work
   * when no independent identity system is running yet. Server-side only: it is
   * read here, compared in constant time in http.ts, and never returned by any
   * endpoint or written to a log. Replaced by the full identity system Yui
   * builds (see docs/YUI_BACKLOG.md, task 1).
   */
  ownerBootstrapToken: opt("APEX_OWNER_BOOTSTRAP_TOKEN"),
  allowLovableGateway: (process.env["APEX_ALLOW_LOVABLE_GATEWAY"] ?? "").toLowerCase() === "true",

  /** Browser origins allowed to call this API. Comma-separated; empty = same-origin only. */
  allowedOrigins: (opt("APEX_ALLOWED_ORIGINS") ?? "").split(",").map((o) => o.trim()).filter(Boolean),

  /**
   * Repository this Apex Core instance may develop. Set to the absolute path on
   * the machine where Apex Core runs; nothing is guessed when it is unset.
   */
  projectPath: opt("APEX_PROJECT_PATH"),
  projectSlug: opt("APEX_PROJECT_SLUG") ?? "apex-flow-solutions",
  projectName: opt("APEX_PROJECT_NAME") ?? "Apex Flow Solutions",
  projectBranch: opt("APEX_PROJECT_BRANCH") ?? "main",
  projectWritePaths: (opt("APEX_PROJECT_WRITE_PATHS") ?? "src,apex-core/src,apex-core/test,apex-core/sql,docs")
    .split(",").map((p) => p.trim()).filter(Boolean),
  projectProtectedPaths: (
    opt("APEX_PROJECT_PROTECTED_PATHS") ??
    ".env,.env.local,.env.production,.env.example,src/integrations,supabase/config.toml,node_modules,.git,deploy,docker-compose.yml"
  ).split(",").map((p) => p.trim()).filter(Boolean),
  projectCommands: {
    install: opt("APEX_PROJECT_CMD_INSTALL"),
    test: opt("APEX_PROJECT_CMD_TEST"),
    typecheck: opt("APEX_PROJECT_CMD_TYPECHECK"),
    lint: opt("APEX_PROJECT_CMD_LINT"),
    build: opt("APEX_PROJECT_CMD_BUILD"),
  },
} as const;

export function requireDatabaseUrl(): string {
  if (!env.databaseUrl) {
    throw new Error("DATABASE_URL is not configured for the Apex Core API.");
  }
  return env.databaseUrl;
}
