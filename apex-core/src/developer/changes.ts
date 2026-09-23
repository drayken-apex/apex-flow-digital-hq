// Engineering change records.
//
// A change is the durable truth about a piece of development work. Nothing here
// infers state: status transitions are explicit, command runs are stored with
// their real exit codes, and a change whose workspace creation failed is marked
// FAILED rather than left looking usable.

import { one, query } from "../db.js";

export const CHANGE_STATUSES = [
  "DRAFT",
  "PLANNED",
  "EDITING",
  "TESTING",
  "READY_FOR_REVIEW",
  "APPROVED",
  "REJECTED",
  "FAILED",
  "DISCARDED",
] as const;
export type ChangeStatus = (typeof CHANGE_STATUSES)[number];

export const APPROVAL_STATUSES = ["PENDING", "REQUESTED", "APPROVED", "REJECTED", "DISCARDED"] as const;
export type ApprovalStatus = (typeof APPROVAL_STATUSES)[number];

export const RISK_LEVELS = ["LOW", "MEDIUM", "HIGH", "UNKNOWN"] as const;
export type RiskLevel = (typeof RISK_LEVELS)[number];

export type ChangePlan = {
  intent?: string;
  relevantFiles?: string[];
  dependencies?: string[];
  architectureImpact?: string;
  databaseImpact?: string;
  securityImplications?: string;
  tests?: string[];
  buildRequirements?: string[];
  rollback?: string;
  uncertainty?: string[];
};

export type ChangeRecord = {
  id: string;
  change_number: number;
  change_key: string;
  project_id: string;
  requested_by: string | null;
  request_text: string;
  plan: ChangePlan;
  risk_level: RiskLevel;
  workspace_path: string | null;
  branch: string | null;
  base_commit: string | null;
  status: ChangeStatus;
  files_changed: string[];
  files_created: string[];
  files_deleted: string[];
  commands_run: Array<Record<string, unknown>>;
  tests_run: Array<Record<string, unknown>>;
  test_results: Record<string, unknown>;
  build_result: Record<string, unknown>;
  dependency_changes: Array<Record<string, unknown>>;
  diff_summary: Record<string, unknown>;
  change_summary: Record<string, unknown>;
  approval_required: boolean;
  approval_status: ApprovalStatus;
  approved_by: string | null;
  approved_at: string | null;
  last_safe_step: string | null;
  failure_reason: string | null;
  iterations: number;
  created_at: string;
  updated_at: string;
};

/** Statuses a change may never leave: they are terminal until a new change is made. */
const TERMINAL: ChangeStatus[] = ["DISCARDED"];

export function validateChangeRequest(input: { projectId?: string; requestText?: string }): string[] {
  const problems: string[] = [];
  if (!input.projectId) problems.push("projectId is required");
  const text = (input.requestText ?? "").trim();
  if (text.length < 8) problems.push("requestText must describe the work (at least 8 characters)");
  if (text.length > 20000) problems.push("requestText exceeds 20000 characters");
  return problems;
}

export async function createChange(input: {
  projectId: string;
  requestedBy?: string | null;
  requestText: string;
  plan?: ChangePlan;
  riskLevel?: RiskLevel;
}): Promise<{ created: boolean; problems?: string[]; change?: ChangeRecord }> {
  const problems = validateChangeRequest(input);
  if (problems.length) return { created: false, problems };
  const risk: RiskLevel = RISK_LEVELS.includes(input.riskLevel as RiskLevel)
    ? (input.riskLevel as RiskLevel)
    : "UNKNOWN";
  const change = await one<ChangeRecord>(
    `insert into public.apex_changes (project_id, requested_by, request_text, plan, risk_level, status)
     values ($1,$2,$3,$4::jsonb,$5,$6)
     returning *`,
    [
      input.projectId,
      input.requestedBy ?? null,
      input.requestText.trim(),
      JSON.stringify(input.plan ?? {}),
      risk,
      input.plan && Object.keys(input.plan).length ? "PLANNED" : "DRAFT",
    ],
  );
  if (!change) return { created: false, problems: ["insert returned no row"] };
  return { created: true, change };
}

export async function getChange(keyOrId: string): Promise<ChangeRecord | null> {
  const value = (keyOrId ?? "").trim();
  if (!value) return null;
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
  return one<ChangeRecord>(
    isUuid
      ? `select * from public.apex_changes where id = $1`
      : `select * from public.apex_changes where upper(change_key) = upper($1)`,
    [value],
  );
}

export async function listChanges(filter: { status?: ChangeStatus; projectId?: string; limit?: number } = {}) {
  return query<ChangeRecord>(
    `select * from public.apex_changes
      where ($1::text is null or status = $1)
        and ($2::uuid is null or project_id = $2)
      order by updated_at desc
      limit $3`,
    [filter.status ?? null, filter.projectId ?? null, Math.min(filter.limit ?? 50, 200)],
  );
}

