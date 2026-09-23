// Builder safety contracts. These run without a database or a repository:
// they prove the refusals happen before anything is touched.

import assert from "node:assert/strict";
import test from "node:test";
import os from "node:os";
import path from "node:path";

import { BUILDER_TOOLS, buildChangeSummary } from "../src/developer/builder-tools.js";
import { CHANGE_STATUSES, validateChangeRequest, type ChangeRecord } from "../src/developer/changes.js";
import { OPERATIONS, configuredCommand, runOperation } from "../src/developer/commands.js";
import { resolveWritable } from "../src/developer/edit.js";
import { RepoAccessError } from "../src/developer/repo.js";
import { branchNameFor, isProtectedBranch, workspaceRoot } from "../src/developer/workspace.js";
import type { ProjectRecord } from "../src/developer/projects.js";
import { PERMISSION_LEVELS } from "../src/yui/contracts.js";

const repoRoot = path.resolve(import.meta.dirname, "..");

const project: ProjectRecord = {
  id: "00000000-0000-0000-0000-000000000001",
  slug: "fixture",
  name: "Fixture project",
  repository_path: repoRoot,
  git_remote: null,
  default_branch: "main",
  languages: ["typescript"],
  frameworks: [],
  package_manager: "npm",
  database_type: "postgres",
  allowed_write_paths: ["src", "test"],
  protected_paths: [".env", "node_modules"],
  development_commands: [],
  test_commands: ["npm test"],
  build_commands: [],
  commands: { test: "npm test", typecheck: "npx tsc --noEmit", lint: "rm -rf /" },
  preview_configuration: {},
  deployment_configuration: {},
  authorization_policy: "SANDBOX_EXECUTE",
  infrastructure_relationships: {},
  project_knowledge: null,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

function changeFixture(patch: Partial<ChangeRecord> = {}): ChangeRecord {
  return {
    id: "00000000-0000-0000-0000-0000000000aa",
    change_number: 42,
    change_key: "YUI-0042",
    project_id: project.id,
    requested_by: null,
    request_text: "Fix memory validation so blank facts are refused",
    plan: {},
    risk_level: "LOW",
    workspace_path: path.join(workspaceRoot(), "YUI-0042"),
    branch: "yui/YUI-0042-fix-memory-validation",
    base_commit: "0".repeat(40),
    status: "EDITING",
    files_changed: [],
    files_created: [],
    files_deleted: [],
    commands_run: [],
    tests_run: [],
    test_results: {},
    build_result: {},
    dependency_changes: [],
    diff_summary: {},
    change_summary: {},
    approval_required: true,
    approval_status: "PENDING",
    approved_by: null,
    approved_at: null,
    last_safe_step: null,
    failure_reason: null,
    iterations: 0,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    ...patch,
  };
}

test("every builder tool declares permission, purpose and failure modes", () => {
  for (const tool of BUILDER_TOOLS) {
    assert.ok(PERMISSION_LEVELS.includes(tool.permission), `${tool.name} permission invalid`);
    assert.ok(tool.purpose.length > 10, `${tool.name} purpose too thin`);
    assert.ok(tool.failures.length > 0, `${tool.name} declares no failures`);
  }
});

test("approval and discard are OWNER_ONLY; edits are sandbox-gated", () => {
  const perm = (name: string) => BUILDER_TOOLS.find((t) => t.name === name)?.permission;
  assert.equal(perm("change_approve"), "OWNER_ONLY");
  assert.equal(perm("change_reject"), "OWNER_ONLY");
  assert.equal(perm("change_discard"), "OWNER_ONLY");
  for (const name of ["repo_create_file", "repo_patch_file", "repo_write_file", "repo_delete_file", "run_dev_command"]) {
    assert.equal(perm(name), "SANDBOX_EXECUTE", `${name} must be sandbox-gated`);
  }
});

test("no builder tool deploys or mutates production", () => {
  for (const tool of BUILDER_TOOLS) {
    assert.ok(!/deploy|rollback|production|restart_service/i.test(tool.name), `${tool.name} exceeds this phase`);
  }
});

test("a change request must actually describe the work", () => {
  assert.deepEqual(validateChangeRequest({ projectId: project.id, requestText: "Add a regression test" }), []);
  assert.ok(validateChangeRequest({ requestText: "x" }).length >= 2);
});

test("change statuses include the full lifecycle", () => {
  for (const status of ["DRAFT", "PLANNED", "EDITING", "TESTING", "READY_FOR_REVIEW", "APPROVED", "REJECTED", "FAILED", "DISCARDED"]) {
    assert.ok(CHANGE_STATUSES.includes(status as never), `${status} missing`);
  }
});

test("branch names are namespaced to yui/ and protected branches are refused", () => {
  const branch = branchNameFor(changeFixture());
  assert.match(branch, /^yui\/YUI-0042-/);
  assert.equal(isProtectedBranch(project, branch), false);
  for (const protectedBranch of ["main", "master", "production", "MAIN", "feature/other"]) {
    assert.equal(isProtectedBranch(project, protectedBranch), true, `${protectedBranch} must be protected`);
  }
});

test("writes are refused outside allowed paths, on protected paths and on the main tree", async () => {
  const change = changeFixture();
  await assert.rejects(() => resolveWritable(project, change, "../../etc/passwd"), RepoAccessError);
  await assert.rejects(() => resolveWritable(project, change, ".env"), RepoAccessError);
  await assert.rejects(() => resolveWritable(project, change, "package.json"), RepoAccessError); // readable, not writable
  await assert.rejects(
    () => resolveWritable(project, changeFixture({ workspace_path: repoRoot }), "src/index.ts"),
    /main working tree/,
  );
  await assert.rejects(
    () => resolveWritable(project, changeFixture({ workspace_path: null }), "src/index.ts"),
    /no isolated workspace/,
  );
  await assert.rejects(
    () => resolveWritable(project, changeFixture({ status: "APPROVED" }), "src/index.ts"),
    /APPROVED/,
  );
});

test("an unconfigured operation is reported NOT_CONFIGURED, never guessed", () => {
  assert.equal(configuredCommand(project, "format"), null);
  assert.equal(configuredCommand(project, "install"), null);
  assert.equal(configuredCommand(project, "test"), "npm test");
  assert.equal(configuredCommand(project, "test_file", "test/x.test.ts"), "npm test test/x.test.ts");
});

test("the runner refuses a command the allowlist does not permit", async () => {
  const change = changeFixture({ workspace_path: os.tmpdir() });
  const outcome = await runOperation({ project, change, operation: "lint" });
  assert.equal(outcome.status, "REFUSED");
  assert.match(outcome.detail ?? "", /executable not allowed/);
});

test("the runner refuses to run in the main working tree", async () => {
  const outcome = await runOperation({ project, change: changeFixture({ workspace_path: repoRoot }), operation: "test" });
  assert.equal(outcome.status, "REFUSED");
  assert.match(outcome.detail ?? "", /main working tree/);
});

test("the runner refuses when there is no workspace", async () => {
  const outcome = await runOperation({ project, change: changeFixture({ workspace_path: null }), operation: "test" });
  assert.equal(outcome.status, "REFUSED");
});

test("approved operations are a fixed list", () => {
  assert.deepEqual([...OPERATIONS], ["install", "format", "lint", "typecheck", "test", "test_file", "build", "script"]);
});

test("the change summary reports NOT RUN and NOT CONFIGURED honestly", () => {
  const summary = buildChangeSummary(
    changeFixture(),
    {
      baseCommit: "abc",
      branch: "yui/YUI-0042",
      filesChanged: ["src/a.ts"],
      filesCreated: [],
      filesDeleted: [],
      additions: 3,
      deletions: 1,
      perFile: [{ path: "src/a.ts", status: "M", additions: 3, deletions: 1 }],
      dependencyManifestsTouched: [],
      databaseMigrationsTouched: [],
      configurationTouched: [],
      patch: "",
      patchTruncated: false,
    },
    [
      { operation: "test", ok: true, exit_code: 0 },
      { operation: "build", ok: false, not_configured: true, exit_code: null },
    ],
    {},
  );
  assert.equal(summary["testResult"], "PASS");
  assert.equal(summary["buildResult"], "NOT CONFIGURED");
  assert.equal(summary["typecheckResult"], "NOT RUN");
  assert.equal(summary["approvalState"], "AWAITING OWNER APPROVAL");
  assert.match(String(summary["rollbackMethod"]), /discard the worktree/);
});
