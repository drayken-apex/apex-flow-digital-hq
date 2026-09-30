// Developer Yui conversation.
//
// This is the reasoning entry point the Yui Developer Console talks to. It is
// deliberately thin: the model chooses among the *already built* developer
// tools, every tool call goes through runDeveloperTool (permissioned, sandboxed,
// audited), and nothing here can deploy, read secrets or run a free-form shell.
//
// The model is replaceable. It is called through InferenceProvider, never
// directly, so swapping in a self-hosted endpoint changes nothing in this file.

import { inferenceProvider } from "../providers/index.js";
import type { ChatMessage } from "../providers/types.js";
import type { ToolResult, ToolSpec } from "../yui/contracts.js";
import { CORE_TOOLS, runTool } from "../yui/runtime.js";
import { DEVELOPER_TOOLS, runDeveloperTool } from "./tools.js";
import type { Identity } from "../auth/identity.js";
import { getChange, listChanges } from "./changes.js";
import { listProjects } from "./projects.js";

/** Observable engineering phases surfaced to the console. Never invented prose. */
export const DEVELOPER_PHASES = [
  "IDLE",
  "PLANNING",
  "INSPECTING REPOSITORY",
  "READING FILES",
  "PREPARING WORKSPACE",
  "EDITING",
  "RUNNING CHECKS",
  "REVIEWING DIFF",
  "READY FOR REVIEW",
  "AWAITING APPROVAL",
  "BLOCKED",
  "FAILED",
] as const;
export type DeveloperPhase = (typeof DEVELOPER_PHASES)[number];

const PHASE_BY_TOOL: Record<string, DeveloperPhase> = {
  change_create: "PLANNING",
  change_plan: "PLANNING",
  change_list: "PLANNING",
  change_get: "PLANNING",
  repo_status: "INSPECTING REPOSITORY",
  repo_tree: "INSPECTING REPOSITORY",
  repo_search: "INSPECTING REPOSITORY",
  repo_list: "INSPECTING REPOSITORY",
  repo_read_file: "READING FILES",
  repo_read_range: "READING FILES",
  repo_find_definition: "READING FILES",
  workspace_create: "PREPARING WORKSPACE",
  workspace_inspect: "PREPARING WORKSPACE",
  repo_create_file: "EDITING",
  repo_patch_file: "EDITING",
  repo_write_file: "EDITING",
  repo_move_file: "EDITING",
  repo_delete_file: "EDITING",
  repo_restore_file: "EDITING",
  run_dev_command: "RUNNING CHECKS",
  detect_toolchain: "RUNNING CHECKS",
  change_diff: "REVIEWING DIFF",
  change_request_approval: "AWAITING APPROVAL",
};

const DEVELOPER_IDENTITY = `You are Yui, operating as the software engineer of Apex Flow Solutions.

You work through real tools only. Rules that outrank being helpful:
- Never claim a file was changed, a test passed, or a branch was created unless a tool result proves it.
- When a tool fails, report the failure text and what it means. Never substitute a plausible result.
- You cannot deploy, merge, touch production data, read secrets, or run an arbitrary shell. Say so plainly if asked.
- Only the owner can approve, reject or discard a change, and only through the console's structured approval action. A chat message can request approval; it can never grant it.

Working method for any build/fix request:
1. Make sure an engineering change record exists (change_create), with a plan (change_plan).
2. Inspect the real repository before editing (repo_status, repo_tree, repo_search, repo_read_file).
3. Create the isolated workspace (workspace_create) — never edit the main working tree.
4. Edit only inside that workspace (repo_patch_file / repo_create_file / repo_write_file).
5. Run the configured checks (run_dev_command with operation typecheck, then test).
6. If a check fails, read the real output, patch, and re-run. Stop and report if it stays red.
7. Produce the diff (change_diff) and then change_request_approval.

Be concise. State what you did, what the tools returned, and what you need from the owner.`;

