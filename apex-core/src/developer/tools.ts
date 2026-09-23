// Developer tool surface.
//
// Typed, permissioned, audited. Read tools live here; planning, isolated
// workspaces, file modification, the command runner, diffs and approval live in
// builder-tools.ts and are dispatched from the same place so they share one
// permission ladder and one audit trail. Nothing here deploys anything.

import type { ToolResult, ToolSpec } from "../yui/contracts.js";
import type { Identity } from "../auth/identity.js";

/** The verified identity fields that end up in the audit log. */
type AuditIdentity = Pick<Identity, "email" | "role" | "organization_id" | "auth_source">;
import { BUILDER_TOOLS, runBuilderTool } from "./builder-tools.js";
import { getProject, listProjects, recordDeveloperAction, registerProject } from "./projects.js";
import {
  RepoAccessError,
  repoFindDefinition,
  repoReadFile,
  repoReadRange,
  repoSearch,
  repoStatus,
  repoTree,
} from "./repo.js";

const READ_TOOLS: ToolSpec[] = [
  {
    name: "repo_register",
    version: "1.0.0",
    purpose: "Register or update an authorized repository with its commands and sandbox boundaries.",
    permission: "OWNER_ONLY",
    input: { slug: "string", name: "string", repositoryPath: "string" },
    reversible: true,
    failures: ["validation_failed", "database_unreachable"],
  },
  {
    name: "repo_list",
    version: "1.0.0",
    purpose: "List every repository Yui is authorized to work on.",
    permission: "READ",
    input: {},
    reversible: true,
    failures: ["database_unreachable"],
  },
  {
    name: "repo_status",
    version: "1.0.0",
    purpose: "Report branch, HEAD commit and uncommitted changes for a registered repository.",
    permission: "READ",
    input: { project: "string" },
    reversible: true,
    failures: ["project_not_registered", "repository_unreachable", "not_a_git_repository"],
  },
  {
    name: "repo_tree",
    version: "1.0.0",
    purpose: "List files and directories inside a registered repository, excluding build output.",
    permission: "READ",
    input: { project: "string", path: "string?", depth: "string?" },
    reversible: true,
    failures: ["project_not_registered", "path_escapes_repository", "path_protected"],
  },
  {
    name: "repo_search",
    version: "1.0.0",
    purpose: "Search source text in a registered repository and return file/line matches.",
    permission: "READ",
    input: { project: "string", pattern: "string", extensions: "string?" },
    reversible: true,
    failures: ["project_not_registered", "invalid_pattern", "result_truncated"],
  },
  {
    name: "repo_read_file",
    version: "1.0.0",
    purpose: "Read a whole source file from a registered repository.",
    permission: "READ",
    input: { project: "string", path: "string" },
    reversible: true,
    failures: ["project_not_registered", "file_not_found", "path_protected", "content_truncated"],
  },
  {
    name: "repo_read_range",
    version: "1.0.0",
    purpose: "Read a specific line range from a file in a registered repository.",
    permission: "READ",
    input: { project: "string", path: "string", firstLine: "string", lastLine: "string" },
    reversible: true,
    failures: ["project_not_registered", "file_not_found", "path_protected"],
  },
  {
    name: "repo_find_definition",
    version: "1.0.0",
    purpose: "Locate candidate declarations of a symbol. Syntactic, reported as an observation.",
    permission: "READ",
    input: { project: "string", symbol: "string" },
    reversible: true,
    failures: ["project_not_registered", "no_candidates_found"],
  },
];

/** One catalogue: read tools plus the builder tools. */
export const DEVELOPER_TOOLS: ToolSpec[] = [...READ_TOOLS, ...BUILDER_TOOLS];

function fail(name: string, failure: string, grade: ToolResult["grade"] = "TOOL_FAILURE"): ToolResult {
  return { ok: false, grade, data: null, source: name, observedAt: new Date().toISOString(), failure };
}

function str(args: Record<string, unknown>, key: string): string {
  const v = args[key];
  return v === undefined || v === null ? "" : String(v);
}

/**
 * Runs a developer tool. Always returns a graded result and always writes an
 * audit row, including on failure.
 */