/** Applies an explicit patch. Refuses to reanimate a discarded change. */
export async function updateChange(
  id: string,
  patch: Partial<{
    status: ChangeStatus;
    plan: ChangePlan;
    riskLevel: RiskLevel;
    workspacePath: string | null;
    branch: string | null;
    baseCommit: string | null;
    filesChanged: string[];
    filesCreated: string[];
    filesDeleted: string[];
    testResults: Record<string, unknown>;
    buildResult: Record<string, unknown>;
    dependencyChanges: Array<Record<string, unknown>>;
    diffSummary: Record<string, unknown>;
    changeSummary: Record<string, unknown>;
    approvalStatus: ApprovalStatus;
    approvedBy: string | null;
    lastSafeStep: string;
    failureReason: string | null;
    iterations: number;
  }>,
): Promise<ChangeRecord | null> {
  const current = await one<ChangeRecord>(`select * from public.apex_changes where id = $1`, [id]);
  if (!current) return null;
  if (TERMINAL.includes(current.status) && patch.status && patch.status !== current.status) {
    throw new Error(`change ${current.change_key} is ${current.status} and cannot change status`);
  }

  const sets: string[] = [];
  const values: unknown[] = [];
  const set = (column: string, value: unknown, cast = "") => {
    values.push(value);
    sets.push(`${column} = $${values.length}${cast}`);
  };

  if (patch.status) set("status", patch.status);
  if (patch.plan) set("plan", JSON.stringify(patch.plan), "::jsonb");
  if (patch.riskLevel) set("risk_level", patch.riskLevel);
  if (patch.workspacePath !== undefined) set("workspace_path", patch.workspacePath);
  if (patch.branch !== undefined) set("branch", patch.branch);
  if (patch.baseCommit !== undefined) set("base_commit", patch.baseCommit);
  if (patch.filesChanged) set("files_changed", patch.filesChanged);
  if (patch.filesCreated) set("files_created", patch.filesCreated);
  if (patch.filesDeleted) set("files_deleted", patch.filesDeleted);
  if (patch.testResults) set("test_results", JSON.stringify(patch.testResults), "::jsonb");
  if (patch.buildResult) set("build_result", JSON.stringify(patch.buildResult), "::jsonb");
  if (patch.dependencyChanges) set("dependency_changes", JSON.stringify(patch.dependencyChanges), "::jsonb");
  if (patch.diffSummary) set("diff_summary", JSON.stringify(patch.diffSummary), "::jsonb");
  if (patch.changeSummary) set("change_summary", JSON.stringify(patch.changeSummary), "::jsonb");
  if (patch.approvalStatus) set("approval_status", patch.approvalStatus);
  if (patch.approvedBy !== undefined) set("approved_by", patch.approvedBy);
  if (patch.approvalStatus === "APPROVED") sets.push("approved_at = now()");
  if (patch.lastSafeStep) set("last_safe_step", patch.lastSafeStep);
  if (patch.failureReason !== undefined) set("failure_reason", patch.failureReason);
  if (patch.iterations !== undefined) set("iterations", patch.iterations);
  if (!sets.length) return current;

  values.push(id);
  return one<ChangeRecord>(
    `update public.apex_changes set ${sets.join(", ")} where id = $${values.length} returning *`,
    values,
  );
}

export type CommandRun = {
  id: string;
  change_id: string;
  operation: string;
  command: string;
  cwd: string;
  exit_code: number | null;
  ok: boolean;
  timed_out: boolean;
  not_configured: boolean;
  stdout: string | null;
  stderr: string | null;
  started_at: string;
  finished_at: string;
  duration_ms: number;
  actor: string | null;
};

/** Stores a real command execution. Output is truncated, never summarised away. */
export async function recordCommandRun(input: {
  changeId: string;
  operation: string;
  command: string;
  cwd: string;
  exitCode: number | null;
  ok: boolean;
  timedOut?: boolean;
  notConfigured?: boolean;
  stdout?: string;
  stderr?: string;
  startedAt: string;
  finishedAt: string;
  actor?: string | null;
}): Promise<void> {
  const duration = Math.max(0, new Date(input.finishedAt).getTime() - new Date(input.startedAt).getTime());
  try {
    await query(
      `insert into public.apex_change_commands
        (change_id, operation, command, cwd, exit_code, ok, timed_out, not_configured, stdout, stderr,
         started_at, finished_at, duration_ms, actor)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
      [
        input.changeId,
        input.operation,
        input.command,
        input.cwd,
        input.exitCode,
        input.ok,
        input.timedOut ?? false,
        input.notConfigured ?? false,
        (input.stdout ?? "").slice(-20000),
        (input.stderr ?? "").slice(-20000),
        input.startedAt,
        input.finishedAt,
        duration,
        input.actor ?? null,
      ],
    );
    await query(
      `update public.apex_changes
        set commands_run = commands_run || $2::jsonb
        where id = $1`,
      [
        input.changeId,
        JSON.stringify([
          {
            operation: input.operation,
            command: input.command,
            ok: input.ok,
            exitCode: input.exitCode,
            notConfigured: input.notConfigured ?? false,
            timedOut: input.timedOut ?? false,
            durationMs: duration,
            at: input.finishedAt,
          },
        ]),
      ],
    );
  } catch (err) {
    // An unrecorded command run is a real problem; it must be visible, not hidden.
    console.error("[builder] failed to record command run", err);
  }
}

export async function commandRuns(changeId: string, limit = 50): Promise<CommandRun[]> {
  return query<CommandRun>(
    `select * from public.apex_change_commands where change_id = $1 order by created_at desc limit $2`,
    [changeId, Math.min(limit, 200)],
  );
}

export async function recentCommandRuns(limit = 25): Promise<CommandRun[]> {
  return query<CommandRun>(
    `select * from public.apex_change_commands order by created_at desc limit $1`,
    [Math.min(limit, 100)],
  );
}
