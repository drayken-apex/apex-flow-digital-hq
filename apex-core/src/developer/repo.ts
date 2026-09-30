// Repository intelligence — read-only.
//
// Every function here is scoped to a registered project's repository_path.
// There is no shell access: git is invoked with a fixed argument allowlist,
// and file reads are resolved and then re-checked to be inside the repository
// so symlinks and ".." cannot escape it. protected_paths are refused even for
// reading, because secrets usually live there.

import { execFile } from "node:child_process";
import { promises as fs } from "node:fs";
import { existsSync, realpathSync } from "node:fs";
import path from "node:path";
import { promisify } from "node:util";

import type { ProjectRecord } from "./projects.js";

const run = promisify(execFile);

const MAX_FILE_BYTES = 400_000;
const MAX_SEARCH_MATCHES = 200;
const SKIP_DIRS = new Set([
  ".git",
  "node_modules",
  "dist",
  "build",
  ".next",
  ".output",
  ".turbo",
  "coverage",
  ".cache",
  ".vite",
]);
const TEXT_EXT = new Set([
  ".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".json", ".md", ".mdx", ".css", ".scss",
  ".html", ".sql", ".yml", ".yaml", ".toml", ".txt", ".sh", ".env.example", ".py", ".go", ".rs",
]);

export class RepoAccessError extends Error {}

/** Resolves a repository-relative path, or throws. Never returns an outside path. */
export function resolveInside(project: ProjectRecord, relative: string): string {
  const root = path.resolve(project.repository_path);
  const target = path.resolve(root, relative || ".");
  const normalized = (value: string) => process.platform === "win32" ? value.toLowerCase() : value;
  const inside = (base: string, value: string) => normalized(value) === normalized(base) || normalized(value).startsWith(normalized(base) + path.sep);
  if (!inside(root, target)) {
    throw new RepoAccessError(`path escapes the repository: ${relative}`);
  }
  let ancestor = target;
  while (!existsSync(ancestor) && ancestor !== path.dirname(ancestor)) ancestor = path.dirname(ancestor);
  const realRoot = existsSync(root) ? realpathSync(root) : root;
  const realTarget = existsSync(root) ? path.resolve(realpathSync(ancestor), path.relative(ancestor, target)) : target;
  if (!inside(realRoot, realTarget)) throw new RepoAccessError("path escapes the repository through a link");
  for (const rel of [path.relative(root, target), path.relative(realRoot, realTarget)]) {
    const parts = rel.toLowerCase().split(/[\\/]/);
    if (parts.some(p => p === ".git" || (p.startsWith(".env") && p !== ".env.example"))) {
      throw new RepoAccessError("path is protected: repository metadata or environment secrets");
    }
    for (const guarded of project.protected_paths ?? []) {
      const g = normalized(path.normalize(guarded).replace(/[\\/]+$/, ""));
      if (normalized(rel) === g || normalized(rel).startsWith(g + path.sep)) {
        throw new RepoAccessError(`path is protected for this project: ${guarded}`);
      }
    }
  }
  return target;
}

export function isWritable(project: ProjectRecord, relative: string): boolean {
  const rel = path.relative(path.resolve(project.repository_path), resolveInside(project, relative));
  return (project.allowed_write_paths ?? []).some((allowed) => {
    const a = path.normalize(allowed).replace(/[\\/]+$/, "");
    return process.platform === "win32" ? rel.toLowerCase() === a.toLowerCase() || rel.toLowerCase().startsWith(a.toLowerCase() + path.sep) : rel === a || rel.startsWith(a + path.sep);
  });
}

async function git(project: ProjectRecord, args: string[]): Promise<string> {
  const { stdout } = await run("git", ["-C", path.resolve(project.repository_path), ...args], {
    timeout: 20_000,
    maxBuffer: 4_000_000,
  });
  return stdout;
}

export type RepoStatus = {
  reachable: boolean;
  isGitRepository: boolean;
  branch?: string;
  head?: string;
  dirtyFiles?: string[];
  remote?: string | null;
  detail?: string;
};

export async function repoStatus(project: ProjectRecord): Promise<RepoStatus> {
  try {
    await fs.access(path.resolve(project.repository_path));
  } catch {
    return { reachable: false, isGitRepository: false, detail: "repository_path does not exist on this machine" };
  }
  try {
    const branch = (await git(project, ["rev-parse", "--abbrev-ref", "HEAD"])).trim();
    const head = (await git(project, ["rev-parse", "HEAD"])).trim();
    const porcelain = await git(project, ["status", "--porcelain"]);
    const dirtyFiles = porcelain
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, 200);
    let remote = project.git_remote;
    try { remote = (await git(project, ["remote", "get-url", "origin"])).trim() || remote; } catch { /* No origin configured. */ }
    return { reachable: true, isGitRepository: true, branch, head, dirtyFiles, remote };
  } catch (err) {
    return {
      reachable: true,
      isGitRepository: false,
      detail: `git unavailable or not a repository: ${String(err).slice(0, 200)}`,
    };
  }
}

export type TreeEntry = { path: string; type: "file" | "directory"; bytes?: number };

