// Yui Developer Console panels.
//
// Every panel reads from the Apex Core API. Nothing here synthesizes a diff, a
// test result or a health state: if the backend has no answer, the panel says so.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ApexCoreError,
  apexCore,
  type ActivityRow,
  type ChangeRow,
  type CommandRunRow,
  type ConsoleSnapshot,
  type DeveloperStep,
  type ProjectRow,
  type ServiceHealthRow,
} from "@/lib/apex-core";
import { Button, ErrorNote, Field, Mono, Output, Panel, StatusPill } from "./primitives";

function errText(err: unknown): string {
  if (err instanceof ApexCoreError) return `${err.message}${err.detail ? ` — ${err.detail}` : ""}`;
  return err instanceof Error ? err.message : String(err);
}

// --- Project selector --------------------------------------------------------

export function ProjectSelector({
  projects,
  selected,
  onSelect,
}: {
  projects: ProjectRow[];
  selected: string | null;
  onSelect: (slug: string) => void;
}) {
  const project = projects.find((p) => p.slug === selected) ?? null;
  const [status, setStatus] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setStatus(null);
    setError(null);
    if (!selected) return;
    let live = true;
    apexCore
      .tool<Record<string, unknown>>("repo_status", { project: selected })
      .then((r) => {
        if (!live) return;
        if (r.ok) setStatus(r.data);
        else setError(r.failure ?? "repository status unavailable");
      })
      .catch((e) => live && setError(errText(e)));
    return () => {
      live = false;
    };
  }, [selected]);

  return (
    <Panel title="Authorized projects" subtitle="Repository registry from Apex Core — not hard-coded">
      {projects.length === 0 ? (
        <p className="text-sm text-silver-dim">
          No repository is registered yet. Register one with the owner-only project registration action in Apex Core
          before asking Yui to build anything.
        </p>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {projects.map((p) => (
              <button
                key={p.slug}
                type="button"
                onClick={() => onSelect(p.slug)}
                className={`rounded-lg border px-3 py-1.5 text-xs ${
                  p.slug === selected
                    ? "border-primary/50 bg-primary/15 text-primary"
                    : "border-white/15 bg-white/[0.03] text-silver-dim hover:text-silver-bright"
                }`}
              >
                {p.name}
              </button>
            ))}
          </div>
          {project ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="Slug" value={<Mono>{project.slug}</Mono>} />
              <Field label="Repository" value={<Mono>{project.repository_path}</Mono>} />
              <Field label="Base branch" value={project.default_branch ?? "unknown"} />
              <Field
                label="Current branch"
                value={<Mono>{String((status?.["branch"] as string) ?? (error ? "unavailable" : "checking…"))}</Mono>}
              />
              <Field
                label="Language / framework"
                value={`${project.language_summary ?? "unstated"} · ${project.framework_summary ?? "unstated"}`}
              />
              <Field label="Authorization" value={<StatusPill state={project.authorization_policy} />} />
              <Field
                label="Working state"
                value={
                  error ? (
                    <span className="text-rose-200">{error}</span>
                  ) : status ? (
                    `${status["isGitRepository"] ? "git repository" : "not a git repository"} · ${
                      Array.isArray(status["dirtyFiles"]) ? (status["dirtyFiles"] as string[]).length : 0
                    } uncommitted file(s)`
                  ) : (
                    "checking…"
                  )
                }
              />
              <Field
                label="Configured commands"
                value={
                  Object.entries(project.commands ?? {}).filter(([, v]) => v).length
                    ? Object.entries(project.commands ?? {})
                        .filter(([, v]) => v)
                        .map(([k]) => k)
                        .join(", ")
                    : "none configured"
                }
              />
            </div>
          ) : (
            <p className="text-sm text-silver-dim">Select a project.</p>
          )}
        </div>
      )}
    </Panel>
  );
}

// --- Conversation ------------------------------------------------------------

type ChatTurn = { role: "user" | "assistant"; content: string; steps?: DeveloperStep[]; phase?: string; runtime?: string };

