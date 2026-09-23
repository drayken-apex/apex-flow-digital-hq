// Isolated git workspaces.
//
// Yui never edits the main working tree. Each change gets its own branch and its
// own git worktree, created from a recorded base commit, so the original state
// can always be inspected, diffed, discarded and restored.

import { execFile } from "node:child_process";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";

import type { ChangeRecord } from "./changes.js";
import type { ProjectRecord } from "./projects.js";
import { RepoAccessError } from "./repo.js";

const run = promisify(execFile);

/** Branches that may never be deleted or checked out for editing. */
export const ALWAYS_PROTECTED_BRANCHES = ["main", "master", "production", "prod", "release", "HEAD"];

export function workspaceRoot(): string {
  return process.env["APEX_WORKSPACE_ROOT"] ?? path.join(os.tmpdir(), "yui-workspaces");
}

async function git(cwd: string, args: string[], timeoutMs = 60_000): Promise<string> {
  const { stdout } = await run("git", ["-C", cwd, ...args], { timeout: timeoutMs, maxBuffer: 8_000_000 });
  return stdout;
}

/**
 * Some git commands report "there is a difference" with a non-zero exit code.
 * That is data, not an error, so those calls use this tolerant variant.
 */
async function gitAllowDiff(cwd: string, args: string[], timeoutMs = 60_000): Promise<string> {
  try {
    return await git(cwd, args, timeoutMs);
  } catch (err) {
    const stdout = (err as { stdout?: string }).stdout;
    if (typeof stdout === "string") return stdout;
    throw err;
  }
}

export function branchNameFor(change: ChangeRecord): string {
  const slug = change.request_text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40)
    .replace(/-$/, "");
  return `yui/${change.change_key}${slug ? `-${slug}` : ""}`;
}

export function isProtectedBranch(project: ProjectRecord, branch: string): boolean {
  const name = branch.trim().toLowerCase();
  if (!name) return true;
  if (ALWAYS_PROTECTED_BRANCHES.includes(name)) return true;
  if (name === (project.default_branch ?? "main").toLowerCase()) return true;
  return !name.startsWith("yui/");
}

export type WorkspaceInfo = {
  branch: string;
  worktreePath: string;
  baseCommit: string;
  created: boolean;
  detail?: string;
};

/**
 * Creates the branch and worktree for a change. If any step fails, nothing is
 * reported as created — the caller marks the change FAILED instead of leaving a
 * half-built workspace looking usable.
 */
export async function createWorkspace(project: ProjectRecord, change: ChangeRecord): Promise<WorkspaceInfo> {
  const repo = path.resolve(project.repository_path);
  const baseCommit = (await git(repo, ["rev-parse", "HEAD"])).trim();
  const branch = branchNameFor(change);
  const target = path.join(workspaceRoot(), change.change_key);

  await fs.mkdir(workspaceRoot(), { recursive: true });

  // Reuse an existing worktree for the same change rather than duplicating it.
  const existing = await listWorktrees(project);
  const already = existing.find((w) => path.resolve(w.path) === path.resolve(target));
  if (already) {
    return { branch: already.branch ?? branch, worktreePath: target, baseCommit, created: false, detail: "worktree already existed" };
  }

  const branchExists = await git(repo, ["branch", "--list", branch]).then((o) => o.trim().length > 0).catch(() => false);
  const args = branchExists
    ? ["worktree", "add", target, branch]
    : ["worktree", "add", "-b", branch, target, baseCommit];
  await git(repo, args, 120_000);

  const stat = await fs.stat(target).catch(() => null);
  if (!stat?.isDirectory()) {
    throw new RepoAccessError("worktree directory was not created");
  }
  return { branch, worktreePath: target, baseCommit, created: true };
}

export type WorktreeEntry = { path: string; branch: string | null; head: string | null };

