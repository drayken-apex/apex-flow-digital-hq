// Service health, stated truthfully.
//
// The five states are the whole point: an unconfigured service is never shown
// as operational, and "migration" is an honest answer while a dependency still
// lives on someone else's infrastructure.

import { databaseHealth } from "./db.js";
import { env } from "./env.js";
import { postgresQueue } from "./queue.js";
import {
  authProvider,
  browserProvider,
  previewProvider,
  embeddingProvider,
  imageGenerationProvider,
  inferenceProvider,
  mailProvider,
  searchProvider,
  storageProvider,
  videoGenerationProvider,
} from "./providers/index.js";
import { NotConfiguredError, type Provider } from "./providers/types.js";

export type ServiceState = "OPERATIONAL" | "DEGRADED" | "UNCONFIGURED" | "FAILED" | "MIGRATION";

export type ServiceHealth = {
  service: string;
  state: ServiceState;
  implementation: string;
  selfHosted: boolean;
  detail: string;
};

/**
 * A reachable dependency that is not ours yet is MIGRATION, not OPERATIONAL —
 * otherwise the dashboard would claim independence we do not have.
 */
function stateFor(ok: boolean, implementation: string, selfHosted: boolean): ServiceState {
  if (implementation === "none") return "UNCONFIGURED";
  if (!ok) return "FAILED";
  return selfHosted ? "OPERATIONAL" : "MIGRATION";
}

async function describe(provider: Provider, label: string): Promise<ServiceHealth> {
  let ok = false;
  let detail = "";
  try {
    const health = await provider.health();
    ok = health.ok;
    detail = health.detail;
  } catch (err) {
    detail = err instanceof NotConfiguredError ? err.message : String(err).slice(0, 300);
  }
  return {
    service: label,
    state: stateFor(ok, provider.implementation, provider.selfHosted),
    implementation: provider.implementation,
    selfHosted: provider.selfHosted,
    detail,
  };
}

export async function serviceHealth(): Promise<{
  tier: string;
  sovereign: boolean;
  services: ServiceHealth[];
}> {
  const db = await databaseHealth();
  const dbHost = env.databaseUrl ? safeHost(env.databaseUrl) : null;
  const dbSelfHosted = Boolean(dbHost && !/supabase\.(co|com)$/i.test(dbHost));
  const queue = postgresQueue();

  const services: ServiceHealth[] = [
    {
      service: "database",
      state: !env.databaseUrl ? "UNCONFIGURED" : !db.ok ? "FAILED" : dbSelfHosted ? "OPERATIONAL" : "MIGRATION",
      implementation: dbHost ? `postgres (${dbHost})` : "none",
      selfHosted: dbSelfHosted,
      detail: db.detail,
    },
    {
      service: "api",
      state: "OPERATIONAL",
      implementation: "apex-core-api",
      selfHosted: true,
      detail: `tier ${env.tier}, up ${Math.round(process.uptime())}s`,
    },
    await describe(authProvider(), "authentication"),
    await describe(queue, "queue"),
    await describe(storageProvider(), "storage"),
    await describe(inferenceProvider(), "inference"),
    await describe(searchProvider(), "search"),
    await describe(mailProvider(), "email"),
    await describe(imageGenerationProvider(), "image_generation"),
    await describe(videoGenerationProvider(), "video_generation"),
    await describe(embeddingProvider(), "embeddings"),
    await describe(previewProvider(), "preview"),
    await describe(browserProvider(), "browser"),
  ];

  // The worker reports through its own heartbeat rather than being assumed up.
  services.push(await workerHealth());

  // Yui is operational only when the pieces she needs are actually usable.
  const need = (name: string) => services.find((s) => s.service === name)?.state;
  const yuiReady = need("database") !== "FAILED" && need("inference") !== "UNCONFIGURED";
  services.push({
    service: "yui",
    state: !yuiReady ? "DEGRADED" : need("inference") === "OPERATIONAL" ? "OPERATIONAL" : "MIGRATION",
    implementation: "yui-runtime (memory, tools, skills, world)",
    selfHosted: true,
    detail: `inference ${need("inference")}, memory via ${need("database")}`,
  });

  return {
    tier: env.tier,
    // Sovereign only when every configured service runs on our own infrastructure.
    sovereign: services.every((s) => s.state === "OPERATIONAL" || s.state === "UNCONFIGURED") &&
      services.filter((s) => s.state === "UNCONFIGURED").length === 0,
    services,
  };
}

