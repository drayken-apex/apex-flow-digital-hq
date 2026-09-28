// Project / repository registry.
//
// Yui Developer works on repositories the owner explicitly registers. Apex Flow
// Solutions is simply the first row. Nothing about this module is
// Apex-specific: name, commands, sandbox boundaries and authorization policy
// all travel with the project.

import { one, query } from "../db.js";
import path from "node:path";
import { PERMISSION_LEVELS, type PermissionLevel } from "../yui/contracts.js";

export type ProjectRecord = {
  id: string;
  slug: string;
  name: string;
  repository_path: string;
  git_remote: string | null;
  default_branch: string;
  languages: string[];
  frameworks: string[];
  package_manager: string | null;
  database_type: string | null;
  allowed_write_paths: string[];
  protected_paths: string[];
  development_commands: string[];
  test_commands: string[];
  build_commands: string[];
  /** Approved command per operation: install, format, lint, typecheck, test, test_file, build, dev. */
  commands: Record<string, string | undefined>;
  preview_configuration: Record<string, unknown>;
  deployment_configuration: Record<string, unknown>;
  authorization_policy: PermissionLevel;
  infrastructure_relationships: Record<string, unknown>;
  project_knowledge: string | null;
  created_at: string;
  updated_at: string;
};

export type RegisterProjectInput = {
  slug: string;
  name: string;
  repositoryPath: string;
  gitRemote?: string | null;
  defaultBranch?: string;
  languages?: string[];
  frameworks?: string[];
  packageManager?: string | null;
  databaseType?: string | null;
  allowedWritePaths?: string[];
  protectedPaths?: string[];
  developmentCommands?: string[];
  testCommands?: string[];
  buildCommands?: string[];
  commands?: Record<string, string>;
  previewConfiguration?: Record<string, unknown>;
  deploymentConfiguration?: Record<string, unknown>;
  authorizationPolicy?: PermissionLevel;
  infrastructureRelationships?: Record<string, unknown>;
  projectKnowledge?: string | null;
  registeredBy?: string | null;
};

const SLUG = /^[a-z0-9][a-z0-9-]{1,60}$/;

/** Validation happens before the database so bad rows never exist. */
export function validateRegistration(input: RegisterProjectInput): string[] {
  const problems: string[] = [];
  if (!SLUG.test(input.slug ?? "")) problems.push("slug must be lowercase letters, digits and hyphens");
  if (!input.name?.trim()) problems.push("name is required");
  if (!input.repositoryPath || !(path.posix.isAbsolute(input.repositoryPath) || path.win32.isAbsolute(input.repositoryPath))) problems.push("repositoryPath must be an absolute path");
  if (input.repositoryPath?.includes("..")) problems.push("repositoryPath must not contain ..");
  if (input.authorizationPolicy && !PERMISSION_LEVELS.includes(input.authorizationPolicy)) {
    problems.push(`authorizationPolicy must be one of: ${PERMISSION_LEVELS.join(", ")}`);
  }
  for (const p of [...(input.allowedWritePaths ?? []), ...(input.protectedPaths ?? [])]) {
    if (path.posix.isAbsolute(p) || path.win32.isAbsolute(p) || p.includes("..")) problems.push(`sandbox path must be repository-relative: ${p}`);
  }
  return problems;
}

export async function registerProject(
  input: RegisterProjectInput,
): Promise<{ registered: boolean; project?: ProjectRecord; problems?: string[] }> {
  const problems = validateRegistration(input);
  if (problems.length) return { registered: false, problems };

  const project = await one<ProjectRecord>(
    `insert into public.apex_projects
       (slug, name, repository_path, git_remote, default_branch, languages, frameworks,
        package_manager, database_type, allowed_write_paths, protected_paths,
        development_commands, test_commands, build_commands, commands,
        preview_configuration, deployment_configuration, authorization_policy,
        infrastructure_relationships, project_knowledge, registered_by)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15::jsonb,$16,$17,$18,$19,$20,$21)
     on conflict (slug) do update set
       name = excluded.name,
       repository_path = excluded.repository_path,
       git_remote = excluded.git_remote,
       default_branch = excluded.default_branch,
       languages = excluded.languages,
       frameworks = excluded.frameworks,
       package_manager = excluded.package_manager,
       database_type = excluded.database_type,
       allowed_write_paths = excluded.allowed_write_paths,
       protected_paths = excluded.protected_paths,
       development_commands = excluded.development_commands,
       test_commands = excluded.test_commands,
       build_commands = excluded.build_commands,
       commands = excluded.commands,
       preview_configuration = excluded.preview_configuration,
       deployment_configuration = excluded.deployment_configuration,
       authorization_policy = excluded.authorization_policy,
       infrastructure_relationships = excluded.infrastructure_relationships,
       project_knowledge = excluded.project_knowledge,
       updated_at = now()
     returning *`,
    [
      input.slug,
      input.name.trim(),
      input.repositoryPath,
      input.gitRemote ?? null,
      input.defaultBranch ?? "main",
      input.languages ?? [],
      input.frameworks ?? [],
      input.packageManager ?? null,
      input.databaseType ?? null,
      input.allowedWritePaths ?? [],
      input.protectedPaths ?? [],
      input.developmentCommands ?? [],
      input.testCommands ?? [],
      input.buildCommands ?? [],
      JSON.stringify(input.commands ?? {}),
      JSON.stringify(input.previewConfiguration ?? {}),
      JSON.stringify(input.deploymentConfiguration ?? {}),
      input.authorizationPolicy ?? "READ",
      JSON.stringify(input.infrastructureRelationships ?? {}),
      input.projectKnowledge ?? null,
      input.registeredBy ?? null,
    ],
  );
  return { registered: true, project: project ?? undefined };
}