export function ConversationPanel({
  projectSlug,
  changeRef,
  onChangeDetected,
}: {
  projectSlug: string | null;
  changeRef: string | null;
  onChangeDetected: (key: string) => void;
}) {
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState("IDLE");
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [turns, busy]);

  const send = useCallback(async () => {
    const text = input.trim();
    if (!text || busy) return;
    setInput("");
    setError(null);
    const history = [...turns, { role: "user" as const, content: text }];
    setTurns(history);
    setBusy(true);
    setPhase("PLANNING");
    try {
      const result = await apexCore.chat({
        messages: history.map((t) => ({ role: t.role, content: t.content })),
        ...(projectSlug ? { project: projectSlug } : {}),
        ...(changeRef ? { change: changeRef } : {}),
      });
      setPhase(result.phase);
      setTurns((prev) => [
        ...prev,
        { role: "assistant", content: result.reply, steps: result.steps, phase: result.phase, runtime: result.runtime },
      ]);
      if (result.inferenceFailed) setError(`Inference provider failed: ${result.inferenceFailed}`);
      if (result.changeKey) onChangeDetected(result.changeKey);
    } catch (e) {
      setPhase("FAILED");
      setError(errText(e));
    } finally {
      setBusy(false);
    }
  }, [busy, changeRef, input, onChangeDetected, projectSlug, turns]);

  return (
    <Panel
      title="Developer Yui"
      subtitle={`Routed to the Apex Core Yui runtime${changeRef ? ` · continuing ${changeRef}` : ""}`}
      actions={<StatusPill state={busy ? "RUNNING" : phase} />}
    >
      <div className="space-y-3">
        <div className="max-h-[26rem] space-y-3 overflow-auto pr-1">
          {turns.length === 0 ? (
            <p className="text-sm text-silver-dim">
              Ask for engineering work: "Inspect why X is broken", "Add this feature", "Continue YUI-0003", "Run the
              tests", "Show me what changed". Yui works in an isolated branch and cannot deploy or merge anything.
            </p>
          ) : null}
          {turns.map((t, i) => (
            <div key={i} className="space-y-2">
              <div
                className={`rounded-lg border p-3 text-sm ${
                  t.role === "user"
                    ? "border-primary/25 bg-primary/10 text-silver-bright"
                    : "border-white/10 bg-white/[0.03] text-silver-bright"
                }`}
              >
                <div className="mb-1 text-[10px] uppercase tracking-[0.16em] text-silver-dim">
                  {t.role === "user" ? "You" : `Yui${t.runtime ? ` · ${t.runtime}` : ""}`}
                </div>
                <div className="whitespace-pre-wrap break-words">{t.content}</div>
              </div>
              {t.steps?.length ? (
                <ol className="space-y-1 pl-1">
                  {t.steps.map((s, j) => (
                    <li key={j} className="flex flex-wrap items-center gap-2 text-[11px] text-silver-dim">
                      <StatusPill state={s.ok ? "PASS" : "FAIL"} label={s.ok ? "ok" : "failed"} />
                      <Mono>{s.tool}</Mono>
                      <span className="opacity-70">{s.grade}</span>
                      {s.failure ? <span className="text-rose-200">{s.failure}</span> : null}
                    </li>
                  ))}
                </ol>
              ) : null}
            </div>
          ))}
          {busy ? <p className="text-xs text-silver-dim">Yui is working — tool results appear as they complete.</p> : null}
          <div ref={endRef} />
        </div>
        {error ? <ErrorNote title="This turn did not complete" detail={error} /> : null}
        <div className="flex flex-col gap-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) void send();
            }}
            rows={3}
            placeholder={projectSlug ? "Tell Yui what to build, fix or inspect…" : "Select a project first…"}
            className="w-full resize-y rounded-lg border border-white/10 bg-black/30 p-3 text-sm text-silver-bright outline-none placeholder:text-silver-dim/60 focus:border-primary/40"
          />
          <div className="flex items-center gap-2">
            <Button tone="primary" onClick={() => void send()} disabled={busy || !input.trim()}>
              {busy ? "Working…" : "Send to Yui"}
            </Button>
            <span className="text-[11px] text-silver-dim">Ctrl/Cmd + Enter sends. Approval is never granted by chat.</span>
          </div>
        </div>
      </div>
    </Panel>
  );
}

