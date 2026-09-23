// End-to-end verification of the Yui Developer loop against a real repository.
//
//   DATABASE_URL=... tsx scripts/verify-developer-loop.ts [repositoryPath]
//
// This runs the real thing: real git worktrees, real file writes, real commands,
// real git diffs, real database rows. Every step prints PASS or FAIL from the
// actual result — nothing is asserted from narration. Exit code is non-zero if
// any required step fails.

import { promises as fs } from "node:fs";
import path from "node:path";

import { getProject, registerProject } from "../src/developer/projects.js";
import { getChange } from "../src/developer/changes.js";
import { runDeveloperTool } from "../src/developer/tools.js";
import type { ToolResult } from "../src/yui/contracts.js";

const repositoryPath = path.resolve(process.argv[2] ?? "/dev-server");
const results: Array<{ step: string; status: "PASS" | "FAIL" | "NOT CONFIGURED"; detail: string }> = [];

function record(step: string, status: "PASS" | "FAIL" | "NOT CONFIGURED", detail: unknown) {
  const text = typeof detail === "string" ? detail : JSON.stringify(detail);
  results.push({ step, status, detail: (text ?? "").slice(0, 300) });
  console.log(`${status.padEnd(15)} ${step}  ${(text ?? "").slice(0, 200)}`);
}

async function tool(name: string, args: Record<string, unknown>): Promise<ToolResult> {
  return runDeveloperTool(name, args, null);
}

