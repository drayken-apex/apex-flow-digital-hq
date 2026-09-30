// Builder tool surface: plan, isolate, edit, run checks, diff, request approval.
//
// Every tool is typed, permissioned, audited and honest about failure. No tool
// here deploys anything, touches production data, reads secrets, or runs a
// command the model composed itself.

import { promises as fs } from "node:fs";
import path from "node:path";

import type { ToolResult, ToolSpec } from "../yui/contracts.js";
import {
  CHANGE_STATUSES,
  type ChangePlan,
  type ChangeRecord,
  type ChangeStatus,
  commandRuns,
  createChange,
  getChange,
  listChanges,
  recentCommandRuns,
  updateChange,
} from "./changes.js";
import { OPERATIONS, type Operation, detectToolchain, runOperation } from "./commands.js";
import {
  createFile,
  deleteFile,
  moveFile,
  patchFile,
  restoreFile,
  writeFile,
} from "./edit.js";
import { getProject, recentDeveloperActions, type ProjectRecord } from "./projects.js";
import { RepoAccessError } from "./repo.js";
import {
  createWorkspace,
  diffWorkspace,
  discardWorkspace,
  inspectWorkspace,
  listWorktrees,
  workspaceRoot,
} from "./workspace.js";

/** Hard stop on the iterate-until-green loop. A blocked change is reported, not retried forever. */
export const MAX_ITERATIONS = 8;

