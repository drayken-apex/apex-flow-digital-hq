import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  AUTOMATION_TRIGGERS, AUTOMATION_ACTIONS, AUTOMATION_CONDITION_OPS,
  TRIGGER_LABEL, ACTION_LABEL, OP_LABEL,
  type AutomationTrigger, type AutomationAction, type AutomationConditionOp,
} from "@/lib/automation-constants";

export const Route = createFileRoute("/_authenticated/admin/automations/$id")({
  component: AutomationDetail,
});

type Rule = {
  id: string; name: string; description: string | null; trigger_type: AutomationTrigger;
  is_active: boolean; priority: number;
};
type Cond = { id: string; field_path: string; op: AutomationConditionOp; value: unknown; position: number };
type Act = { id: string; action_type: AutomationAction; config: Record<string, unknown>; position: number };

function AutomationDetail() {
  const { id } = Route.useParams();
  const [rule, setRule] = useState<Rule | null>(null);
  const [conds, setConds] = useState<Cond[]>([]);
  const [acts, setActs] = useState<Act[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const { data: r } = await supabase.from("automation_rules")
      .select("id, name, description, trigger_type, is_active, priority").eq("id", id).maybeSingle();
    setRule(r as Rule | null);
    const { data: c } = await supabase.from("automation_conditions")
      .select("id, field_path, op, value, position").eq("rule_id", id).order("position");
    setConds((c ?? []) as Cond[]);
    const { data: a } = await supabase.from("automation_actions")
      .select("id, action_type, config, position").eq("rule_id", id).order("position");
    setActs((a ?? []) as Act[]);
    setLoading(false);
  };
  useEffect(() => { void load(); }, [id]);

  const saveRule = async (patch: Partial<Rule>) => {
    if (!rule) return;
    setRule({ ...rule, ...patch });
    await supabase.from("automation_rules").update(patch).eq("id", id);
  };

  const addCondition = async () => {
    await supabase.from("automation_conditions").insert({
      rule_id: id, field_path: "status", op: "equals", value: "" as unknown as never, position: conds.length,
    });
    void load();
  };
  const updateCondition = async (cid: string, patch: Partial<Cond>) => {
    await supabase.from("automation_conditions").update(patch as never).eq("id", cid);
    void load();
  };
  const deleteCondition = async (cid: string) => {
    await supabase.from("automation_conditions").delete().eq("id", cid);
    void load();
  };

  const addAction = async () => {
    await supabase.from("automation_actions").insert({
      rule_id: id, action_type: "create_notification", config: {} as never, position: acts.length,
    });
    void load();
  };
  const updateAction = async (aid: string, patch: Partial<Act>) => {
    await supabase.from("automation_actions").update(patch as never).eq("id", aid);
    void load();
  };
  const deleteAction = async (aid: string) => {
    await supabase.from("automation_actions").delete().eq("id", aid);
    void load();
  };

  if (loading) return <div className="p-8 text-center text-silver-dim">Loading…</div>;
  if (!rule) return <div className="p-8 text-center text-silver-dim">Rule not found.</div>;

  return (
    <div className="space-y-6">
      <Link to="/admin/automations" className="inline-flex items-center gap-2 text-sm text-silver-dim hover:text-silver-bright">
        <ArrowLeft className="h-4 w-4" /> All automations
      </Link>

      <div className="rounded-2xl surface-card p-5 space-y-3">
        <div className="grid gap-3 md:grid-cols-2">
          <label className="text-xs text-silver-dim">Name
            <input value={rule.name} onChange={(e) => saveRule({ name: e.target.value })}
              className="mt-1 w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none focus:border-primary/50" />
          </label>
          <label className="text-xs text-silver-dim">Trigger
            <select value={rule.trigger_type} onChange={(e) => saveRule({ trigger_type: e.target.value as AutomationTrigger })}
              className="mt-1 w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none">
              {AUTOMATION_TRIGGERS.map((t) => <option key={t} value={t} className="bg-[#0b0f14]">{TRIGGER_LABEL[t]}</option>)}
            </select>
          </label>
          <label className="text-xs text-silver-dim">Priority
            <input type="number" value={rule.priority} onChange={(e) => saveRule({ priority: parseInt(e.target.value || "100", 10) })}
              className="mt-1 w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none" />
          </label>
          <label className="inline-flex items-center gap-2 self-end text-xs text-silver-dim">
            <input type="checkbox" checked={rule.is_active} onChange={(e) => saveRule({ is_active: e.target.checked })} />
            Active
          </label>
        </div>
        <label className="block text-xs text-silver-dim">Description
          <textarea rows={2} value={rule.description ?? ""} onChange={(e) => saveRule({ description: e.target.value })}
            className="mt-1 w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none focus:border-primary/50" />
        </label>
      </div>

      <div className="rounded-2xl surface-card p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg text-silver-bright">Conditions</h2>
          <button onClick={addCondition} className="inline-flex items-center gap-1 rounded-full bg-white/[0.05] px-3 py-1.5 text-xs text-silver-bright hover:bg-white/[0.08]">
            <Plus className="h-3 w-3" /> Add condition
          </button>
        </div>
        {conds.length === 0 && <div className="text-sm text-silver-dim">No conditions — rule fires on every event.</div>}
        {conds.map((c) => (
          <div key={c.id} className="grid gap-2 md:grid-cols-[1fr_1fr_1fr_auto] items-center">
            <input defaultValue={c.field_path} onBlur={(e) => updateCondition(c.id, { field_path: e.target.value })}
              placeholder="field path (e.g. status)" className="rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none" />
            <select value={c.op} onChange={(e) => updateCondition(c.id, { op: e.target.value as AutomationConditionOp })}
              className="rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none">
              {AUTOMATION_CONDITION_OPS.map((o) => <option key={o} value={o} className="bg-[#0b0f14]">{OP_LABEL[o]}</option>)}
            </select>
            <input defaultValue={typeof c.value === "string" ? c.value : JSON.stringify(c.value ?? "")}
              onBlur={(e) => updateCondition(c.id, { value: e.target.value as unknown as never })}
              placeholder="value" className="rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none" />
            <button onClick={() => deleteCondition(c.id)} className="rounded-full p-2 text-silver-dim hover:text-rose-300"><Trash2 className="h-4 w-4" /></button>
          </div>
        ))}
      </div>

      <div className="rounded-2xl surface-card p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg text-silver-bright">Actions</h2>
          <button onClick={addAction} className="inline-flex items-center gap-1 rounded-full bg-white/[0.05] px-3 py-1.5 text-xs text-silver-bright hover:bg-white/[0.08]">
            <Plus className="h-3 w-3" /> Add action
          </button>
        </div>
        {acts.length === 0 && <div className="text-sm text-silver-dim">No actions yet.</div>}
        {acts.map((a) => (
          <div key={a.id} className="rounded-xl border border-white/10 bg-white/[0.02] p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <select value={a.action_type} onChange={(e) => updateAction(a.id, { action_type: e.target.value as AutomationAction })}
                className="rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none">
                {AUTOMATION_ACTIONS.map((t) => <option key={t} value={t} className="bg-[#0b0f14]">{ACTION_LABEL[t]}</option>)}
              </select>
              <button onClick={() => deleteAction(a.id)} className="rounded-full p-2 text-silver-dim hover:text-rose-300"><Trash2 className="h-4 w-4" /></button>
            </div>
            <textarea rows={3} defaultValue={JSON.stringify(a.config ?? {}, null, 2)}
              onBlur={(e) => {
                try { const parsed = JSON.parse(e.target.value || "{}"); void updateAction(a.id, { config: parsed }); }
                catch { alert("Config must be valid JSON"); }
              }}
              className="w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 font-mono text-xs text-silver-bright outline-none focus:border-primary/50" />
            <p className="text-[11px] text-silver-dim">
              JSON config — e.g. <code>{`{ "audience": "admin", "notification_type": "new_lead", "title": "..." }`}</code>
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
