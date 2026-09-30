// Controlled development command runner.
//
// The model never supplies a command line. It selects an approved operation, and
// the command for that operation comes from the project registry. Commands run
// without a shell (no pipes, no redirection, no command substitution), only
// inside the change's isolated workspace, with a timeout, captured output, a real
// exit code and an audit record.

import { execFile } from "node:child_process";
import { promises as fs } from "node:fs";
import path from "node:path";

import type { ChangeRecord } from "./changes.js";
import { recordCommandRun } from "./changes.js";
import type { ProjectRecord } from "./projects.js";
import { RepoAccessError } from "./repo.js";

export const OPERATIONS = [
  "install",
  "format",
  "lint",
  "typecheck",
  "test",
  "test_file",
  "build",
  "script",
] as const;
export type Operation = (typeof OPERATIONS)[number];

/** Executables the runner may start. Anything else is refused. */
const ALLOWED_EXECUTABLES = new Set([
  "npm", "npx", "node", "bun", "bunx", "pnpm", "pnpx", "yarn", "tsc", "tsgo", "vitest", "eslint", "prettier", "make",
]);

/** Arguments that would turn an approved command into something else. */
const FORBIDDEN_ARG = /[;&|><`$(){}\n]|\.\.\//;

const MAX_TIMEOUT_MS = 600_000;
const DEFAULT_TIMEOUT_MS = 300_000;
const MAX_OUTPUT = 40_000;

export type CommandOutcome = {
  operation: Operation;
  configured: boolean;
  command: string | null;
  cwd: string | null;
  ok: boolean;
  status: "PASS" | "FAIL" | "NOT_CONFIGURED" | "TIMED_OUT" | "REFUSED";
  exitCode: number | null;
  stdout: string;
  stderr: string;
  startedAt: string;
  finishedAt: string;
  durationMs: number;
  detail?: string;
};

/** Resolves the approved command for an operation, or reports it unconfigured. */
export function configuredCommand(project: ProjectRecord, operation: Operation, extra?: string): string | null {
  const configured = (project.commands ?? {}) as Record<string, string | undefined>;
  // A named script must be configured explicitly; it is never derived.
  if (operation === "script") {
    return extra ? (configured[`script:${extra}`]?.trim() ?? null) : null;
  }
  // Fall back to the older array columns, which hold owner-approved commands too.
  const fromArrays: Record<string, string[] | undefined> = {
    test: project.test_commands,
    build: project.build_commands,
  };
  const base =
    configured[operation]?.trim() ||
    // Running one test file uses the approved test command with that file appended.
    (operation === "test_file" ? (configured["test"]?.trim() ?? project.test_commands?.[0]?.trim()) : undefined) ||
    fromArrays[operation]?.[0]?.trim();
  if (!base) return null;
  return operation === "test_file" && extra ? `${base} ${extra.trim()}` : base;
}

function parseCommand(command: string): { file: string; args: string[] } {
  const parts = command.trim().split(/\s+/);
  const file = parts[0] ?? "";
  const args = parts.slice(1);
  if (!ALLOWED_EXECUTABLES.has(file)) {
    throw new RepoAccessError(`executable not allowed: ${file}`);
  }
  for (const token of [file, ...args]) {
    if (FORBIDDEN_ARG.test(token)) throw new RepoAccessError(`refused command token: ${token}`);
  }
  return { file, args };
}

/**
 * Runs an approved operation in the change's workspace. Always returns an
 * outcome; never throws for an ordinary command failure, and never reports PASS
 * for a non-zero exit code.
 */
export async function runOperation(input: {
  project: ProjectRecord;
  change: ChangeRecord;
  operation: Operation;
  extra?: string;
  timeoutMs?: number;
  actor?: string | null;
}): Promise<CommandOutcome> {
  const { project, change, operation } = input;
  const startedAt = new Date().toISOString();
  const started = Date.now();

  const finish = (partial: Partial<CommandOutcome> & Pick<CommandOutcome, "ok" | "status">): CommandOutcome => {
    const finishedAt = new Date().toISOString();
    return {
      operation,
      configured: partial.configured ?? false,
      command: partial.command ?? null,
      cwd: partial.cwd ?? null,
      exitCode: partial.exitCode ?? null,
      stdout: partial.stdout ?? "",
      stderr: partial.stderr ?? "",
      startedAt,
      finishedAt,
      durationMs: Date.now() - started,
      detail: partial.detail,
      ok: partial.ok,
      status: partial.status,
    };
  };

  if (!OPERATIONS.includes(operation)) {
    return finish({ ok: false, status: "REFUSED", detail: `unknown operation: ${operation}` });
  }
  if (!change.workspace_path) {
    return finish({ ok: false, status: "REFUSED", detail: `change ${change.change_key} has no isolated workspace` });
  }
  const cwd = path.resolve(change.workspace_path);
  if (cwd === path.resolve(project.repository_path)) {
    return finish({ ok: false, status: "REFUSED", detail: "refusing to run commands in the main working tree" });
  }
  const isDir = await fs.stat(cwd).then((s) => s.isDirectory()).catch(() => false);
  if (!isDir) {
    return finish({ ok: false, status: "REFUSED", cwd, detail: "workspace directory does not exist" });
  }

  const command = configuredCommand(project, operation, input.extra);
  if (!command) {
    const outcome = finish({
      ok: false,
      status: "NOT_CONFIGURED",
      configured: false,
      cwd,
      detail: `no approved ${operation} command is configured for ${project.slug}`,
    });
    await recordCommandRun({
      changeId: change.id,
      operation,
      command: `(${operation} not configured)`,
      cwd,
      exitCode: null,
      ok: false,
      notConfigured: true,
      startedAt,
      finishedAt: outcome.finishedAt,
      actor: input.actor ?? null,
    });
    return outcome;
  }

  let parsed: { file: string; args: string[] };
  try {
    parsed = parseCommand(command);
  } catch (err) {
    return finish({
      ok: false,
      status: "REFUSED",
      configured: true,
      command,
      cwd,
      detail: err instanceof Error ? err.message : String(err),
    });
  }

  const timeout = Math.min(Math.max(input.timeoutMs ?? DEFAULT_TIMEOUT_MS, 5_000), MAX_TIMEOUT_MS);
  // Windows cannot execute npm.cmd/npx.cmd through execFile without a shell.
  // Invoke the installed package-manager JS entry point with Node instead.
  if (process.platform === "win32" && (parsed.file === "npm" || parsed.file === "npx")) {
    const cli = path.join(path.dirname(process.execPath), "node_modules", "npm", "bin", `${parsed.file}-cli.js`);
    if (!(await fs.stat(cli).then(s => s.isFile()).catch(() => false))) {
      return finish({ ok: false, status: "REFUSED", configured: true, command, cwd, detail: "Node's npm CLI could not be located" });
    }
    parsed = { file: process.execPath, args: [cli, ...parsed.args] };
  }

  const executed = await new Promise<{ code: number | null; stdout: string; stderr: string; timedOut: boolean }>(
    (resolve) => {
      const child = execFile(
        parsed.file,
        parsed.args,
        {
          cwd,
          timeout,
          maxBuffer: 8_000_000,
          windowsHide: true,
          // No shell, and a deliberately narrow environment: secrets are not
          // handed to development commands.
          env: {
            PATH: process.env["PATH"] ?? "/usr/bin:/bin",
            HOME: process.env["HOME"] ?? cwd,
            NODE_ENV: "test",
            CI: "1",
            ...(process.platform === "win32" ? {
              SystemRoot: process.env["SystemRoot"] ?? "C:\\Windows",
              ComSpec: process.env["ComSpec"] ?? "C:\\Windows\\System32\\cmd.exe",
              TEMP: process.env["TEMP"] ?? cwd,
              TMP: process.env["TMP"] ?? cwd,
              USERPROFILE: cwd,
            } : {}),
          },
        },
        (err, stdout, stderr) => {
          const timedOut = Boolean(err && (err as { killed?: boolean }).killed);
          const code = err ? ((err as { code?: number }).code ?? 1) : 0;
          resolve({
            code: typeof code === "number" ? code : 1,
            stdout: String(stdout).slice(-MAX_OUTPUT),
            stderr: String(stderr).slice(-MAX_OUTPUT),
            timedOut,
          });
        },
      );
      child.on("error", () => {
        /* handled by the callback */
      });
    },
  );

  const ok = executed.code === 0 && !executed.timedOut;
  const outcome = finish({
    ok,
    status: executed.timedOut ? "TIMED_OUT" : ok ? "PASS" : "FAIL",
    configured: true,
    command,
    cwd,
    exitCode: executed.code,
    stdout: executed.stdout,
    stderr: executed.stderr,
  });

  await recordCommandRun({
    changeId: change.id,
    operation,
    command,
    cwd,
    exitCode: executed.code,
    ok,
    timedOut: executed.timedOut,
    stdout: executed.stdout,
    stderr: executed.stderr,
    startedAt,
    finishedAt: outcome.finishedAt,
    actor: input.actor ?? null,
  });

  return outcome;
}

/** Detects the package manager and manifests actually present in a workspace. */
export async function detectToolchain(change: ChangeRecord): Promise<{
  packageManager: string | null;
  manifest: string | null;
  lockfile: string | null;
  evidence: string[];
}> {
  if (!change.workspace_path) throw new RepoAccessError("change has no workspace");
  const cwd = change.workspace_path;
  const present = async (file: string) => Boolean(await fs.stat(path.join(cwd, file)).catch(() => null));
  const evidence: string[] = [];
  let packageManager: string | null = null;
  let lockfile: string | null = null;

  for (const [file, manager] of [
    ["bun.lock", "bun"],
    ["bun.lockb", "bun"],
    ["pnpm-lock.yaml", "pnpm"],
    ["yarn.lock", "yarn"],
    ["package-lock.json", "npm"],
  ] as const) {
    if (await present(file)) {
      evidence.push(`${file} present`);
      packageManager ??= manager;
      lockfile ??= file;
    }
  }
  const manifest = (await present("package.json")) ? "package.json" : null;
  if (manifest) evidence.push("package.json present");
  return { packageManager, manifest, lockfile, evidence };
}