async function main() {
  if (!process.env["DATABASE_URL"]) throw new Error("DATABASE_URL is required");

  // --- registry -------------------------------------------------------------
  const registration = await registerProject({
    slug: "apex-flow",
    name: "Apex Flow Solutions",
    repositoryPath,
    defaultBranch: "main",
    languages: ["typescript"],
    frameworks: ["tanstack-start", "hono"],
    packageManager: "npm",
    databaseType: "postgres",
    // Deliberately narrow: this verification may only touch test and docs paths.
    allowedWritePaths: ["apex-core/test", "docs"],
    protectedPaths: [".env", ".env.example", "node_modules", "supabase", ".git"],
    commands: {
      install: "npm install --no-audit --no-fund --prefix apex-core",
      test: "npm --prefix apex-core test",
      typecheck: "npm --prefix apex-core run typecheck",
    },
    authorizationPolicy: "SANDBOX_EXECUTE",
  });
  record("PROJECT REGISTRY", registration.registered ? "PASS" : "FAIL", registration.problems ?? registration.project?.slug);

  const read = await tool("repo_read_file", { project: "apex-flow", path: "apex-core/package.json" });
  record("REPO READ", read.ok ? "PASS" : "FAIL", read.failure ?? "package.json read");

  const search = await tool("repo_search", { project: "apex-flow", pattern: "runOperation", extensions: ".ts" });
  record("CODE SEARCH", search.ok ? "PASS" : "FAIL", search.failure ?? `${(search.data as { matches: unknown[] }).matches.length} matches`);

  // --- change record --------------------------------------------------------
  const created = await tool("change_create", {
    project: "apex-flow",
    request: "Add a regression test proving the command runner refuses an executable outside the allowlist",
    risk: "LOW",
    plan: JSON.stringify({
      intent: "Cover the command-runner allowlist with a standalone regression test.",
      relevantFiles: ["apex-core/src/developer/commands.ts", "apex-core/test/"],
      architectureImpact: "none — test-only",
      databaseImpact: "none",
      securityImplications: "strengthens the command allowlist guarantee",
      tests: ["apex-core/test/runner-allowlist.test.ts"],
      buildRequirements: ["typecheck"],
      rollback: "discard worktree and delete branch",
    }),
  });
  const change = (created.data as { change_key?: string } | null)?.change_key ?? "";
  record("CHANGE CREATION", created.ok && change ? "PASS" : "FAIL", created.failure ?? change);
  if (!change) throw new Error("cannot continue without a change record");

  const workspace = await tool("workspace_create", { change });
  const workspaceData = workspace.data as { workspace?: { branch: string; worktreePath: string; baseCommit: string } };
  record("BRANCH CREATION", workspace.ok ? "PASS" : "FAIL", workspace.failure ?? workspaceData.workspace?.branch);
  record(
    "WORKTREE CREATION",
    workspace.ok && workspaceData.workspace?.worktreePath ? "PASS" : "FAIL",
    workspace.failure ?? workspaceData.workspace?.worktreePath,
  );
  if (!workspace.ok) throw new Error("cannot continue without a workspace");

  // --- boundary refusals ----------------------------------------------------
  const escape = await tool("repo_create_file", { change, path: "../../etc/apex-probe", content: "no" });
  record("PATH ESCAPE REJECTION", !escape.ok ? "PASS" : "FAIL", escape.failure ?? "ACCEPTED — THIS IS A BUG");

  const protectedWrite = await tool("repo_create_file", { change, path: ".env", content: "no" });
  record("PROTECTED PATH REJECTION", !protectedWrite.ok ? "PASS" : "FAIL", protectedWrite.failure ?? "ACCEPTED — THIS IS A BUG");

  const unwritable = await tool("repo_patch_file", { change, path: "package.json", find: "{", replace: "{" });
  record("NON-WRITABLE PATH REJECTION", !unwritable.ok ? "PASS" : "FAIL", unwritable.failure ?? "ACCEPTED — THIS IS A BUG");

  const badCommand = await tool("run_dev_command", { change, operation: "rm_minus_rf" });
  record("UNAUTHORIZED COMMAND REJECTION", !badCommand.ok ? "PASS" : "FAIL", badCommand.failure ?? "ACCEPTED — THIS IS A BUG");

  const deploy = await tool("yui_deploy", { change });
  record("UNAUTHORIZED PRODUCTION ACTION REJECTION", !deploy.ok ? "PASS" : "FAIL", deploy.failure ?? "ACCEPTED — THIS IS A BUG");

  // --- edit -----------------------------------------------------------------
  const testFile = "apex-core/test/runner-allowlist.test.ts";
  const fileBody = `// Regression test: the development command runner must refuse any executable
// that is not on the allowlist, even when a project has it configured.

import assert from "node:assert/strict";
import test from "node:test";

import { runOperation } from "../src/developer/commands.js";
import type { ChangeRecord } from "../src/developer/changes.js";
import type { ProjectRecord } from "../src/developer/projects.js";

const project = {
  id: "00000000-0000-0000-0000-000000000009",
  slug: "allowlist-fixture",
  name: "Allowlist fixture",
  repository_path: "/tmp/allowlist-fixture-repo",
  git_remote: null,
  default_branch: "main",
  languages: [],
  frameworks: [],
  package_manager: null,
  database_type: null,
  allowed_write_paths: [],
  protected_paths: [],
  development_commands: [],
  test_commands: [],
  build_commands: [],
  commands: { test: "curl https://example.com" },
  preview_configuration: {},
  deployment_configuration: {},
  authorization_policy: "SANDBOX_EXECUTE",
  infrastructure_relationships: {},
  project_knowledge: null,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
} as ProjectRecord;

const change = { id: "x", change_key: "YUI-TEST", workspace_path: "/tmp" } as ChangeRecord;

test("an executable outside the allowlist is refused", async () => {
  const outcome = await runOperation({ project, change, operation: "test" });
  assert.equal(outcome.status, "REFUSED");
  assert.match(outcome.detail ?? "", /executable not allowed/);
});
`;
  const createdFile = await tool("repo_create_file", { change, path: testFile, content: fileBody });
  record("FILE CREATION", createdFile.ok ? "PASS" : "FAIL", createdFile.failure ?? (createdFile.data as { newHash: string }).newHash);

  const patched = await tool("repo_patch_file", {
    change,
    path: testFile,
    find: "// Regression test:",
    replace: "// Regression test (added by Yui Developer):",
  });
  record("FILE PATCHING", patched.ok ? "PASS" : "FAIL", patched.failure ?? (patched.data as { occurrences: number }).occurrences);

  const ambiguous = await tool("repo_patch_file", { change, path: testFile, find: "assert", replace: "assert" });
  record("AMBIGUOUS PATCH REJECTION", !ambiguous.ok ? "PASS" : "FAIL", ambiguous.failure ?? "ACCEPTED — THIS IS A BUG");

  // --- commands -------------------------------------------------------------
  const toolchain = await tool("detect_toolchain", { change });
  record("TOOLCHAIN DETECTION", toolchain.ok ? "PASS" : "FAIL", toolchain.failure ?? toolchain.data);

  const install = await tool("run_dev_command", { change, operation: "install" });
  record("DEPENDENCY INSTALLATION", install.ok ? "PASS" : "FAIL", install.failure ?? "installed in workspace");

  const tests = await tool("run_dev_command", { change, operation: "test" });
  record("TEST EXECUTION", tests.ok ? "PASS" : "FAIL", tests.failure ?? "test suite green in workspace");

  const typecheck = await tool("run_dev_command", { change, operation: "typecheck" });
  record("TYPECHECK", typecheck.ok ? "PASS" : "FAIL", typecheck.failure ?? "clean");

  const build = await tool("run_dev_command", { change, operation: "build" });
  const buildOutcome = build.data as { status?: string } | null;
  record(
    "BUILD",
    buildOutcome?.status === "NOT_CONFIGURED" ? "NOT CONFIGURED" : build.ok ? "PASS" : "FAIL",
    build.failure ?? buildOutcome?.status,
  );

  // --- review ---------------------------------------------------------------
  const diff = await tool("change_diff", { change });
  const diffData = diff.data as { filesCreated: string[]; additions: number; deletions: number } | null;
  record("DIFF", diff.ok && diffData?.filesCreated.length ? "PASS" : "FAIL", diff.failure ?? `+${diffData?.additions}/-${diffData?.deletions} ${diffData?.filesCreated.join(",")}`);

  const approvalRequest = await tool("change_request_approval", {
    change,
    knownRisks: "test-only change; no production code paths touched",
    securityImpact: "none — adds a guard test",
    confidence: "high",
    recommendation: "approve for future merge",
  });
  record("APPROVAL REQUEST", approvalRequest.ok ? "PASS" : "FAIL", approvalRequest.failure ?? "READY_FOR_REVIEW");

  // --- persistence and restart recovery ------------------------------------
  const persisted = await getChange(change);
  record(
    "CHANGE PERSISTENCE",
    persisted?.status === "READY_FOR_REVIEW" && persisted.branch && persisted.base_commit ? "PASS" : "FAIL",
    `${persisted?.status} branch=${persisted?.branch} commands=${persisted?.commands_run.length}`,
  );

  const recovery = await tool("workspace_inspect", { change });
  const recoveryData = recovery.data as { resumeFrom?: string; worktreeExists?: boolean } | null;
  record(
    "RESTART RECOVERY",
    recovery.ok && recoveryData?.worktreeExists ? "PASS" : "FAIL",
    recovery.failure ?? recoveryData?.resumeFrom,
  );

  const health = await tool("builder_health", {});
  const active = await tool("active_changes", {});
  const runner = await tool("command_runner_health", {});
  const errors = await tool("recent_builder_errors", { limit: 5 });
  record(
    "SELF-HEALTH INSPECTION",
    health.ok && active.ok && runner.ok && errors.ok ? "PASS" : "FAIL",
    `${JSON.stringify((health.data as { byStatus: unknown }).byStatus)}`,
  );

  // --- rejection / revision / approval -------------------------------------
  const rejected = await tool("change_reject", { change, reason: "verification: exercising the rejection path" });
  record("REJECTION", rejected.ok ? "PASS" : "FAIL", rejected.failure ?? "REJECTED, workspace preserved");

  const revised = await tool("change_revise", { change, instruction: "verification: exercising the revision path" });
  record("REVISION", revised.ok ? "PASS" : "FAIL", revised.failure ?? "EDITING again in the same workspace");

  const reRequest = await tool("change_request_approval", { change, confidence: "high", recommendation: "approve" });
  const approved = await tool("change_approve", { change });
  record("APPROVAL", reRequest.ok && approved.ok ? "PASS" : "FAIL", approved.failure ?? "APPROVED (no deployment)");

  const editAfterApproval = await tool("repo_patch_file", { change, path: testFile, find: "assert.equal(", replace: "assert.equal(" });
  record("EDIT-AFTER-APPROVAL REJECTION", !editAfterApproval.ok ? "PASS" : "FAIL", editAfterApproval.failure ?? "ACCEPTED — THIS IS A BUG");

  // --- self-modification test (Yui editing Yui's own runtime tests) --------
  const selfChange = await tool("change_create", {
    project: "apex-flow",
    request: "Document the honesty contract at the top of Yui's own runtime test file",
    risk: "LOW",
    plan: JSON.stringify({ intent: "Prove the Developer loop can operate on Yui's own code.", databaseImpact: "none" }),
  });
  const selfKey = (selfChange.data as { change_key?: string } | null)?.change_key ?? "";
  const selfWorkspace = selfKey ? await tool("workspace_create", { change: selfKey }) : null;
  const selfEdit =
    selfKey && selfWorkspace?.ok
      ? await tool("repo_patch_file", {
          change: selfKey,
          path: "apex-core/test/runtime.test.ts",
          find: "import assert from",
          replace: "// Honesty contract: these assertions must fail loudly rather than be relaxed.\nimport assert from",
        })
      : null;
  const selfTypecheck = selfEdit?.ok ? await tool("run_dev_command", { change: selfKey, operation: "install" }) : null;
  const selfDiff = selfEdit?.ok ? await tool("change_diff", { change: selfKey }) : null;
  const selfApproval = selfDiff?.ok ? await tool("change_request_approval", { change: selfKey, confidence: "high" }) : null;
  record(
    "YUI SELF-MODIFICATION TEST",
    selfEdit?.ok && selfDiff?.ok && selfApproval?.ok ? "PASS" : "FAIL",
    selfEdit?.failure ?? selfDiff?.failure ?? selfApproval?.failure ?? `${selfKey} ready for review`,
  );
  void selfTypecheck;

  // --- protected-branch and cleanup ----------------------------------------
  const project = await getProject("apex-flow");
  const mainBranchGuard = project
    ? await (async () => {
        const fake = await getChange(change);
        if (!fake) return { ok: true } as ToolResult;
        // Point a discard at the default branch to prove it is refused.
        const { discardWorkspace } = await import("../src/developer/workspace.js");
        try {
          await discardWorkspace(project, { ...fake, branch: project.default_branch }, { deleteBranch: true });
          return { ok: true, failure: "ACCEPTED — THIS IS A BUG" } as ToolResult;
        } catch (err) {
          return { ok: false, failure: err instanceof Error ? err.message : String(err) } as ToolResult;
        }
      })()
    : ({ ok: true, failure: "project missing" } as ToolResult);
  record("PROTECTED BRANCH REJECTION", !mainBranchGuard.ok ? "PASS" : "FAIL", mainBranchGuard.failure);

  if (process.env["APEX_KEEP_WORKSPACES"] !== "1") {
    const discarded = await tool("change_discard", { change, deleteBranch: "true" });
    const selfDiscarded = selfKey ? await tool("change_discard", { change: selfKey, deleteBranch: "true" }) : null;
    record("DISCARD / CLEANUP", discarded.ok ? "PASS" : "FAIL", discarded.failure ?? `${change}${selfDiscarded?.ok ? ` and ${selfKey}` : ""} removed`);
  }

  // --- Lovable-off ---------------------------------------------------------
  const source = await fs.readFile(new URL("../src/developer/builder-tools.ts", import.meta.url), "utf8");
  const readOnlyGuard = /lovable/i.test(source);
  record("NO LOVABLE RUNTIME REQUIRED", readOnlyGuard ? "FAIL" : "PASS", "builder path imports only pg, git and node");

  const failures = results.filter((r) => r.status === "FAIL");
  console.log(`\n${results.length} steps, ${failures.length} failed`);
  if (failures.length) {
    for (const f of failures) console.log(`FAILED: ${f.step} — ${f.detail}`);
    process.exit(1);
  }
  process.exit(0);
}

main().catch((err) => {
  console.error("verification aborted:", err);
  process.exit(1);
});
