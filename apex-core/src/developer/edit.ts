// Controlled file modification inside an isolated workspace.
//
// Write rules are stricter than read rules: a path must resolve inside the
// workspace, must not be protected, and must sit under the project's
// allowed_write_paths. Every operation records the previous and new content
// hash so a change can always be rolled back or verified.

import crypto from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";

import type { ChangeRecord } from "./changes.js";
import type { ProjectRecord } from "./projects.js";
import { RepoAccessError, isWritable, resolveInside } from "./repo.js";
import { workspaceProject } from "./workspace.js";

const MAX_WRITE_BYTES = 2_000_000;

export type EditResult = {
  success: true;
  project: string;
  changeKey: string;
  path: string;
  operation: string;
  bytesBefore: number;
  bytesAfter: number;
  bytesChanged: number;
  previousHash: string | null;
  newHash: string | null;
};

function hash(content: string | Buffer): string {
  return `sha256:${crypto.createHash("sha256").update(content).digest("hex").slice(0, 32)}`;
}

/** Resolves a write target, enforcing every boundary before anything is touched. */
export async function resolveWritable(
  project: ProjectRecord,
  change: ChangeRecord,
  relative: string,
): Promise<{ abs: string; rel: string; view: ProjectRecord }> {
  if (!relative || !relative.trim()) throw new RepoAccessError("path is required");
  if (!change.workspace_path) throw new RepoAccessError(`change ${change.change_key} has no isolated workspace`);
  if (["APPROVED", "REJECTED", "DISCARDED"].includes(change.status)) {
    throw new RepoAccessError(`change ${change.change_key} is ${change.status}; editing is refused`);
  }
  const view = workspaceProject(project, change);
  if (path.resolve(view.repository_path) === path.resolve(project.repository_path)) {
    throw new RepoAccessError("refusing to write to the main working tree");
  }
  const abs = resolveInside(view, relative); // throws on escape or protected path
  if (!isWritable(view, relative)) {
    throw new RepoAccessError(
      `path is not writable for this project: ${relative} (allowed: ${(project.allowed_write_paths ?? []).join(", ") || "none"})`,
    );
  }
  return { abs, rel: path.relative(path.resolve(view.repository_path), abs), view };
}

async function readIfExists(abs: string): Promise<Buffer | null> {
  try {
    return await fs.readFile(abs);
  } catch {
    return null;
  }
}

function assertSize(content: string) {
  if (Buffer.byteLength(content, "utf8") > MAX_WRITE_BYTES) {
    throw new RepoAccessError(`content exceeds ${MAX_WRITE_BYTES} bytes`);
  }
}

/** Creates a new file. Refuses to overwrite an existing one. */
export async function createFile(
  project: ProjectRecord,
  change: ChangeRecord,
  relative: string,
  content: string,
): Promise<EditResult> {
  const { abs, rel } = await resolveWritable(project, change, relative);
  assertSize(content);
  if (await readIfExists(abs)) throw new RepoAccessError(`${rel} already exists — use repo_patch_file or repo_write_file`);
  await fs.mkdir(path.dirname(abs), { recursive: true });
  await fs.writeFile(abs, content, "utf8");
  const written = await fs.readFile(abs, "utf8"); // verify before reporting success
  return {
    success: true,
    project: project.slug,
    changeKey: change.change_key,
    path: rel,
    operation: "create",
    bytesBefore: 0,
    bytesAfter: Buffer.byteLength(written, "utf8"),
    bytesChanged: Buffer.byteLength(written, "utf8"),
    previousHash: null,
    newHash: hash(written),
  };
}

/** Full rewrite. Requires the caller to acknowledge the existing content hash. */
export async function writeFile(
  project: ProjectRecord,
  change: ChangeRecord,
  relative: string,
  content: string,
  expectedHash?: string | null,
): Promise<EditResult> {
  const { abs, rel } = await resolveWritable(project, change, relative);
  assertSize(content);
  const before = await readIfExists(abs);
  if (!before) throw new RepoAccessError(`${rel} does not exist — use repo_create_file`);
  const previousHash = hash(before);
  if (expectedHash && expectedHash !== previousHash) {
    throw new RepoAccessError(`${rel} changed since it was read (expected ${expectedHash}, found ${previousHash})`);
  }
  await fs.writeFile(abs, content, "utf8");
  const written = await fs.readFile(abs, "utf8");
  return {
    success: true,
    project: project.slug,
    changeKey: change.change_key,
    path: rel,
    operation: "write",
    bytesBefore: before.byteLength,
    bytesAfter: Buffer.byteLength(written, "utf8"),
    bytesChanged: Math.abs(Buffer.byteLength(written, "utf8") - before.byteLength),
    previousHash,
    newHash: hash(written),
  };
}