// --- Change list and detail --------------------------------------------------

export function ChangeList({
  changes,
  selected,
  onSelect,
}: {
  changes: ChangeRow[];
  selected: string | null;
  onSelect: (key: string) => void;
}) {
  return (
    <Panel title="Engineering changes" subtitle="Durable records — survive restart and can be resumed">
      {changes.length === 0 ? (
        <p className="text-sm text-silver-dim">No change records yet.</p>
      ) : (
        <ul className="space-y-2">
          {changes.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => onSelect(c.change_key)}
                className={`w-full rounded-lg border p-3 text-left ${
                  c.change_key === selected ? "border-primary/40 bg-primary/10" : "border-white/10 bg-white/[0.02]"
                }`}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Mono>{c.change_key}</Mono>
                  <StatusPill state={c.status} />
                  <StatusPill state={c.approval_status} label={`approval ${c.approval_status.toLowerCase()}`} />
                  <span className="ml-auto text-[10px] text-silver-dim">{new Date(c.updated_at).toLocaleString()}</span>
                </div>
                <p className="mt-1 line-clamp-2 text-xs text-silver-dim">{c.request_text}</p>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

type DiffSummary = {
  baseCommit: string;
  branch: string;
  filesChanged: string[];
  filesCreated: string[];
  filesDeleted: string[];
  additions: number;
  deletions: number;
  perFile: Array<{ path: string; status: string; additions: number; deletions: number }>;
  dependencyManifestsTouched: string[];
  databaseMigrationsTouched: string[];
  configurationTouched: string[];
  patch: string;
  patchTruncated: boolean;
};

const STATUS_LABEL: Record<string, string> = { A: "new file", D: "deleted", M: "modified", R: "renamed" };

export function ChangePanel({
  changeKey,
  isOwner,
  onRefresh,
}: {
  changeKey: string | null;
  isOwner: boolean;
  onRefresh: () => void;
}) {
  const [change, setChange] = useState<ChangeRow | null>(null);
  const [runs, setRuns] = useState<CommandRunRow[]>([]);
  const [diff, setDiff] = useState<DiffSummary | null>(null);
  const [diffNote, setDiffNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [instruction, setInstruction] = useState("");

  const load = useCallback(async () => {
    if (!changeKey) return;
    setError(null);
    try {
      const { change: c, commandRuns } = await apexCore.change(changeKey);
      setChange(c);
      setRuns(commandRuns);
    } catch (e) {
      setError(errText(e));
    }
  }, [changeKey]);

  const loadDiff = useCallback(async () => {
    if (!changeKey) return;
    setDiff(null);
    setDiffNote(null);
    try {
      const r = await apexCore.tool<DiffSummary>("change_diff", { change: changeKey });
      if (r.ok) setDiff(r.data);
      else setDiffNote(r.failure ?? "no diff available");
    } catch (e) {
      setDiffNote(errText(e));
    }
  }, [changeKey]);

  useEffect(() => {
    void load();
    void loadDiff();
  }, [load, loadDiff]);

  const act = useCallback(
    async (tool: string, args: Record<string, unknown>, label: string) => {
      if (!changeKey) return;
      setBusy(label);
      setError(null);
      try {
        const r = await apexCore.tool(tool, { change: changeKey, ...args });
        if (!r.ok) setError(`${tool}: ${r.failure ?? "failed"}`);
      } catch (e) {
        setError(errText(e));
      } finally {
        setBusy(null);
        await load();
        await loadDiff();
        onRefresh();
      }
    },
    [changeKey, load, loadDiff, onRefresh],
  );

  if (!changeKey) {
    return (
      <Panel title="Change" subtitle="Nothing selected">
        <p className="text-sm text-silver-dim">Select a change record, or ask Yui to open one.</p>
      </Panel>
    );
  }

  const summary = (change?.change_summary ?? {}) as Record<string, unknown>;
  const latest = (op: string) => runs.find((r) => r.operation === op);
  const runState = (op: string) => {
    const r = latest(op);
    if (!r) return "NOT RUN";
    if (r.not_configured) return "NOT CONFIGURED";
    if (r.timed_out) return "TIMED_OUT";
    return r.ok ? "PASS" : "FAIL";
  };

  return (
    <div className="space-y-4">
      <Panel
        title={`Change ${change?.change_key ?? changeKey}`}
        subtitle={change ? `status ${change.status} · approval ${change.approval_status}` : "loading…"}
        actions={
          <>
            <Button onClick={() => void load()}>Refresh</Button>
            <Button onClick={() => void act("workspace_inspect", {}, "inspect")} disabled={busy !== null}>
              Inspect workspace
            </Button>
          </>
        }
      >
        {error ? <ErrorNote title="Action failed" detail={error} /> : null}
        {change ? (
          <div className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Request" value={change.request_text} />
            <Field label="Risk" value={<StatusPill state={change.risk_level} />} />
            <Field label="Branch" value={<Mono>{change.branch ?? "none yet"}</Mono>} />
            <Field label="Workspace" value={<Mono>{change.workspace_path ?? "none yet"}</Mono>} />
            <Field label="Base commit" value={<Mono>{change.base_commit ?? "none"}</Mono>} />
            <Field label="Current step" value={change.last_safe_step ?? "not recorded"} />
            <Field label="Iterations" value={String(change.iterations)} />
            <Field label="Failure" value={change.failure_reason ?? "none"} />
            <Field
              label="Plan"
              value={
                Object.keys(change.plan ?? {}).length ? (
                  <Output text={JSON.stringify(change.plan, null, 2)} />
                ) : (
                  "no plan recorded"
                )
              }
            />
          </div>
        ) : null}
      </Panel>

      <Panel
        title="Checks"
        subtitle="Configured project commands only — no shell access from this browser"
        actions={
          <>
            {(["install", "typecheck", "test", "lint", "build"] as const).map((op) => (
              <Button
                key={op}
                onClick={() => void act("run_dev_command", { operation: op }, op)}
                disabled={busy !== null}
              >
                {busy === op ? `Running ${op}…` : `Run ${op}`}
              </Button>
            ))}
          </>
        }
      >
        <div className="grid gap-2 sm:grid-cols-4">
          {(["install", "typecheck", "test", "lint", "build"] as const).map((op) => (
            <Field key={op} label={op} value={<StatusPill state={runState(op)} />} />
          ))}
        </div>
        <div className="mt-3 space-y-3">
          {runs.length === 0 ? (
            <p className="text-sm text-silver-dim">No commands have been run for this change.</p>
          ) : (
            runs.slice(0, 4).map((r) => (
              <div key={r.id} className="rounded-lg border border-white/10 p-3">
                <div className="flex flex-wrap items-center gap-2 text-xs text-silver-dim">
                  <StatusPill state={r.not_configured ? "NOT CONFIGURED" : r.ok ? "PASS" : "FAIL"} />
                  <Mono>{r.operation}</Mono>
                  <Mono className="opacity-70">{r.command}</Mono>
                  <span>exit {r.exit_code ?? "—"}</span>
                  <span>{r.duration_ms} ms</span>
                  <span className="ml-auto">{new Date(r.created_at).toLocaleString()}</span>
                </div>
                <div className="mt-2 grid gap-2 lg:grid-cols-2">
                  <Output text={r.stdout} empty="no stdout" />
                  <Output text={r.stderr} empty="no stderr" />
                </div>
              </div>
            ))
          )}
        </div>
      </Panel>

      <Panel
        title="Diff"
        subtitle="Real git diff against the recorded base commit"
        actions={<Button onClick={() => void loadDiff()}>Reload diff</Button>}
      >
        {diffNote ? <p className="text-sm text-silver-dim">{diffNote}</p> : null}
        {diff ? (
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-4">
              <Field label="Branch" value={<Mono>{diff.branch}</Mono>} />
              <Field label="Base" value={<Mono>{diff.baseCommit.slice(0, 10)}</Mono>} />
              <Field label="Lines added" value={`+${diff.additions}`} />
              <Field label="Lines removed" value={`-${diff.deletions}`} />
            </div>
            <ul className="space-y-1">
              {diff.perFile.map((f) => (
                <li key={f.path} className="flex flex-wrap items-center gap-2 text-xs">
                  <StatusPill state={f.status === "A" ? "NEW" : f.status === "D" ? "FAILED" : "MIGRATION"} label={STATUS_LABEL[f.status] ?? f.status} />
                  <Mono>{f.path}</Mono>
                  <span className="text-emerald-300">+{f.additions}</span>
                  <span className="text-rose-300">-{f.deletions}</span>
                </li>
              ))}
              {diff.perFile.length === 0 ? <li className="text-sm text-silver-dim">No file changes yet.</li> : null}
            </ul>
            {diff.dependencyManifestsTouched.length ? (
              <Field label="Dependency manifests touched" value={diff.dependencyManifestsTouched.join(", ")} />
            ) : null}
            {diff.databaseMigrationsTouched.length ? (
              <Field label="Database files touched" value={diff.databaseMigrationsTouched.join(", ")} />
            ) : null}
            <Output text={diff.patch} empty="empty patch" />
            {diff.patchTruncated ? <p className="text-xs text-amber-200">Patch truncated by the backend.</p> : null}
          </div>
        ) : null}
      </Panel>

      <Panel
        title="Owner review and authorization"
        subtitle={
          isOwner
            ? "Structured authorization actions, recorded against your verified account"
            : "Your account is not the owner account; approval actions are disabled"
        }
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Change ID" value={<Mono>{change?.change_key ?? changeKey}</Mono>} />
          <Field label="Request" value={String(summary["request"] ?? change?.request_text ?? "—")} />
          <Field label="Files changed" value={(diff?.perFile.length ?? 0).toString()} />
          <Field label="Dependencies" value={diff?.dependencyManifestsTouched.join(", ") || "none"} />
          <Field label="Database impact" value={diff?.databaseMigrationsTouched.join(", ") || "none"} />
          <Field label="Tests" value={<StatusPill state={String(summary["testResult"] ?? runState("test"))} />} />
          <Field label="Typecheck" value={<StatusPill state={String(summary["typecheckResult"] ?? runState("typecheck"))} />} />
          <Field label="Build" value={<StatusPill state={String(summary["buildResult"] ?? runState("build"))} />} />
          <Field label="Known risks" value={String(summary["knownRisks"] ?? "not stated")} />
          <Field label="Security impact" value={String(summary["securityImpact"] ?? "not stated")} />
          <Field label="Rollback plan" value={String(summary["rollbackMethod"] ?? "discard the worktree and branch")} />
          <Field label="Yui confidence" value={String(summary["confidence"] ?? "not stated")} />
        </div>

        <div className="mt-4 space-y-3">
          <textarea
            value={instruction}
            onChange={(e) => setInstruction(e.target.value)}
            rows={2}
            placeholder="Revision instruction (used by Request revision)…"
            className="w-full rounded-lg border border-white/10 bg-black/30 p-2 text-sm text-silver-bright outline-none placeholder:text-silver-dim/60"
          />
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => void act("change_request_approval", {}, "request")} disabled={busy !== null}>
              Prepare for review
            </Button>
            <Button
              tone="primary"
              disabled={!isOwner || busy !== null}
              onClick={() => void act("change_approve", {}, "approve")}
            >
              Approve change
            </Button>
            <Button
              disabled={!isOwner || busy !== null || !instruction.trim()}
              onClick={() => void act("change_revise", { instruction }, "revise")}
            >
              Request revision
            </Button>
            <Button
              tone="danger"
              disabled={!isOwner || busy !== null}
              onClick={() => void act("change_reject", { reason: instruction }, "reject")}
            >
              Reject
            </Button>
            <Button
              tone="danger"
              disabled={!isOwner || busy !== null}
              onClick={() => void act("change_discard", { deleteBranch: "true" }, "discard")}
            >
              Discard
            </Button>
          </div>
          <p className="text-[11px] text-silver-dim">
            Approval authorizes the change record only. Deployment and merge are separate operations and are not
            implemented.
          </p>
        </div>
      </Panel>
    </div>
  );
}

// --- File explorer -----------------------------------------------------------

type TreeEntry = { path: string; type: "file" | "directory"; bytes?: number };

export function ExplorerPanel({ projectSlug, modifiedPaths = [] }: { projectSlug: string | null; modifiedPaths?: string[] }) {
  const [dir, setDir] = useState(".");
  const [entries, setEntries] = useState<TreeEntry[]>([]);
  const [file, setFile] = useState<{ path: string; content: string; lines: number; truncated: boolean } | null>(null);
  const [pattern, setPattern] = useState("");
  const [matches, setMatches] = useState<Array<{ path: string; line: number; text: string }> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const loadTree = useCallback(
    async (path: string) => {
      if (!projectSlug) return;
      setBusy(true);
      setError(null);
      try {
        const r = await apexCore.tool<{ root: string; entries: TreeEntry[] }>("repo_tree", {
          project: projectSlug,
          path,
          depth: "1",
        });
        if (r.ok) {
          setEntries(r.data.entries);
          setDir(path);
        } else setError(r.failure ?? "tree unavailable");
      } catch (e) {
        setError(errText(e));
      } finally {
        setBusy(false);
      }
    },
    [projectSlug],
  );

  useEffect(() => {
    setFile(null);
    setMatches(null);
    void loadTree(".");
  }, [loadTree]);

  const openFile = useCallback(
    async (path: string) => {
      if (!projectSlug) return;
      setBusy(true);
      setError(null);
      try {
        const r = await apexCore.tool<{ path: string; content: string; lines: number; truncated: boolean }>(
          "repo_read_file",
          { project: projectSlug, path },
        );
        if (r.ok) setFile(r.data);
        else setError(r.failure ?? "file unavailable (it may be a protected path)");
      } catch (e) {
        setError(errText(e));
      } finally {
        setBusy(false);
      }
    },
    [projectSlug],
  );

  const search = useCallback(async () => {
    if (!projectSlug || !pattern.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const r = await apexCore.tool<{ matches: Array<{ path: string; line: number; text: string }> }>("repo_search", {
        project: projectSlug,
        pattern,
      });
      if (r.ok) setMatches(r.data.matches);
      else setError(r.failure ?? "search failed");
    } catch (e) {
      setError(errText(e));
    } finally {
      setBusy(false);
    }
  }, [pattern, projectSlug]);

  const parent = useMemo(() => {
    if (dir === "." || !dir) return null;
    const parts = dir.split("/").filter(Boolean);
    parts.pop();
    return parts.length ? parts.join("/") : ".";
  }, [dir]);

  if (!projectSlug) {
    return (
      <Panel title="Files">
        <p className="text-sm text-silver-dim">Select a project to browse its files.</p>
      </Panel>
    );
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title="Files" subtitle={`Backend-enforced boundaries · ${dir}`}>
        <div className="mb-3 flex gap-2">
          <input
            value={pattern}
            onChange={(e) => setPattern(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && void search()}
            placeholder="Search source (regex)…"
            className="min-w-0 flex-1 rounded-lg border border-white/10 bg-black/30 px-3 py-1.5 text-xs text-silver-bright outline-none"
          />
          <Button onClick={() => void search()} disabled={busy}>
            Search
          </Button>
        </div>
        {error ? <ErrorNote title="Repository read failed" detail={error} /> : null}
        {matches ? (
          <div className="mb-3 space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-xs text-silver-dim">{matches.length} match(es)</span>
              <Button onClick={() => setMatches(null)}>Back to tree</Button>
            </div>
            <ul className="max-h-72 space-y-1 overflow-auto">
              {matches.map((m, i) => (
                <li key={i}>
                  <button type="button" onClick={() => void openFile(m.path)} className="text-left text-[11px]">
                    <Mono>
                      {m.path}:{m.line}
                    </Mono>{" "}
                    <span className="text-silver-dim">{m.text.slice(0, 120)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <ul className="max-h-80 space-y-1 overflow-auto">
            {parent !== null ? (
              <li>
                <button type="button" onClick={() => void loadTree(parent)} className="text-xs text-primary">
                  ../
                </button>
              </li>
            ) : null}
            {entries.map((e) => (
              <li key={e.path} className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => (e.type === "directory" ? void loadTree(e.path) : void openFile(e.path))}
                  className="text-left text-xs text-silver-bright hover:text-primary"
                >
                  {e.type === "directory" ? "📁" : "📄"} {e.path.split("/").pop()}
                </button>
                {modifiedPaths.includes(e.path) ? <StatusPill state="MIGRATION" label="modified" /> : null}
              </li>
            ))}
            {entries.length === 0 && !busy ? <li className="text-sm text-silver-dim">Empty.</li> : null}
          </ul>
        )}
      </Panel>
      <Panel title={file ? file.path : "Source"} subtitle={file ? `${file.lines} lines` : "Open a file"}>
        {file ? (
          <pre className="max-h-[32rem] overflow-auto rounded-lg border border-white/10 bg-black/40 p-3 font-mono text-[11px] leading-relaxed text-silver-dim">
            {file.content.split("\n").map((line, i) => (
              <div key={i} className="flex gap-3">
                <span className="w-10 shrink-0 select-none text-right opacity-40">{i + 1}</span>
                <span className="whitespace-pre-wrap break-words">{line}</span>
              </div>
            ))}
          </pre>
        ) : (
          <p className="text-sm text-silver-dim">No file open.</p>
        )}
        {file?.truncated ? <p className="mt-2 text-xs text-amber-200">File truncated by the backend.</p> : null}
      </Panel>
    </div>
  );
}

// --- Activity ----------------------------------------------------------------

export function ActivityStream({ activity, commandRuns }: { activity: ActivityRow[]; commandRuns: CommandRunRow[] }) {
  const merged = useMemo(() => {
    const items = [
      ...activity.map((a) => ({
        at: a.created_at,
        ok: a.ok,
        text: `${a.tool_name}${a.failure ? ` — ${a.failure}` : a.summary ? ` — ${a.summary}` : ""}`,
      })),
      ...commandRuns.map((r) => ({
        at: r.created_at,
        ok: r.ok,
        text: `${r.operation}: ${r.command} → ${r.not_configured ? "NOT CONFIGURED" : r.ok ? "passed" : `failed (exit ${r.exit_code ?? "?"})`}`,
      })),
    ];
    return items.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime()).slice(0, 60);
  }, [activity, commandRuns]);

  return (
    <Panel title="Activity" subtitle="Recorded tool actions and command runs — observations only">
      {merged.length === 0 ? (
        <p className="text-sm text-silver-dim">No recorded activity yet.</p>
      ) : (
        <ul className="max-h-[28rem] space-y-1 overflow-auto">
          {merged.map((m, i) => (
            <li key={i} className="flex flex-wrap items-center gap-2 text-[11px]">
              <span className="w-36 shrink-0 text-silver-dim">{new Date(m.at).toLocaleString()}</span>
              <StatusPill state={m.ok ? "PASS" : "FAIL"} label={m.ok ? "ok" : "failed"} />
              <Mono>{m.text}</Mono>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

// --- Health, independence, future surfaces ----------------------------------

export function HealthPanel({ health }: { health: ConsoleSnapshot["health"] }) {
  return (
    <Panel
      title="Yui system health"
      subtitle={`tier ${health?.tier ?? "unknown"} · sovereign: ${health?.sovereign ? "yes" : "no"}`}
    >
      <div className="grid gap-2 sm:grid-cols-2">
        {(health?.services ?? []).map((s: ServiceHealthRow) => (
          <div key={s.service} className="rounded-lg border border-white/10 p-3">
            <div className="flex items-center gap-2">
              <StatusPill state={s.state} />
              <span className="text-sm text-silver-bright">{s.service}</span>
            </div>
            <div className="mt-1 text-[11px] text-silver-dim">
              {s.implementation} · {s.selfHosted ? "self-hosted" : "external"}
            </div>
            <div className="mt-1 break-words text-[11px] text-silver-dim/80">{s.detail}</div>
          </div>
        ))}
        {(health?.services ?? []).length === 0 ? <p className="text-sm text-silver-dim">No health data.</p> : null}
      </div>
    </Panel>
  );
}

export function IndependencePanel({ independence }: { independence: ConsoleSnapshot["independence"] }) {
  if (!independence) {
    return (
      <Panel title="Independence">
        <p className="text-sm text-silver-dim">Apex Core did not return an independence report.</p>
      </Panel>
    );
  }
  return (
    <Panel
      title="Independence"
      subtitle={
        independence.sovereign
          ? "No external runtime dependency reported"
          : `Still external: ${independence.blockers.join(", ")}`
      }
    >
      <ul className="space-y-2">
        {independence.dependencies.map((d) => (
          <li key={d.dependency} className="flex flex-wrap items-center gap-2 rounded-lg border border-white/10 p-2">
            <StatusPill state={d.required} />
            <span className="text-sm text-silver-bright">{d.dependency}</span>
            <Mono className="opacity-70">{d.implementation}</Mono>
            <span className="w-full text-[11px] text-silver-dim">{d.detail}</span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

/** Preview, browser, research and media surfaces, with their true provider state. */
export function SurfacesPanel({ health }: { health: ConsoleSnapshot["health"] }) {
  const state = (service: string) =>
    (health?.services ?? []).find((s) => s.service === service)?.state ?? "UNCONFIGURED";
  const detail = (service: string) =>
    (health?.services ?? []).find((s) => s.service === service)?.detail ?? "no adapter configured";

  const surfaces = [
    { title: "Preview", service: "preview", note: "Isolated preview of a change workspace." },
    { title: "Browser", service: "browser", note: "Headless browser: page state, console errors, network errors, screenshots." },
    { title: "Research", service: "search", note: "Query, sources, citations. Provider is replaceable and self-hostable." },
    { title: "Images", service: "image_generation", note: "ImageGenerationProvider." },
    { title: "Video", service: "video_generation", note: "VideoGenerationProvider — hardware required for self-hosting." },
    { title: "Embeddings / documents", service: "embeddings", note: "EmbeddingProvider for document understanding." },
  ];

  return (
    <Panel title="Capability surfaces" subtitle="Declared boundaries — unconfigured means unconfigured">
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {surfaces.map((s) => (
          <div key={s.service} className="rounded-lg border border-white/10 p-3">
            <div className="flex items-center gap-2">
              <StatusPill state={state(s.service)} />
              <span className="text-sm text-silver-bright">{s.title}</span>
            </div>
            <p className="mt-1 text-[11px] text-silver-dim">{s.note}</p>
            <p className="mt-1 text-[11px] text-silver-dim/70">{detail(s.service)}</p>
            {state(s.service) === "UNCONFIGURED" ? (
              <p className="mt-2 text-[11px] uppercase tracking-[0.12em] text-amber-200">
                {s.service === "preview" ? "Preview provider not yet configured" : "Provider not yet configured"}
              </p>
            ) : null}
          </div>
        ))}
      </div>
    </Panel>
  );
}