export async function listProjects(): Promise<ProjectRecord[]> {
  return query<ProjectRecord>(`select * from public.apex_projects order by name asc`);
}

export async function getProject(slugOrId: string): Promise<ProjectRecord | null> {
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(slugOrId);
  return one<ProjectRecord>(
    isUuid
      ? `select * from public.apex_projects where id = $1`
      : `select * from public.apex_projects where slug = $1`,
    [slugOrId],
  );
}

/** Audit record. Written for every repository tool call, success or failure. */
export async function recordDeveloperAction(input: {
  projectId?: string | null;
  toolName: string;
  permission: PermissionLevel;
  args: Record<string, unknown>;
  ok: boolean;
  grade: string;
  failure?: string;
  actor?: string | null;
  actorEmail?: string | null;
  actorRole?: string | null;
  organizationId?: string | null;
  authSource?: string | null;
}): Promise<void> {
  try {
    await query(
      `insert into public.apex_developer_actions
         (project_id, tool_name, permission, arguments, ok, grade, failure, actor,
          actor_email, actor_role, organization_id, auth_source)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
      [
        input.projectId ?? null,
        input.toolName,
        input.permission,
        JSON.stringify(input.args).slice(0, 8000),
        input.ok,
        input.grade,
        input.failure ?? null,
        input.actor ?? null,
        input.actorEmail ?? null,
        input.actorRole ?? null,
        input.organizationId ?? null,
        input.authSource ?? null,
      ],
    );
  } catch (err) {
    // An unwritable audit log must be visible, not swallowed silently.
    console.error(
      JSON.stringify({ level: "error", message: "developer_audit_write_failed", detail: String(err).slice(0, 300) }),
    );
  }
}

export async function recentDeveloperActions(limit = 50) {
  return query(
    `select * from public.apex_developer_actions order by created_at desc limit $1`,
    [Math.min(Math.max(limit, 1), 200)],
  );
}

/**
 * Registers the repository this Apex Core instance is configured to develop.
 *
 * Nothing is guessed: with APEX_PROJECT_PATH unset, the registry stays empty and
 * the console says so. With it set, the row is created (or refreshed) at startup
 * so the owner does not have to register the repository by hand after a restart.
 * Only commands that are actually configured are approved — an unset build
 * command stays unset and is reported NOT_CONFIGURED rather than invented.
 */
export async function ensureBootstrapProject(): Promise<{
  registered: boolean;
  slug?: string;
  detail: string;
}> {
  const { env } = await import("../env.js");
  if (!env.projectPath) {
    return {
      registered: false,
      detail:
        "APEX_PROJECT_PATH is not set, so no repository was registered. Set it to the absolute repository path on this machine.",
    };
  }
  const commands: Record<string, string> = {};
  for (const [op, value] of Object.entries(env.projectCommands)) {
    if (value) commands[op] = value;
  }
  const outcome = await registerProject({
    slug: env.projectSlug,
    name: env.projectName,
    repositoryPath: env.projectPath,
    defaultBranch: env.projectBranch,
    packageManager: env.projectCommands.install?.split(/\s+/)[0] ?? null,
    allowedWritePaths: env.projectWritePaths,
    protectedPaths: env.projectProtectedPaths,
    commands,
    authorizationPolicy: "HIGH_IMPACT_APPROVAL_REQUIRED",
    projectKnowledge:
      "Registered from Apex Core configuration at startup. Secret-bearing and generated paths are protected.",
  });
  if (!outcome.registered) {
    return { registered: false, detail: `registration refused: ${(outcome.problems ?? []).join("; ")}` };
  }
  return {
    registered: true,
    slug: env.projectSlug,
    detail: `registered ${env.projectPath} with commands: ${Object.keys(commands).join(", ") || "none configured"}`,
  };
}