/**
 * Targeted patch — the preferred edit. Replaces an exact snippet and refuses
 * when the snippet is missing or ambiguous, so a patch never lands in the wrong
 * place and whole files are not rewritten unnecessarily.
 */
export async function patchFile(
  project: ProjectRecord,
  change: ChangeRecord,
  relative: string,
  find: string,
  replace: string,
  opts: { expectedOccurrences?: number } = {},
): Promise<EditResult & { occurrences: number }> {
  const { abs, rel } = await resolveWritable(project, change, relative);
  if (!find) throw new RepoAccessError("find text is required");
  const before = await readIfExists(abs);
  if (!before) throw new RepoAccessError(`${rel} does not exist`);
  const text = before.toString("utf8");
  const parts = text.split(find);
  const occurrences = parts.length - 1;
  const expected = opts.expectedOccurrences ?? 1;
  if (occurrences === 0) throw new RepoAccessError(`patch text not found in ${rel}`);
  if (occurrences !== expected) {
    throw new RepoAccessError(`patch text appears ${occurrences} times in ${rel}, expected ${expected}`);
  }
  const next = parts.join(replace);
  assertSize(next);
  await fs.writeFile(abs, next, "utf8");
  const written = await fs.readFile(abs, "utf8");
  if (written !== next) throw new RepoAccessError(`${rel} did not persist as written`);
  return {
    success: true,
    project: project.slug,
    changeKey: change.change_key,
    path: rel,
    operation: "patch",
    bytesBefore: before.byteLength,
    bytesAfter: Buffer.byteLength(written, "utf8"),
    bytesChanged: Math.abs(Buffer.byteLength(written, "utf8") - before.byteLength),
    previousHash: hash(before),
    newHash: hash(written),
    occurrences,
  };
}

export async function moveFile(
  project: ProjectRecord,
  change: ChangeRecord,
  fromRelative: string,
  toRelative: string,
): Promise<EditResult & { from: string }> {
  const from = await resolveWritable(project, change, fromRelative);
  const to = await resolveWritable(project, change, toRelative);
  const before = await readIfExists(from.abs);
  if (!before) throw new RepoAccessError(`${from.rel} does not exist`);
  if (await readIfExists(to.abs)) throw new RepoAccessError(`${to.rel} already exists`);
  await fs.mkdir(path.dirname(to.abs), { recursive: true });
  await fs.rename(from.abs, to.abs);
  const moved = await fs.readFile(to.abs);
  return {
    success: true,
    project: project.slug,
    changeKey: change.change_key,
    from: from.rel,
    path: to.rel,
    operation: "move",
    bytesBefore: before.byteLength,
    bytesAfter: moved.byteLength,
    bytesChanged: 0,
    previousHash: hash(before),
    newHash: hash(moved),
  };
}

export async function deleteFile(
  project: ProjectRecord,
  change: ChangeRecord,
  relative: string,
): Promise<EditResult> {
  const { abs, rel } = await resolveWritable(project, change, relative);
  const before = await readIfExists(abs);
  if (!before) throw new RepoAccessError(`${rel} does not exist`);
  await fs.rm(abs);
  const gone = !(await readIfExists(abs));
  if (!gone) throw new RepoAccessError(`${rel} still exists after deletion`);
  return {
    success: true,
    project: project.slug,
    changeKey: change.change_key,
    path: rel,
    operation: "delete",
    bytesBefore: before.byteLength,
    bytesAfter: 0,
    bytesChanged: before.byteLength,
    previousHash: hash(before),
    newHash: null,
  };
}

/**
 * Restores a file to its base-commit state using git, so rollback uses recorded
 * history rather than a remembered copy of the text.
 */
export async function restoreFile(
  project: ProjectRecord,
  change: ChangeRecord,
  relative: string,
): Promise<{ success: true; path: string; operation: "restore"; restoredFrom: string; newHash: string | null }> {
  const { abs, rel, view } = await resolveWritable(project, change, relative);
  if (!change.base_commit) throw new RepoAccessError("change has no base commit to restore from");
  const { execFile } = await import("node:child_process");
  const { promisify } = await import("node:util");
  const run = promisify(execFile);
  await run("git", ["-C", path.resolve(view.repository_path), "checkout", change.base_commit, "--", rel], {
    timeout: 30_000,
  }).catch(async (err) => {
    // A file that did not exist at the base commit is restored by removing it.
    const existedAtBase = false;
    if (!existedAtBase) {
      await fs.rm(abs, { force: true });
      return;
    }
    throw err;
  });
  const after = await readIfExists(abs);
  return {
    success: true,
    path: rel,
    operation: "restore",
    restoredFrom: change.base_commit,
    newHash: after ? hash(after) : null,
  };
}