export async function runDeveloperTool(
  name: string,
  args: Record<string, unknown>,
  actor?: string | null,
  identity?: AuditIdentity | null,
): Promise<ToolResult> {
  // Identity fields come from the server-side resolution, never from the caller.
  const audited = {
    actor: actor ?? null,
    actorEmail: identity?.email ?? null,
    actorRole: identity?.role ?? null,
    organizationId: identity?.organization_id ?? null,
    authSource: identity?.auth_source ?? null,
  };
  const spec = DEVELOPER_TOOLS.find((t) => t.name === name);
  if (!spec) return fail(name, `unknown developer tool: ${name}`);
  const observedAt = new Date().toISOString();

  // Builder tools own their own routing; they still land in the shared audit log.
  if (BUILDER_TOOLS.some((t) => t.name === name)) {
    const { result, projectId } = await runBuilderTool(name, args, actor);
    await recordDeveloperAction({
      projectId,
      toolName: name,
      permission: spec.permission,
      args,
      ok: result.ok,
      grade: result.grade,
      failure: result.failure,
      ...audited,
    });
    return result;
  }

  let result: ToolResult;
  let projectId: string | null = null;

  try {
    if (name === "repo_register") {
      const outcome = await registerProject({
        slug: str(args, "slug"),
        name: str(args, "name"),
        repositoryPath: str(args, "repositoryPath"),
        gitRemote: str(args, "gitRemote") || null,
        defaultBranch: str(args, "defaultBranch") || undefined,
        authorizationPolicy: (str(args, "authorizationPolicy") || undefined) as never,
        registeredBy: actor ?? null,
      });
      projectId = outcome.project?.id ?? null;
      result = outcome.registered
        ? { ok: true, grade: "VERIFIED_DATABASE_FACT", data: outcome.project, source: "apex_projects", observedAt }
        : fail(name, `validation_failed: ${outcome.problems?.join("; ")}`);
    } else if (name === "repo_list") {
      const projects = await listProjects();
      result = {
        ok: true,
        grade: "VERIFIED_DATABASE_FACT",
        data: { count: projects.length, projects },
        source: "apex_projects",
        observedAt,
      };
    } else {
      const project = await getProject(str(args, "project"));
      if (!project) {
        result = fail(name, `project_not_registered: ${str(args, "project") || "(missing)"}`, "UNKNOWN");
      } else {
        projectId = project.id;
        switch (name) {
          case "repo_status": {
            const status = await repoStatus(project);
            result = status.reachable
              ? { ok: true, grade: "OBSERVATION", data: status, source: project.repository_path, observedAt }
              : fail(name, `repository_unreachable: ${status.detail}`, "UNKNOWN");
            break;
          }
          case "repo_tree": {
            const depth = Number(str(args, "depth") || 2);
            const data = await repoTree(project, str(args, "path") || ".", Number.isFinite(depth) ? depth : 2);
            result = { ok: true, grade: "OBSERVATION", data, source: project.repository_path, observedAt };
            break;
          }
          case "repo_search": {
            const extensions = str(args, "extensions")
              .split(",")
              .map((e) => e.trim())
              .filter(Boolean);
            const data = await repoSearch(project, str(args, "pattern"), {
              globExtensions: extensions.length ? extensions : undefined,
            });
            result = { ok: true, grade: "OBSERVATION", data, source: project.repository_path, observedAt };
            break;
          }
          case "repo_read_file": {
            const data = await repoReadFile(project, str(args, "path"));
            result = { ok: true, grade: "VERIFIED_DATABASE_FACT", data, source: project.repository_path, observedAt };
            break;
          }
          case "repo_read_range": {
            const data = await repoReadRange(
              project,
              str(args, "path"),
              Number(str(args, "firstLine") || 1),
              Number(str(args, "lastLine") || 200),
            );
            result = { ok: true, grade: "VERIFIED_DATABASE_FACT", data, source: project.repository_path, observedAt };
            break;
          }
          case "repo_find_definition": {
            const data = await repoFindDefinition(project, str(args, "symbol"));
            result = data.candidates.length
              ? { ok: true, grade: "OBSERVATION", data, source: project.repository_path, observedAt }
              : { ok: false, grade: "UNKNOWN", data, source: project.repository_path, observedAt, failure: "no_candidates_found" };
            break;
          }
          default:
            result = fail(name, "unrouted developer tool");
        }
      }
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    result = fail(name, err instanceof RepoAccessError ? `access_refused: ${message}` : message);
  }

  await recordDeveloperAction({
    projectId,
    toolName: name,
    permission: spec.permission,
    args,
    ok: result.ok,
    grade: result.grade,
    failure: result.failure,
    ...audited,
  });

  return result;
}