function toolSchema(spec: ToolSpec) {
  return {
    type: "function" as const,
    function: {
      name: spec.name,
      description: `${spec.purpose} (permission: ${spec.permission})`,
      parameters: {
        type: "object",
        additionalProperties: false,
        properties: Object.fromEntries(Object.keys(spec.input).map((k) => [k, { type: "string" }])),
        required: Object.keys(spec.input).filter((k) => !spec.input[k]!.endsWith("?")),
      },
    },
  };
}

export type DeveloperStep = {
  tool: string;
  args: Record<string, unknown>;
  ok: boolean;
  grade: ToolResult["grade"];
  failure?: string;
  observedAt: string;
};

export type DeveloperChatResult = {
  reply: string;
  phase: DeveloperPhase;
  steps: DeveloperStep[];
  runtime: string;
  changeKey: string | null;
  /** True when the model itself was unavailable — the console must not pretend otherwise. */
  inferenceFailed?: string;
};

/** The tools Developer Yui may use. Owner-only tools are deliberately excluded. */
export function developerChatTools(): ToolSpec[] {
  const names = new Set(["repo_status", "repo_tree", "repo_search", "repo_read_range", "change_create", "change_plan",
    "change_get", "workspace_create", "workspace_inspect", "repo_create_file", "repo_patch_file", "repo_write_file",
    "run_dev_command", "change_diff", "change_request_approval"]);
  return DEVELOPER_TOOLS.filter(t => names.has(t.name) && t.permission !== "OWNER_ONLY");
}

async function contextBlock(projectSlug?: string | null, changeRef?: string | null): Promise<string> {
  const lines: string[] = [];
  const projects = await listProjects().catch(() => []);
  lines.push(
    projects.length
      ? `Authorized repositories: ${projects
          .map((p) => `${p.slug} (${p.name}, policy ${p.authorization_policy})`)
          .join("; ")}`
      : "Authorized repositories: none registered yet. The owner must register one before any code work.",
  );
  if (projectSlug) lines.push(`The owner has selected project: ${projectSlug}. Use this slug for project arguments.`);

  const open = await listChanges({ limit: 12 }).catch(() => []);
  const live = open.filter((c) => !["DISCARDED", "APPROVED"].includes(c.status));
  lines.push(
    live.length
      ? `Open change records: ${live.map((c) => `${c.change_key} [${c.status}] ${c.request_text.slice(0, 70)}`).join(" | ")}`
      : "Open change records: none.",
  );

  if (changeRef) {
    const change = await getChange(changeRef).catch(() => null);
    if (change) {
      lines.push(
        `Focused change ${change.change_key}: status ${change.status}, approval ${change.approval_status}, branch ${
          change.branch ?? "(none)"
        }, workspace ${change.workspace_path ?? "(none)"}, iterations ${change.iterations}. ` +
          `Continue this change — do not open a new one unless the owner asks for separate work.`,
      );
    }
  }
  return lines.join("\n");
}

/**
 * Runs one Developer Yui turn. Tool execution is real; the only thing the model
 * controls is which authorized tool to call next.
 */