export async function repoTree(
  project: ProjectRecord,
  relative = ".",
  depth = 2,
): Promise<{ root: string; entries: TreeEntry[]; truncated: boolean }> {
  const start = resolveInside(project, relative);
  const root = path.resolve(project.repository_path);
  const entries: TreeEntry[] = [];
  let truncated = false;

  async function walk(dir: string, level: number) {
    if (level > Math.min(depth, 6) || entries.length >= 1000) {
      if (entries.length >= 1000) truncated = true;
      return;
    }
    const dirents = await fs.readdir(dir, { withFileTypes: true });
    for (const d of dirents.sort((a, b) => a.name.localeCompare(b.name))) {
      if (SKIP_DIRS.has(d.name)) continue;
      const abs = path.join(dir, d.name);
      let rel: string;
      try {
        rel = path.relative(root, resolveInside(project, path.relative(root, abs)));
      } catch {
        continue; // protected or escaping — omitted, not silently renamed
      }
      if (d.isDirectory()) {
        entries.push({ path: rel, type: "directory" });
        await walk(abs, level + 1);
      } else if (d.isFile()) {
        const stat = await fs.stat(abs).catch(() => null);
        entries.push({ path: rel, type: "file", bytes: stat?.size });
      }
    }
  }

  await walk(start, 1);
  return { root: path.relative(root, start) || ".", entries, truncated };
}

export async function repoReadFile(
  project: ProjectRecord,
  relative: string,
): Promise<{ path: string; bytes: number; lines: number; content: string; truncated: boolean }> {
  const abs = resolveInside(project, relative);
  const stat = await fs.stat(abs);
  if (!stat.isFile()) throw new RepoAccessError(`${relative} is not a file`);
  const buf = await fs.readFile(abs);
  const truncated = buf.byteLength > MAX_FILE_BYTES;
  const content = buf.subarray(0, MAX_FILE_BYTES).toString("utf8");
  return {
    path: relative,
    bytes: stat.size,
    lines: content.split("\n").length,
    content,
    truncated,
  };
}

export async function repoReadRange(
  project: ProjectRecord,
  relative: string,
  firstLine: number,
  lastLine: number,
): Promise<{ path: string; firstLine: number; lastLine: number; content: string; totalLines: number }> {
  const file = await repoReadFile(project, relative);
  const all = file.content.split("\n");
  const first = Math.max(1, Math.floor(firstLine));
  const last = Math.min(all.length, Math.max(first, Math.floor(lastLine)));
  return {
    path: relative,
    firstLine: first,
    lastLine: last,
    totalLines: all.length,
    content: all.slice(first - 1, last).join("\n"),
  };
}

export type SearchMatch = { path: string; line: number; text: string };

export async function repoSearch(
  project: ProjectRecord,
  pattern: string,
  opts: { globExtensions?: string[]; maxMatches?: number } = {},
): Promise<{ pattern: string; matches: SearchMatch[]; filesScanned: number; truncated: boolean }> {
  if (!pattern.trim()) throw new RepoAccessError("pattern is required");
  let regex: RegExp;
  try {
    regex = new RegExp(pattern, "i");
  } catch (err) {
    throw new RepoAccessError(`invalid pattern: ${String(err).slice(0, 120)}`);
  }
  const limit = Math.min(opts.maxMatches ?? MAX_SEARCH_MATCHES, MAX_SEARCH_MATCHES);
  const root = path.resolve(project.repository_path);
  const wanted = opts.globExtensions?.length ? new Set(opts.globExtensions) : null;
  const matches: SearchMatch[] = [];
  let filesScanned = 0;
  let truncated = false;

  async function walk(dir: string) {
    if (matches.length >= limit) {
      truncated = true;
      return;
    }
    const dirents = await fs.readdir(dir, { withFileTypes: true }).catch(() => []);
    for (const d of dirents) {
      if (matches.length >= limit) {
        truncated = true;
        return;
      }
      if (SKIP_DIRS.has(d.name)) continue;
      const abs = path.join(dir, d.name);
      let rel: string;
      try {
        rel = path.relative(root, resolveInside(project, path.relative(root, abs)));
      } catch {
        continue;
      }
      if (d.isDirectory()) {
        await walk(abs);
        continue;
      }
      if (!d.isFile()) continue;
      const ext = path.extname(d.name);
      if (wanted ? !wanted.has(ext) : !TEXT_EXT.has(ext)) continue;
      const stat = await fs.stat(abs).catch(() => null);
      if (!stat || stat.size > MAX_FILE_BYTES) continue;
      filesScanned++;
      const text = await fs.readFile(abs, "utf8").catch(() => "");
      const lines = text.split("\n");
      for (let i = 0; i < lines.length; i++) {
        if (regex.test(lines[i]!)) {
          matches.push({ path: rel, line: i + 1, text: lines[i]!.trim().slice(0, 400) });
          if (matches.length >= limit) {
            truncated = true;
            return;
          }
        }
      }
    }
  }

  await walk(root);
  return { pattern, matches, filesScanned, truncated };
}

/**
 * Locates where a symbol is declared. Deliberately syntactic, not a language
 * server: it reports candidate declarations as OBSERVATIONS, so a caller never
 * treats a guess as a verified definition.
 */
export async function repoFindDefinition(
  project: ProjectRecord,
  symbol: string,
): Promise<{ symbol: string; candidates: SearchMatch[]; note: string }> {
  const safe = symbol.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = `(export\\s+)?(async\\s+)?(function|class|const|let|var|type|interface|enum)\\s+${safe}\\b|${safe}\\s*[:=]\\s*(async\\s*)?\\(`;
  const result = await repoSearch(project, pattern, { maxMatches: 40 });
  return {
    symbol,
    candidates: result.matches,
    note: "Syntactic match only — verify by reading the file before relying on it.",
  };
}