export async function listWorktrees(project: ProjectRecord): Promise<WorktreeEntry[]> {
  const out = await git(path.resolve(project.repository_path), ["worktree", "list", "--porcelain"]).catch(() => "");
  const entries: WorktreeEntry[] = [];
  let current: WorktreeEntry | null = null;
  for (const line of out.split("\n")) {
    if (line.startsWith("worktree ")) {
      if (current) entries.push(current);
      current = { path: line.slice(9).trim(), branch: null, head: null };
    } else if (line.startsWith("HEAD ") && current) {
      current.head = line.slice(5).trim();
    } else if (line.startsWith("branch ") && current) {
      current.branch = line.slice(7).trim().replace(/^refs\/heads\//, "");
    }
  }
  if (current) entries.push(current);
  return entries;
}

/** A project view whose repository root is the isolated worktree. */
export function workspaceProject(project: ProjectRecord, change: ChangeRecord): ProjectRecord {
  if (!change.workspace_path) throw new RepoAccessError(`change ${change.change_key} has no workspace`);
  return { ...project, repository_path: change.workspace_path };
}

export type DiffSummary = {
  baseCommit: string;
  branch: string;
  filesChanged: string[];
  filesCreated: string[];
  filesDeleted: string[];
  additions: number;
  deletions: number;
  perFile: Array<{ path: string; status: string; additions: number; deletions: number }>;
  dependencyManifestsTouched: string[];
  databaseMigrationsTouched: string[];
  configurationTouched: string[];
  patch: string;
  patchTruncated: boolean;
};

const MAX_PATCH_BYTES = 200_000;

/** Review information is generated from the real git diff, never from memory. */
export async function diffWorkspace(change: ChangeRecord): Promise<DiffSummary> {
  if (!change.workspace_path || !change.base_commit) {
    throw new RepoAccessError(`change ${change.change_key} has no workspace to diff`);
  }
  const cwd = change.workspace_path;
  // The git index is never touched: tracked changes are read straight from the
  // working tree against the recorded base commit, and brand-new files are
  // diffed against /dev/null. Nothing is staged and nothing is committed.
  const nameStatus = await gitAllowDiff(cwd, ["diff", "--name-status", change.base_commit]);
  const numstat = await gitAllowDiff(cwd, ["diff", "--numstat", change.base_commit]);
  let patchRaw = await gitAllowDiff(cwd, ["diff", change.base_commit]);

  const untracked = (await git(cwd, ["ls-files", "--others", "--exclude-standard"]))
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  const untrackedNumstat: string[] = [];
  for (const file of untracked) {
    const stat = await gitAllowDiff(cwd, ["diff", "--no-index", "--numstat", "/dev/null", file]);
    // git reports the new-file path as the second column here.
    const added = stat.split("\t")[0];
    untrackedNumstat.push(`${added === "-" || !added ? "0" : added}\t0\t${file}`);
    patchRaw += await gitAllowDiff(cwd, ["diff", "--no-index", "/dev/null", file]);
  }

  const statusByPath = new Map<string, string>();
  for (const line of nameStatus.split("\n").filter(Boolean)) {
    const [status, ...rest] = line.split("\t");
    const file = rest[rest.length - 1];
    if (status && file) statusByPath.set(file, status[0]!);
  }
  // Untracked files are additions by definition.
  for (const file of untracked) statusByPath.set(file, "A");

  const perFile: DiffSummary["perFile"] = [];
  let additions = 0;
  let deletions = 0;
  for (const line of [...numstat.split("\n"), ...untrackedNumstat].filter(Boolean)) {
    const [add, del, file] = line.split("\t");
    if (!file) continue;
    const a = add === "-" ? 0 : Number(add ?? 0);
    const d = del === "-" ? 0 : Number(del ?? 0);
    additions += a;
    deletions += d;
    perFile.push({ path: file, status: statusByPath.get(file) ?? "M", additions: a, deletions: d });
  }

  const filesCreated = perFile.filter((f) => f.status === "A").map((f) => f.path);
  const filesDeleted = perFile.filter((f) => f.status === "D").map((f) => f.path);
  const filesChanged = perFile.filter((f) => f.status !== "A" && f.status !== "D").map((f) => f.path);

  const all = perFile.map((f) => f.path);
  return {
    baseCommit: change.base_commit,
    branch: change.branch ?? "(unknown)",
    filesChanged,
    filesCreated,
    filesDeleted,
    additions,
    deletions,
    perFile,
    dependencyManifestsTouched: all.filter((p) =>
      /(^|\/)(package\.json|package-lock\.json|bun\.lock|bun\.lockb|pnpm-lock\.yaml|yarn\.lock|requirements\.txt|Cargo\.toml|go\.mod)$/.test(p),
    ),
    databaseMigrationsTouched: all.filter((p) => /migrations?\//.test(p) || p.endsWith(".sql")),
    configurationTouched: all.filter((p) =>
      /(^|\/)(tsconfig.*\.json|vite\.config\.[cm]?ts|eslint\.config\.[cm]?js|Dockerfile|docker-compose\.ya?ml|Caddyfile)$/.test(p),
    ),
    patch: patchRaw.slice(0, MAX_PATCH_BYTES),
    patchTruncated: patchRaw.length > MAX_PATCH_BYTES,
  };
}

/**
 * Removes the worktree and, optionally, the change branch. Refuses protected
 * branches, the main working tree and any worktree that is not this change's.
 */
export async function discardWorkspace(
  project: ProjectRecord,
  change: ChangeRecord,
  opts: { deleteBranch?: boolean } = {},
): Promise<{ worktreeRemoved: boolean; branchDeleted: boolean; detail: string }> {
  const repo = path.resolve(project.repository_path);
  const target = change.workspace_path ? path.resolve(change.workspace_path) : null;
  if (!target) return { worktreeRemoved: false, branchDeleted: false, detail: "change has no workspace" };
  if (target === repo) throw new RepoAccessError("refusing to remove the main working tree");
  if (!target.startsWith(path.resolve(workspaceRoot()) + path.sep)) {
    throw new RepoAccessError("refusing to remove a worktree outside the workspace root");
  }

  let worktreeRemoved = false;
  try {
    await git(repo, ["worktree", "remove", "--force", target], 60_000);
    worktreeRemoved = true;
  } catch (err) {
    await git(repo, ["worktree", "prune"]).catch(() => "");
    const stillThere = await fs.stat(target).then(() => true).catch(() => false);
    if (stillThere) {
      return { worktreeRemoved: false, branchDeleted: false, detail: `worktree removal failed: ${String(err).slice(0, 200)}` };
    }
    worktreeRemoved = true;
  }

  let branchDeleted = false;
  if (opts.deleteBranch && change.branch) {
    if (isProtectedBranch(project, change.branch)) {
      throw new RepoAccessError(`refusing to delete protected branch ${change.branch}`);
    }
    await git(repo, ["branch", "-D", change.branch], 60_000);
    branchDeleted = true;
  }
  return { worktreeRemoved, branchDeleted, detail: "workspace discarded" };
}

/**
 * Restart recovery: reports the real state of a change's workspace so work can
 * resume from the last safe point instead of repeating destructive steps.
 */
export async function inspectWorkspace(
  project: ProjectRecord,
  change: ChangeRecord,
): Promise<{
  changeKey: string;
  status: string;
  branch: string | null;
  baseCommit: string | null;
  worktreeExists: boolean;
  branchExists: boolean;
  worktreeRegistered: boolean;
  uncommittedFiles: string[];
  lastSafeStep: string | null;
  resumeFrom: string;
}> {
  const repo = path.resolve(project.repository_path);
  const worktreeExists = change.workspace_path
    ? await fs.stat(change.workspace_path).then((s) => s.isDirectory()).catch(() => false)
    : false;
  const branchExists = change.branch
    ? await git(repo, ["branch", "--list", change.branch]).then((o) => o.trim().length > 0).catch(() => false)
    : false;
  const registered = (await listWorktrees(project)).some(
    (w) => change.workspace_path && path.resolve(w.path) === path.resolve(change.workspace_path),
  );
  const uncommittedFiles = worktreeExists
    ? (await git(change.workspace_path!, ["status", "--porcelain"]).catch(() => ""))
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean)
        .slice(0, 200)
    : [];

  const resumeFrom = !change.branch
    ? "create_workspace"
    : !worktreeExists
      ? "workspace_missing_recreate_required"
      : change.status === "READY_FOR_REVIEW"
        ? "awaiting_owner_approval"
        : uncommittedFiles.length
          ? "edits_present_run_checks"
          : "workspace_clean_resume_editing";

  return {
    changeKey: change.change_key,
    status: change.status,
    branch: change.branch,
    baseCommit: change.base_commit,
    worktreeExists,
    branchExists,
    worktreeRegistered: registered,
    uncommittedFiles,
    lastSafeStep: change.last_safe_step,
    resumeFrom,
  };
}