export function parsePlan(value: unknown): ChangePlan {
  if (value === undefined || value === null || value === "") return {};
  if (typeof value === "string") {
    try { value = JSON.parse(value); }
    catch {
      if (/^[\s]*[\[{]/.test(value as string)) throw new Error("invalid_plan_json");
      return { intent: String(value) };
    }
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("invalid_plan_json");
  return value as ChangePlan;
}

export const BUILDER_TOOLS: ToolSpec[] = [
  {
    name: "change_create",
    version: "1.0.0",
    purpose: "Open an engineering change record for a request, with an optional plan and risk level.",
    permission: "DRAFT",
    input: { project: "string", request: "string", plan: "string?", risk: "string?" },
    reversible: true,
    failures: ["project_not_registered", "validation_failed", "database_unreachable"],
  },
  {
    name: "change_plan",
    version: "1.0.0",
    purpose: "Record the plan for a change: relevant files, impact, tests, risks, rollback, uncertainty.",
    permission: "DRAFT",
    input: { change: "string", plan: "string", risk: "string?" },
    reversible: true,
    failures: ["change_not_found", "invalid_plan_json"],
  },
  {
    name: "change_list",
    version: "1.0.0",
    purpose: "List engineering changes and their status.",
    permission: "READ",
    input: { status: "string?", project: "string?" },
    reversible: true,
    failures: ["database_unreachable"],
  },
  {
    name: "change_get",
    version: "1.0.0",
    purpose: "Read one change record with its command history.",
    permission: "READ",
    input: { change: "string" },
    reversible: true,
    failures: ["change_not_found"],
  },
  {
    name: "workspace_create",
    version: "1.0.0",
    purpose: "Create the isolated branch and git worktree for a change. Never edits the main working tree.",
    permission: "SANDBOX_EXECUTE",
    input: { change: "string" },
    reversible: true,
    failures: ["change_not_found", "repository_unreachable", "not_a_git_repository", "worktree_creation_failed"],
  },
  {
    name: "workspace_inspect",
    version: "1.0.0",
    purpose: "Report the real git state of a change's workspace and where work can safely resume.",
    permission: "READ",
    input: { change: "string" },
    reversible: true,
    failures: ["change_not_found", "workspace_missing"],
  },
  {
    name: "repo_create_file",
    version: "1.0.0",
    purpose: "Create a new file inside a change's isolated workspace.",
    permission: "SANDBOX_EXECUTE",
    input: { change: "string", path: "string", content: "string" },
    reversible: true,
    failures: ["change_not_found", "path_not_writable", "path_protected", "file_exists", "no_workspace"],
  },
  {
    name: "repo_patch_file",
    version: "1.0.0",
    purpose: "Replace an exact snippet in a file. Refuses when the snippet is missing or ambiguous.",
    permission: "SANDBOX_EXECUTE",
    input: { change: "string", path: "string", find: "string", replace: "string", occurrences: "string?" },
    reversible: true,
    failures: ["change_not_found", "patch_text_not_found", "patch_text_ambiguous", "path_not_writable"],
  },
  {
    name: "repo_write_file",
    version: "1.0.0",
    purpose: "Rewrite an existing file whole. Requires the previously read content hash.",
    permission: "SANDBOX_EXECUTE",
    input: { change: "string", path: "string", content: "string", expectedHash: "string?" },
    reversible: true,
    failures: ["change_not_found", "file_not_found", "hash_mismatch", "path_not_writable"],
  },
  {
    name: "repo_move_file",
    version: "1.0.0",
    purpose: "Move or rename a file inside a change's workspace.",
    permission: "SANDBOX_EXECUTE",
    input: { change: "string", from: "string", to: "string" },
    reversible: true,
    failures: ["change_not_found", "file_not_found", "target_exists", "path_not_writable"],
  },
  {
    name: "repo_delete_file",
    version: "1.0.0",
    purpose: "Delete a file inside a change's workspace.",
    permission: "SANDBOX_EXECUTE",
    input: { change: "string", path: "string" },
    reversible: true,
    failures: ["change_not_found", "file_not_found", "path_not_writable"],
  },
  {
    name: "repo_restore_file",
    version: "1.0.0",
    purpose: "Restore a file to its base-commit state using recorded git history.",
    permission: "SANDBOX_EXECUTE",
    input: { change: "string", path: "string" },
    reversible: true,
    failures: ["change_not_found", "no_base_commit", "path_not_writable"],
  },
  {
    name: "run_dev_command",
    version: "1.0.0",
    purpose: "Run one approved project operation (install, format, lint, typecheck, test, test_file, build, script) in the workspace.",
    permission: "SANDBOX_EXECUTE",
    input: { change: "string", operation: "string", extra: "string?" },
    reversible: true,
    failures: ["change_not_found", "unknown_operation", "not_configured", "command_refused", "timed_out", "command_failed"],
  },
  {
    name: "detect_toolchain",
    version: "1.0.0",
    purpose: "Report the package manager, manifest and lockfile actually present in a workspace.",
    permission: "READ",
    input: { change: "string" },
    reversible: true,
    failures: ["change_not_found", "no_workspace"],
  },
  {
    name: "change_diff",
    version: "1.0.0",
    purpose: "Produce the real git diff for a change: files, line counts, dependency, migration and config impact.",
    permission: "READ",
    input: { change: "string" },
    reversible: true,
    failures: ["change_not_found", "no_workspace", "diff_failed"],
  },
  {
    name: "change_request_approval",
    version: "1.0.0",
    purpose: "Build the change summary from real diff and command results and request owner approval.",
    permission: "DRAFT",
    input: { change: "string", knownRisks: "string?", securityImpact: "string?", confidence: "string?", recommendation: "string?" },
    reversible: true,
    failures: ["change_not_found", "no_workspace", "no_changes_to_review"],
  },
  {
    name: "change_approve",
    version: "1.0.0",
    purpose: "Owner approves a specific change for future merge. Does not deploy anything.",
    permission: "OWNER_ONLY",
    input: { change: "string" },
    reversible: false,
    failures: ["change_not_found", "change_not_ready"],
  },
  {
    name: "change_reject",
    version: "1.0.0",
    purpose: "Owner rejects a change. The workspace is preserved for revision.",
    permission: "OWNER_ONLY",
    input: { change: "string", reason: "string?" },
    reversible: true,
    failures: ["change_not_found"],
  },
  {
    name: "change_revise",
    version: "1.0.0",
    purpose: "Reopen a rejected or reviewed change for more work in the same workspace, without duplicating it.",
    permission: "DRAFT",
    input: { change: "string", instruction: "string" },
    reversible: true,
    failures: ["change_not_found", "change_discarded", "workspace_missing"],
  },
  {
    name: "change_discard",
    version: "1.0.0",
    purpose: "Remove a change's worktree and optionally its branch. Refuses protected branches and the main tree.",
    permission: "OWNER_ONLY",
    input: { change: "string", deleteBranch: "string?" },
    reversible: false,
    failures: ["change_not_found", "protected_branch", "worktree_removal_failed"],
  },
  {
    name: "builder_health",
    version: "1.0.0",
    purpose: "Report Builder health: change counts, workspace root, worktrees, recent command failures.",
    permission: "READ",
    input: {},
    reversible: true,
    failures: ["database_unreachable"],
  },
  {
    name: "active_changes",
    version: "1.0.0",
    purpose: "Report the development work currently in progress and what is awaiting owner approval.",
    permission: "READ",
    input: {},
    reversible: true,
    failures: ["database_unreachable"],
  },
  {
    name: "workspace_health",
    version: "1.0.0",
    purpose: "Report every git worktree for a project and whether it matches a live change record.",
    permission: "READ",
    input: { project: "string" },
    reversible: true,
    failures: ["project_not_registered", "repository_unreachable"],
  },
  {
    name: "command_runner_health",
    version: "1.0.0",
    purpose: "Report the approved operations, allowed executables and most recent command runs.",
    permission: "READ",
    input: {},
    reversible: true,
    failures: ["database_unreachable"],
  },
  {
    name: "recent_builder_errors",
    version: "1.0.0",
    purpose: "Report recent failed commands and failed developer actions with their real error text.",
    permission: "READ",
    input: { limit: "string?" },
    reversible: true,
    failures: ["database_unreachable"],
  },
  {
    name: "audit_history",
    version: "1.0.0",
    purpose: "Read the developer audit trail: which tool ran, with what permission, and whether it succeeded.",
    permission: "READ",
    input: { limit: "string?" },
    reversible: true,
    failures: ["database_unreachable"],
  },
];

function ok(source: string, data: unknown, grade: ToolResult["grade"] = "VERIFIED_DATABASE_FACT"): ToolResult {
  return { ok: true, grade, data, source, observedAt: new Date().toISOString() };
}

function bad(source: string, failure: string, grade: ToolResult["grade"] = "TOOL_FAILURE", data: unknown = null): ToolResult {
  return { ok: false, grade, data, source, observedAt: new Date().toISOString(), failure };
}

function str(args: Record<string, unknown>, key: string): string {
  const v = args[key];
  return v === undefined || v === null ? "" : String(v);
}

async function loadPair(
  args: Record<string, unknown>,
): Promise<{ change: ChangeRecord; project: ProjectRecord } | { failure: string }> {
  const change = await getChange(str(args, "change"));
  if (!change) return { failure: `change_not_found: ${str(args, "change") || "(missing)"}` };
  const project = await getProject(change.project_id);
  if (!project) return { failure: `project_not_registered for change ${change.change_key}` };
  return { change, project };
}

/** Builds the owner-facing change summary entirely from stored, real results. */
export function buildChangeSummary(
  change: ChangeRecord,
  diff: Awaited<ReturnType<typeof diffWorkspace>>,
  runs: Array<{ operation: string; ok: boolean; status?: string; exit_code?: number | null; not_configured?: boolean }>,
  notes: { knownRisks?: string; securityImpact?: string; confidence?: string; recommendation?: string },
): Record<string, unknown> {
  const latest = (operation: string) => runs.find((r) => r.operation === operation);
  const state = (operation: string) => {
    const run = latest(operation);
    if (!run) return "NOT RUN";
    if (run.not_configured) return "NOT CONFIGURED";
    return run.ok ? "PASS" : "FAIL";
  };
  return {
    changeId: change.change_key,
    request: change.request_text,
    plan: change.plan,
    filesChanged: diff.filesChanged,
    filesCreated: diff.filesCreated,
    filesDeleted: diff.filesDeleted,
    lineAdditions: diff.additions,
    lineDeletions: diff.deletions,
    dependenciesChanged: diff.dependencyManifestsTouched,
    databaseChanges: diff.databaseMigrationsTouched,
    configurationChanges: diff.configurationTouched,
    commandsRun: runs.map((r) => ({ operation: r.operation, ok: r.ok, exitCode: r.exit_code ?? null })),
    formatResult: state("format"),
    lintResult: state("lint"),
    typecheckResult: state("typecheck"),
    testResult: state("test") === "NOT RUN" ? state("test_file") : state("test"),
    buildResult: state("build"),
    knownRisks: notes.knownRisks ?? "not stated",
    securityImpact: notes.securityImpact ?? "not stated",
    rollbackMethod: `discard the worktree and delete branch ${change.branch ?? "(none)"}; base commit ${change.base_commit ?? "(none)"} is untouched`,
    confidence: notes.confidence ?? "not stated",
    recommendation: notes.recommendation ?? "owner review required",
    approvalState: "AWAITING OWNER APPROVAL",
  };
}

export async function runBuilderTool(
  name: string,
  args: Record<string, unknown>,
  actor?: string | null,
): Promise<{ result: ToolResult; projectId: string | null }> {
  const spec = BUILDER_TOOLS.find((t) => t.name === name);
  if (!spec) return { result: bad(name, `unknown builder tool: ${name}`), projectId: null };
  let projectId: string | null = null;

  try {
    switch (name) {
      case "change_create": {
        const project = await getProject(str(args, "project"));
        if (!project) return { result: bad(name, `project_not_registered: ${str(args, "project")}`, "UNKNOWN"), projectId: null };
        projectId = project.id;
        let plan: ChangePlan | undefined;
        if (str(args, "plan")) {
          try {
            plan = parsePlan(args["plan"]);
          } catch {
            return { result: bad(name, "invalid_plan_json"), projectId };
          }
        }
        const outcome = await createChange({
          projectId: project.id,
          requestedBy: actor ?? null,
          requestText: str(args, "request"),
          plan,
          riskLevel: (str(args, "risk").toUpperCase() || undefined) as never,
        });
        return {
          result: outcome.created
            ? ok("apex_changes", outcome.change)
            : bad(name, `validation_failed: ${outcome.problems?.join("; ")}`),
          projectId,
        };
      }

      case "change_list": {
        const status = str(args, "status").toUpperCase();
        const projectRef = str(args, "project");
        const project = projectRef ? await getProject(projectRef) : null;
        projectId = project?.id ?? null;
        const changes = await listChanges({
          status: CHANGE_STATUSES.includes(status as ChangeStatus) ? (status as ChangeStatus) : undefined,
          projectId: project?.id,
        });
        return { result: ok("apex_changes", { count: changes.length, changes }), projectId };
      }

      case "active_changes": {
        const active = await listChanges({ limit: 100 });
        const inProgress = active.filter((c) => ["DRAFT", "PLANNED", "EDITING", "TESTING"].includes(c.status));
        const awaiting = active.filter((c) => c.status === "READY_FOR_REVIEW");
        const failed = active.filter((c) => c.status === "FAILED");
        return {
          result: ok("apex_changes", {
            inProgress: inProgress.map((c) => ({ change: c.change_key, status: c.status, request: c.request_text, branch: c.branch })),
            awaitingApproval: awaiting.map((c) => ({ change: c.change_key, request: c.request_text, branch: c.branch })),
            failed: failed.map((c) => ({ change: c.change_key, failure: c.failure_reason })),
          }),
          projectId,
        };
      }

      case "command_runner_health": {
        const runs = await recentCommandRuns(10);
        return {
          result: ok(
            "apex_change_commands",
            {
              approvedOperations: OPERATIONS,
              shellAccess: "none — commands run without a shell, from project configuration only",
              recentRuns: runs.map((r) => ({
                change: r.change_id,
                operation: r.operation,
                command: r.command,
                ok: r.ok,
                exitCode: r.exit_code,
                notConfigured: r.not_configured,
                durationMs: r.duration_ms,
              })),
            },
            "OBSERVATION",
          ),
          projectId,
        };
      }

      case "recent_builder_errors": {
        const limit = Math.min(Number(str(args, "limit") || 20) || 20, 100);
        const runs = (await recentCommandRuns(limit)).filter((r) => !r.ok);
        const actions = ((await recentDeveloperActions(limit)) as Array<Record<string, unknown>>).filter((a) => !a["ok"]);
        return {
          result: ok(
            "apex_change_commands+apex_developer_actions",
            {
              failedCommands: runs.map((r) => ({
                operation: r.operation,
                command: r.command,
                exitCode: r.exit_code,
                notConfigured: r.not_configured,
                stderr: (r.stderr ?? "").slice(-1500),
              })),
              failedActions: actions.map((a) => ({ tool: a["tool_name"], failure: a["failure"], at: a["created_at"] })),
            },
            "OBSERVATION",
          ),
          projectId,
        };
      }

      case "audit_history": {
        const limit = Math.min(Number(str(args, "limit") || 50) || 50, 200);
        return { result: ok("apex_developer_actions", await recentDeveloperActions(limit)), projectId };
      }

      case "builder_health": {
        const changes = await listChanges({ limit: 200 });
        const byStatus: Record<string, number> = {};
        for (const c of changes) byStatus[c.status] = (byStatus[c.status] ?? 0) + 1;
        const root = workspaceRoot();
        const rootExists = Boolean(await fs.stat(root).catch(() => null));
        const failures = (await recentCommandRuns(25)).filter((r) => !r.ok).length;
        return {
          result: ok(
            "apex_core_builder",
            {
              changeRecords: changes.length,
              byStatus,
              awaitingApproval: byStatus["READY_FOR_REVIEW"] ?? 0,
              workspaceRoot: root,
              workspaceRootExists: rootExists,
              recentCommandFailures: failures,
              deployment: "NOT IMPLEMENTED — this phase prepares changes for review only",
            },
            "OBSERVATION",
          ),
          projectId,
        };
      }

      case "workspace_health": {
        const project = await getProject(str(args, "project"));
        if (!project) return { result: bad(name, `project_not_registered: ${str(args, "project")}`, "UNKNOWN"), projectId: null };
        projectId = project.id;
        const worktrees = await listWorktrees(project);
        const changes = await listChanges({ projectId: project.id, limit: 200 });
        return {
          result: ok(
            project.repository_path,
            {
              mainWorkingTree: path.resolve(project.repository_path),
              worktrees: worktrees.map((w) => ({
                path: w.path,
                branch: w.branch,
                head: w.head,
                matchedChange:
                  changes.find((c) => c.workspace_path && path.resolve(c.workspace_path) === path.resolve(w.path))?.change_key ?? null,
              })),
            },
            "OBSERVATION",
          ),
          projectId,
        };
      }

      default:
        break;
    }

    // Everything below needs a change record.
    const pair = await loadPair(args);
    if ("failure" in pair) return { result: bad(name, pair.failure, "UNKNOWN"), projectId: null };
    const { change, project } = pair;
    projectId = project.id;

    switch (name) {
      case "change_plan": {
        let plan: ChangePlan;
        try {
          plan = parsePlan(args["plan"]);
        } catch {
          return { result: bad(name, "invalid_plan_json"), projectId };
        }
        const updated = await updateChange(change.id, {
          plan,
          riskLevel: (str(args, "risk") || undefined) as never,
          status: change.status === "DRAFT" ? "PLANNED" : undefined,
          lastSafeStep: "plan_recorded",
        });
        return { result: ok("apex_changes", updated), projectId };
      }

      case "change_get": {
        return {
          result: ok("apex_changes", { change, commandRuns: await commandRuns(change.id, 25) }),
          projectId,
        };
      }

      case "workspace_create": {
        try {
          const workspace = await createWorkspace(project, change);
          const updated = await updateChange(change.id, {
            workspacePath: workspace.worktreePath,
            branch: workspace.branch,
            baseCommit: workspace.baseCommit,
            status: "EDITING",
            lastSafeStep: "workspace_created",
            failureReason: null,
          });
          return { result: ok("git_worktree", { workspace, change: updated }), projectId };
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err);
          await updateChange(change.id, { status: "FAILED", failureReason: `workspace_creation_failed: ${message}` });
          return { result: bad(name, `workspace_creation_failed: ${message}`), projectId };
        }
      }

      case "workspace_inspect": {
        return { result: ok("git_worktree", await inspectWorkspace(project, change), "OBSERVATION"), projectId };
      }

      case "detect_toolchain": {
        return { result: ok("workspace_filesystem", await detectToolchain(change), "OBSERVATION"), projectId };
      }

      case "repo_create_file":
      case "repo_write_file":
      case "repo_patch_file":
      case "repo_move_file":
      case "repo_delete_file":
      case "repo_restore_file": {
        const before = new Set(change.files_changed);
        let data: unknown;
        let touched: string;
        if (name === "repo_create_file") {
          const r = await createFile(project, change, str(args, "path"), str(args, "content"));
          data = r;
          touched = r.path;
          await updateChange(change.id, {
            filesCreated: Array.from(new Set([...change.files_created, r.path])),
            status: "EDITING",
            lastSafeStep: `created ${r.path}`,
          });
        } else if (name === "repo_write_file") {
          const r = await writeFile(project, change, str(args, "path"), str(args, "content"), str(args, "expectedHash") || null);
          data = r;
          touched = r.path;
          await updateChange(change.id, {
            filesChanged: Array.from(new Set([...before, r.path])),
            status: "EDITING",
            lastSafeStep: `rewrote ${r.path}`,
          });
        } else if (name === "repo_patch_file") {
          const r = await patchFile(project, change, str(args, "path"), str(args, "find"), str(args, "replace"), {
            expectedOccurrences: Number(str(args, "occurrences") || 1) || 1,
          });
          data = r;
          touched = r.path;
          await updateChange(change.id, {
            filesChanged: Array.from(new Set([...before, r.path])),
            status: "EDITING",
            lastSafeStep: `patched ${r.path}`,
          });
        } else if (name === "repo_move_file") {
          const r = await moveFile(project, change, str(args, "from"), str(args, "to"));
          data = r;
          touched = r.path;
          await updateChange(change.id, {
            filesChanged: Array.from(new Set([...before, r.from])),
            filesCreated: Array.from(new Set([...change.files_created, r.path])),
            status: "EDITING",
            lastSafeStep: `moved ${r.from} to ${r.path}`,
          });
        } else if (name === "repo_delete_file") {
          const r = await deleteFile(project, change, str(args, "path"));
          data = r;
          touched = r.path;
          await updateChange(change.id, {
            filesDeleted: Array.from(new Set([...change.files_deleted, r.path])),
            status: "EDITING",
            lastSafeStep: `deleted ${r.path}`,
          });
        } else {
          const r = await restoreFile(project, change, str(args, "path"));
          data = r;
          touched = r.path;
          await updateChange(change.id, { lastSafeStep: `restored ${r.path}` });
        }
        return { result: ok(`workspace:${touched}`, data), projectId };
      }

      case "run_dev_command": {
        const operation = str(args, "operation").toLowerCase() as Operation;
        if (!OPERATIONS.includes(operation)) {
          return { result: bad(name, `unknown_operation: ${operation}`), projectId };
        }
        const iterations = change.iterations + 1;
        if (iterations > MAX_ITERATIONS) {
          await updateChange(change.id, {
            status: "FAILED",
            failureReason: `BLOCKED: iteration limit of ${MAX_ITERATIONS} reached without a green run`,
          });
          return {
            result: bad(name, `BLOCKED: iteration limit of ${MAX_ITERATIONS} reached; stopping instead of editing endlessly`),
            projectId,
          };
        }
        const outcome = await runOperation({
          project,
          change,
          operation,
          extra: str(args, "extra") || undefined,
          actor,
        });
        const patch: Parameters<typeof updateChange>[1] = {
          iterations,
          status: "TESTING",
          lastSafeStep: `${operation}:${outcome.status}`,
        };
        if (operation === "test" || operation === "test_file") patch.testResults = { ...outcome, stdout: undefined };
        if (operation === "build") patch.buildResult = { ...outcome, stdout: undefined };
        await updateChange(change.id, patch);
        return {
          result:
            outcome.status === "PASS"
              ? ok("command_runner", outcome, "OBSERVATION")
              : bad(
                  name,
                  `${operation}_${outcome.status.toLowerCase()}: ${outcome.detail ?? `exit ${outcome.exitCode}`}`,
                  outcome.status === "NOT_CONFIGURED" ? "UNKNOWN" : "TOOL_FAILURE",
                  outcome,
                ),
          projectId,
        };
      }

      case "change_diff": {
        const diff = await diffWorkspace(change);
        await updateChange(change.id, {
          diffSummary: { ...diff, patch: undefined },
          filesChanged: diff.filesChanged,
          filesCreated: diff.filesCreated,
          filesDeleted: diff.filesDeleted,
          dependencyChanges: diff.dependencyManifestsTouched.map((p) => ({ manifest: p })),
        });
        return { result: ok("git_diff", diff), projectId };
      }

      case "change_request_approval": {
        const diff = await diffWorkspace(change);
        if (!diff.perFile.length) {
          return { result: bad(name, "no_changes_to_review: the workspace is identical to the base commit", "UNKNOWN"), projectId };
        }
        const runs = await commandRuns(change.id, 50);
        const summary = buildChangeSummary(change, diff, runs, {
          knownRisks: str(args, "knownRisks") || undefined,
          securityImpact: str(args, "securityImpact") || undefined,
          confidence: str(args, "confidence") || undefined,
          recommendation: str(args, "recommendation") || undefined,
        });
        const updated = await updateChange(change.id, {
          status: "READY_FOR_REVIEW",
          approvalStatus: "REQUESTED",
          changeSummary: summary,
          diffSummary: { ...diff, patch: undefined },
          filesChanged: diff.filesChanged,
          filesCreated: diff.filesCreated,
          filesDeleted: diff.filesDeleted,
          lastSafeStep: "approval_requested",
        });
        return { result: ok("apex_changes", { change: updated, summary }), projectId };
      }

      case "change_approve": {
        if (change.status !== "READY_FOR_REVIEW") {
          return { result: bad(name, `change_not_ready: ${change.change_key} is ${change.status}`), projectId };
        }
        const updated = await updateChange(change.id, {
          status: "APPROVED",
          approvalStatus: "APPROVED",
          approvedBy: actor ?? null,
          lastSafeStep: "owner_approved",
        });
        return {
          result: ok("apex_changes", {
            change: updated,
            note: "Approved for future merge. Nothing was deployed: deployment is not implemented in this phase.",
          }),
          projectId,
        };
      }

      case "change_reject": {
        const updated = await updateChange(change.id, {
          status: "REJECTED",
          approvalStatus: "REJECTED",
          failureReason: str(args, "reason") || "rejected by owner",
          lastSafeStep: "owner_rejected",
        });
        return {
          result: ok("apex_changes", { change: updated, note: "Workspace preserved for revision." }),
          projectId,
        };
      }

      case "change_revise": {
        if (change.status === "DISCARDED") return { result: bad(name, "change_discarded"), projectId };
        const inspection = await inspectWorkspace(project, change);
        if (!inspection.worktreeExists) {
          return { result: bad(name, "workspace_missing: recreate the workspace before revising", "UNKNOWN", inspection), projectId };
        }
        const plan: ChangePlan = {
          ...change.plan,
          uncertainty: [...(change.plan?.uncertainty ?? []), `revision requested: ${str(args, "instruction")}`],
        };
        const updated = await updateChange(change.id, {
          status: "EDITING",
          approvalStatus: "PENDING",
          plan,
          failureReason: null,
          lastSafeStep: "revision_requested",
        });
        return { result: ok("apex_changes", { change: updated, workspace: inspection }), projectId };
      }

      case "change_discard": {
        const deleteBranch = ["1", "true", "yes"].includes(str(args, "deleteBranch").toLowerCase());
        const outcome = await discardWorkspace(project, change, { deleteBranch });
        if (!outcome.worktreeRemoved) return { result: bad(name, `worktree_removal_failed: ${outcome.detail}`), projectId };
        const updated = await updateChange(change.id, {
          status: "DISCARDED",
          approvalStatus: "DISCARDED",
          workspacePath: null,
          lastSafeStep: "discarded",
        });
        return { result: ok("apex_changes", { change: updated, ...outcome }), projectId };
      }

      default:
        return { result: bad(name, "unrouted builder tool"), projectId };
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      result: bad(name, err instanceof RepoAccessError ? `access_refused: ${message}` : message),
      projectId,
    };
  }
}
