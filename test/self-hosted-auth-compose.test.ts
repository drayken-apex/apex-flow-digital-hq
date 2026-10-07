import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { test } from "node:test";

const safeVars: Record<string, string> = {
  POSTGRES_PASSWORD: "test-only-postgres-password",
  MINIO_ROOT_PASSWORD: "test-only-minio-password",
  VITE_SUPABASE_URL: "https://supabase.example.test",
  VITE_SUPABASE_PUBLISHABLE_KEY: "test-only-publishable-key",
  SUPABASE_URL: "https://supabase.example.test",
  SUPABASE_PUBLISHABLE_KEY: "test-only-publishable-key",
  SUPABASE_SERVICE_ROLE_KEY: "test-only-service-role-key",
  SITE_URL: "http://127.0.0.1:3000",
  APEX_SCHEDULER_SECRET: "test-only-scheduler-secret-long-enough",
  SITE_DOMAIN: "example.test",
  AUTH_REHEARSAL_DB_PASSWORD: "test-only-url-safe-password",
  AUTH_REHEARSAL_DB_PORT: "55432",
  AUTH_REHEARSAL_AUTH_PORT: "55999",
  AUTH_REHEARSAL_REST_PORT: "53000",
  AUTH_REHEARSAL_REALTIME_PORT: "54000",
  AUTH_REHEARSAL_JWT_SECRET: "test-only-jwt-secret-at-least-32-characters",
  AUTH_REHEARSAL_JWT_EXPIRY: "3600",
  AUTH_REHEARSAL_SECRET_KEY_BASE: "0123456789012345678901234567890123456789012345678901234567890123",
  AUTH_REHEARSAL_REALTIME_DB_ENC_KEY: "0123456789abcdef",
  AUTH_REHEARSAL_API_EXTERNAL_URL: "http://127.0.0.1:55999/auth/v1",
  AUTH_REHEARSAL_SITE_URL: "http://127.0.0.1:3000",
  AUTH_REHEARSAL_REDIRECT_URLS: "",
};

test("self-hosted Auth compose overlay validates with a sanitized rehearsal environment", () => {
  const temp = mkdtempSync(join(tmpdir(), "apex-auth-compose-"));
  const envFile = join(temp, "rehearsal.env");
  writeFileSync(envFile, Object.entries(safeVars).map(([name, value]) => `${name}=${value}`).join("\n"));
  const base = ["compose", "--env-file", envFile, "-f", "docker-compose.yml", "-f", "docker-compose.self-hosted-auth.yml"];
  const childEnv = {
    PATH: process.env.PATH ?? "",
    HOME: process.env.HOME ?? temp,
    DOCKER_CONFIG: join(temp, "docker-config"),
    COMPOSE_DISABLE_ENV_FILE: "1",
  };
  try {
    const config = execFileSync("docker", [...base, "--profile", "auth-rehearsal", "config", "--format", "json"], {
      cwd: process.cwd(),
      env: childEnv,
      encoding: "utf8",
    });
    const model = JSON.parse(config) as { services: Record<string, { profiles?: string[]; ports?: Array<{ host_ip?: string }> }> };
    for (const service of ["auth-rehearsal-db", "auth-rehearsal-auth", "auth-rehearsal-rest", "auth-rehearsal-realtime"]) {
      assert.deepEqual(model.services[service]?.profiles, ["auth-rehearsal"]);
      assert.ok(model.services[service]?.ports?.every((port) => port.host_ip === "127.0.0.1"));
    }
    assert.equal(model.services["auth-rehearsal-db"].ports?.length, 1);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});
