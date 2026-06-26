import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Activity, RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  AUTOMATION_RUN_STATUSES, RUN_STATUS_TONE, STEP_STATUS_TONE,
  TRIGGER_LABEL, ACTION_LABEL,
  type AutomationRunStatus, type AutomationTrigger, type AutomationAction, type AutomationStepStatus,
  formatWhen,
} from "@/lib/automation-constants";

export const Route = createFileRoute("/_authenticated/admin/automation-runs")({
  component: AutomationRuns,
});

type Run = {
  id: string;
  rule_id: string | null;
  trigger_type: AutomationTrigger;
  status: AutomationRunStatus;
  error_message: string | null;
  started_at: string;
  completed_at: string | null;
  organization_id: string | null;
  automation_rules?: { name: string } | null;
};
type Step = {
  id: string; run_id: string; action_type: AutomationAction;
  status: AutomationStepStatus; error_message: string | null; position: number;
};

function AutomationRuns() {
  const [rows, setRows] = useState<Run[]>([]);
  const [steps, setSteps] = useState<Record<string, Step[]>>({});
  const [expanded, setExpanded] = useState<string | null>(null);
  const [filter, setFilter] = useState<AutomationRunStatus | "all">("all");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    let q = supabase.from("automation_runs")
      .select("id, rule_id, trigger_type, status, error_message, started_at, completed_at, organization_id, automation_rules(name)")
      .order("started_at", { ascending: false }).limit(200);
    if (filter !== "all") q = q.eq("status", filter);
    const { data } = await q;
    setRows((data ?? []) as unknown as Run[]);
    setLoading(false);
  };
  useEffect(() => { void load(); }, [filter]);

  const toggle = async (runId: string) => {
    if (expanded === runId) { setExpanded(null); return; }
    setExpanded(runId);
    if (!steps[runId]) {
      const { data } = await supabase.from("automation_run_steps")
        .select("id, run_id, action_type, status, error_message, position")
        .eq("run_id", runId).order("position");
      setSteps((s) => ({ ...s, [runId]: (data ?? []) as Step[] }));
    }
  };

  const retry = async (runId: string) => {
    const { error } = await supabase.rpc("retry_automation_run", { _run_id: runId });
    if (error) alert(error.message); else void load();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold text-silver-bright">Automation runs</h1>
          <p className="text-sm text-silver-dim">Execution history across every rule.</p>
        </div>
        <select value={filter} onChange={(e) => setFilter(e.target.value as AutomationRunStatus | "all")}
          className="rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none">
          <option value="all" className="bg-[#0b0f14]">All statuses</option>
          {AUTOMATION_RUN_STATUSES.map((s) => <option key={s} value={s} className="bg-[#0b0f14]">{s}</option>)}
        </select>
      </div>

      <div className="rounded-2xl surface-card overflow-hidden">
        {loading ? <div className="p-8 text-center text-silver-dim">Loading…</div>
          : rows.length === 0 ? (
            <div className="p-12 text-center text-silver-dim"><Activity className="mx-auto mb-2 h-6 w-6 opacity-50" />No runs yet.</div>
          ) : (
          <div className="divide-y divide-white/[0.06]">
            {rows.map((r) => (
              <div key={r.id} className="p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button onClick={() => toggle(r.id)} className="text-left">
                    <div className="font-display text-silver-bright">
                      {r.automation_rules?.name ?? "(rule deleted)"}
                    </div>
                    <div className="text-xs text-silver-dim">
                      {TRIGGER_LABEL[r.trigger_type]} · started {formatWhen(r.started_at)}
                      {r.completed_at && <> · completed {formatWhen(r.completed_at)}</>}
                    </div>
                  </button>
                  <div className="flex items-center gap-2">
                    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs ${RUN_STATUS_TONE[r.status]}`}>{r.status}</span>
                    {(r.status === "failed" || r.status === "partial") && r.rule_id && (
                      <button onClick={() => retry(r.id)} className="inline-flex items-center gap-1 rounded-full bg-white/[0.05] px-3 py-1 text-xs text-silver-bright hover:bg-white/[0.08]">
                        <RefreshCw className="h-3 w-3" /> Retry
                      </button>
                    )}
                    {r.rule_id && (
                      <Link to="/admin/automations/$id" params={{ id: r.rule_id }} className="text-xs text-primary hover:underline">Rule →</Link>
                    )}
                  </div>
                </div>
                {r.error_message && <div className="text-xs text-rose-300">{r.error_message}</div>}
                {expanded === r.id && (
                  <div className="mt-2 rounded-xl border border-white/10 bg-white/[0.02] p-3 space-y-1">
                    {(steps[r.id] ?? []).length === 0 && <div className="text-xs text-silver-dim">No steps.</div>}
                    {(steps[r.id] ?? []).map((s) => (
                      <div key={s.id} className="flex items-center justify-between gap-2 text-sm">
                        <span className="text-silver-bright">{s.position}. {ACTION_LABEL[s.action_type]}</span>
                        <span className={`inline-flex rounded-full px-2 py-0.5 text-xs ${STEP_STATUS_TONE[s.status]}`}>{s.status}</span>
                        {s.error_message && <span className="text-xs text-rose-300 truncate max-w-[40%]">{s.error_message}</span>}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