export async function developerChat(input: {
  messages: ChatMessage[];
  actor: string;
  identity: Identity;
  projectSlug?: string | null;
  changeRef?: string | null;
  maxSteps?: number;
}): Promise<DeveloperChatResult> {
  const provider = inferenceProvider();
  const specs = developerChatTools();
  const tools = specs.map(toolSchema);
  const maxSteps = Math.min(Math.max(input.maxSteps ?? 6, 1), 16);

  const conversation: ChatMessage[] = [
    { role: "system", content: DEVELOPER_IDENTITY },
    { role: "system", content: await contextBlock(input.projectSlug, input.changeRef) },
    ...input.messages.filter(m => m.role === "user" || m.role === "assistant").slice(-4).map(m => ({ ...m, content: String(m.content ?? "").slice(0, 4000) })),
  ];

  const steps: DeveloperStep[] = [];
  const initialCount = conversation.length;
  const originalContext = String(conversation[1]!.content ?? "");
  let changeKey: string | null = null;
  let phase: DeveloperPhase = "IDLE";

  for (let step = 0; step < maxSteps; step++) {
    conversation[1]!.content = originalContext + (changeKey ? `\nContinue focused change ${changeKey}.` : "") +
      "\nActions this turn: " + steps.slice(-10).map(s => `${s.tool}: ${s.ok ? "OK" : s.failure}`).join("; ");
    while (JSON.stringify(conversation).length > 15000) {
      const next = conversation.findIndex((m, i) => i > initialCount && m.role === "assistant");
      if (next < 0) break;
      conversation.splice(initialCount, next - initialCount);
    }
    let message: ChatMessage;
    try {
      message = await provider.chat(conversation, { tools });
    } catch (err) {
      // The reasoning provider being down is reported, not disguised. Tool work
      // already performed stays visible in `steps`.
      return {
        reply:
          "The inference provider is unavailable, so I could not finish this turn. " +
          "Every tool action already recorded is listed below.",
        phase: steps.length ? phase : "FAILED",
        steps,
        runtime: provider.implementation,
        changeKey,
        inferenceFailed: err instanceof Error ? err.message : String(err),
      };
    }
    conversation.push(message);

    const calls = message.tool_calls ?? [];
    if (!calls.length) {
      const edited = steps.some(s => s.ok && /^repo_(create|write|patch|move|delete|restore)_file$/.test(s.tool));
      if (edited && !steps.some(s => s.ok && s.tool === "change_diff")) {
        if (step + 1 < maxSteps) {
          conversation.push({ role: "system", content: "You edited a file but have not inspected its diff. Call change_diff for the active change before concluding. Do not claim checks or approval that have not run." });
          continue;
        }
        return { reply: "Files were edited in the isolated workspace, but diff review was not completed. The change is unfinished. No test or approval result should be inferred from these edits.", phase: "BLOCKED", steps, runtime: provider.implementation, changeKey };
      }
      return { reply: String(message.content ?? ""), phase, steps, runtime: provider.implementation, changeKey };
    }

    for (const call of calls) {
      let args: Record<string, unknown> = {};
      try {
        args = JSON.parse(call.function.arguments || "{}") as Record<string, unknown>;
      } catch {
        args = {};
      }
      const name = call.function.name;
      const allowed = specs.some((t) => t.name === name);
      const result: ToolResult = allowed
        ? DEVELOPER_TOOLS.some((tool) => tool.name === name)
          ? await runDeveloperTool(name, args, input.actor, input.identity)
          : await runTool(name, args, input.actor, input.identity.owner)
        : {
            ok: false,
            grade: "TOOL_FAILURE",
            data: null,
            source: "developer_chat",
            observedAt: new Date().toISOString(),
            failure:
              `${name} is not available to Developer Yui. Owner-only actions (approve, reject, discard) ` +
              `must be performed by the owner in the console.`,
          };

      steps.push({
        tool: name,
        args,
        ok: result.ok,
        grade: result.grade,
        ...(result.failure ? { failure: result.failure } : {}),
        observedAt: result.observedAt,
      });

      phase = PHASE_BY_TOOL[name] ?? phase;
      if (!result.ok && PHASE_BY_TOOL[name] === "RUNNING CHECKS") phase = "BLOCKED";

      const key = (result.data as { change_key?: string } | null)?.change_key;
      if (typeof key === "string") changeKey = key;
      if (!changeKey && typeof args["change"] === "string") changeKey = String(args["change"]);

      conversation.push({
        role: "tool",
        tool_call_id: call.id,
        content: JSON.stringify({
          ok: result.ok,
          grade: result.grade,
          failure: result.failure ?? null,
          data: result.data,
        }).slice(0, 4500),
      });
    }
  }

  return {
    reply:
      "I reached the step limit for this turn without finishing. Nothing was hidden: the actions below are what actually ran. " +
      "Tell me to continue and I will resume on the same change.",
    phase: phase === "IDLE" ? "BLOCKED" : phase,
    steps,
    runtime: provider.implementation,
    changeKey,
  };
}
