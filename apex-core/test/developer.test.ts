// Developer-platform contracts. These run without a database.
//
//   cd apex-core && npm test

import assert from "node:assert/strict";
import test from "node:test";
import path from "node:path";

import { DEVELOPER_TOOLS, runDeveloperTool } from "../src/developer/tools.js";
import { validateRegistration } from "../src/developer/projects.js";
import type { ProjectRecord } from "../src/developer/projects.js";
import {
  RepoAccessError,
  isWritable,
  repoReadFile,
  repoSearch,
  repoTree,
  resolveInside,
} from "../src/developer/repo.js";
import { PERMISSION_LEVELS } from "../src/yui/contracts.js";
import { TOOL_REGISTRY } from "../src/yui/runtime.js";

const repoRoot = path.resolve(import.meta.dirname, "..");

const project: ProjectRecord = {
  id: "00000000-0000-0000-0000-000000000001",
  slug: "apex-core-self",
  name: "Apex Core (test fixture)",
  repository_path: repoRoot,
  git_remote: null,
  default_branch: "main",
  languages: ["typescript"],
  frameworks: ["hono"],
  package_manager: "npm",
  database_type: "postgres",
  allowed_write_paths: ["src"],
  protected_paths: [".env", "node_modules"],
  development_commands: ["npm run dev"],
  test_commands: ["npm test"],
  build_commands: ["npm run typecheck"],
  commands: { test: "npm test", typecheck: "npx tsc --noEmit" },
  preview_configuration: {},
  deployment_configuration: {},
  authorization_policy: "READ",
  infrastructure_relationships: {},
  project_knowledge: null,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

test("every developer tool declares permission, purpose and failure modes", () => {
  for (const tool of DEVELOPER_TOOLS) {
    assert.ok(PERMISSION_LEVELS.includes(tool.permission), `${tool.name} has an invalid permission`);
    assert.ok(tool.purpose.length > 10);
    assert.ok(tool.failures.length > 0, `${tool.name} declares no failure modes`);
  }
});

test("registering a repository is OWNER_ONLY", () => {
  const spec = DEVELOPER_TOOLS.find((t) => t.name === "repo_register");
  assert.equal(spec?.permission, "OWNER_ONLY");
});

test("developer tools are part of the single Yui tool registry", () => {
  for (const tool of DEVELOPER_TOOLS) {
    assert.ok(TOOL_REGISTRY.some((t) => t.name === tool.name), `${tool.name} missing from TOOL_REGISTRY`);
  }
});

test("registration refuses relative roots, bad slugs and absolute sandbox paths", () => {
  assert.deepEqual(validateRegistration({ slug: "apex", name: "Apex", repositoryPath: "/srv/apex" }), []);
  assert.deepEqual(validateRegistration({ slug: "apex", name: "Apex", repositoryPath: "C:\\Apex\\repo" }), []);
  assert.ok(validateRegistration({ slug: "apex", name: "Apex", repositoryPath: "C:\\Apex\\repo", allowedWritePaths: ["C:\\Windows"] }).length > 0);
  const problems = validateRegistration({
    slug: "Bad Slug",
    name: "",
    repositoryPath: "relative/path",
    allowedWritePaths: ["/etc"],
    protectedPaths: ["../secrets"],
  });
  assert.ok(problems.length >= 4, problems.join("; "));
});

test("paths cannot escape the repository and protected paths are refused", () => {
  assert.equal(resolveInside(project, "src/index.ts"), path.join(repoRoot, "src/index.ts"));
  assert.throws(() => resolveInside(project, "../../etc/passwd"), RepoAccessError);
  assert.throws(() => resolveInside(project, ".env"), RepoAccessError);
  assert.throws(() => resolveInside(project, "node_modules/hono/package.json"), RepoAccessError);
});

test("write permission follows allowed_write_paths only", () => {
  assert.equal(isWritable(project, "src/index.ts"), true);
  assert.equal(isWritable(project, "package.json"), false);
});

test("reading a real file returns real content", async () => {
  const file = await repoReadFile(project, "package.json");
  assert.match(file.content, /apex-core-api/);
  assert.ok(file.bytes > 0);
});

test("search returns file and line evidence, not a summary", async () => {
  const result = await repoSearch(project, "runDeveloperTool", { globExtensions: [".ts"] });
  assert.ok(result.matches.length > 0);
  for (const m of result.matches) {
    assert.ok(m.line > 0);
    assert.ok(!m.path.startsWith("/"), "matches must be repository-relative");
  }
});

test("tree excludes dependency and build output directories", async () => {
  const tree = await repoTree(project, ".", 1);
  assert.ok(tree.entries.length > 0);
  assert.ok(!tree.entries.some((e) => e.path.startsWith("node_modules")));
});

test("an unknown developer tool fails loudly", async () => {
  const result = await runDeveloperTool("repo_delete_everything", {});
  assert.equal(result.ok, false);
  assert.equal(result.grade, "TOOL_FAILURE");
  assert.match(result.failure ?? "", /unknown developer tool/);
});