async function workerHealth(): Promise<ServiceHealth> {
  try {
    const { query } = await import("./db.js");
    const rows = await query<{ last: string | null; running: string; failed: string }>(
      `select max(updated_at)::text as last,
              count(*) filter (where status = 'running')::text as running,
              count(*) filter (where status = 'failed')::text as failed
         from public.apex_jobs`,
    );
    const last = rows[0]?.last;
    const failed = Number(rows[0]?.failed ?? 0);
    if (!last) return { service: "worker", state: "UNCONFIGURED", implementation: "apex-worker", selfHosted: true, detail: "no jobs processed yet" };
    const ageMinutes = (Date.now() - new Date(last).getTime()) / 60000;
    return {
      service: "worker",
      state: ageMinutes > 30 ? "DEGRADED" : failed > 0 ? "DEGRADED" : "OPERATIONAL",
      implementation: "apex-worker",
      selfHosted: true,
      detail: `last activity ${Math.round(ageMinutes)}m ago, ${failed} failed job(s)`,
    };
  } catch (err) {
    return {
      service: "worker",
      state: "FAILED",
      implementation: "apex-worker",
      selfHosted: true,
      detail: String(err).slice(0, 200),
    };
  }
}

function safeHost(url: string): string | null {
  try {
    return new URL(url).hostname;
  } catch {
    return null;
  }
}


// --- Independence report -----------------------------------------------------
// One truthful answer to "what still depends on someone else's platform?".
// Every row is derived from configuration and live provider state, never from a
// hopeful assumption.

export type DependencyRow = {
  dependency: string;
  required: "NOT REQUIRED" | "STILL REQUIRED" | "UNCONFIGURED";
  implementation: string;
  detail: string;
};

export async function independenceReport(): Promise<{
  at: string;
  sovereign: boolean;
  blockers: string[];
  dependencies: DependencyRow[];
}> {
  const health = await serviceHealth();
  const find = (name: string) => health.services.find((s) => s.service === name);

  const row = (dependency: string, service: string): DependencyRow => {
    const s = find(service);
    if (!s) return { dependency, required: "UNCONFIGURED", implementation: "none", detail: "no such service" };
    const required: DependencyRow["required"] =
      s.state === "UNCONFIGURED" ? "UNCONFIGURED" : s.selfHosted ? "NOT REQUIRED" : "STILL REQUIRED";
    return { dependency, implementation: s.implementation, detail: `${s.state} — ${s.detail}`, required };
  };

  const dependencies: DependencyRow[] = [
    {
      dependency: "Lovable build/deploy agent",
      required: "STILL REQUIRED",
      implementation: "lovable (editor + hosting of the web tier)",
      detail:
        "The web tier is still built and hosted by Lovable. The Apex Core API, Yui runtime and Builder do not use it at runtime.",
    },
    row("Hosted database", "database"),
    row("Hosted authentication", "authentication"),
    row("Hosted inference", "inference"),
    row("Hosted research/search", "search"),
    row("Hosted mail", "email"),
    row("Object storage", "storage"),
    row("Image generation", "image_generation"),
    row("Video generation", "video_generation"),
    row("Embeddings", "embeddings"),
    row("Preview runtime", "preview"),
    row("Browser automation", "browser"),
  ];

  const blockers = dependencies.filter((d) => d.required === "STILL REQUIRED").map((d) => d.dependency);
  return { at: new Date().toISOString(), sovereign: blockers.length === 0, blockers, dependencies };
}
