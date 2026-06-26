import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Plus, Zap } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { AUTOMATION_TRIGGERS, TRIGGER_LABEL, type AutomationTrigger, formatWhen } from "@/lib/automation-constants";

export const Route = createFileRoute("/_authenticated/admin/automations/")({
  component: AutomationsIndex,
});

type Row = {
  id: string;
  name: string;
  description: string | null;
  trigger_type: AutomationTrigger;
  is_active: boolean;
  priority: number;
  last_run_at: string | null;
  created_at: string;
};

function AutomationsIndex() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [trigger, setTrigger] = useState<AutomationTrigger>("lead_created");

  const load = async () => {
    const { data } = await supabase
      .from("automation_rules")
      .select("id, name, description, trigger_type, is_active, priority, last_run_at, created_at")
      .order("priority").order("created_at", { ascending: false });
    setRows((data ?? []) as Row[]);
    setLoading(false);
  };
  useEffect(() => { void load(); }, []);

  const create = async () => {
    if (!name.trim()) return;
    const { data: u } = await supabase.auth.getUser();
    await supabase.from("automation_rules").insert({
      name: name.trim(), trigger_type: trigger, created_by: u.user?.id ?? null,
    });
    setName("");
    void load();
  };

  const toggle = async (id: string, is_active: boolean) => {
    await supabase.from("automation_rules").update({ is_active }).eq("id", id);
    void load();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-silver-bright">Automations</h1>
          <p className="text-sm text-silver-dim">Internal rules that react to Apex events.</p>
        </div>
        <Link to="/admin/automation-runs" className="text-sm text-primary hover:underline">View run history →</Link>
      </div>

      <div className="rounded-2xl surface-card p-5 space-y-3">
        <div className="flex items-center gap-2 text-silver-bright"><Plus className="h-4 w-4 text-primary" /><h2 className="font-display text-lg">New automation rule</h2></div>
        <div className="grid gap-3 md:grid-cols-[2fr_1fr_auto]">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Rule name"
            className="rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none focus:border-primary/50" />
          <select value={trigger} onChange={(e) => setTrigger(e.target.value as AutomationTrigger)}
            className="rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none">
            {AUTOMATION_TRIGGERS.map((t) => <option key={t} value={t} className="bg-[#0b0f14]">{TRIGGER_LABEL[t]}</option>)}
          </select>
          <button onClick={create} className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-[#08111c] hover:bg-primary/90">Create</button>
        </div>
      </div>

      <div className="rounded-2xl surface-card overflow-hidden">
        {loading ? <div className="p-8 text-center text-silver-dim">Loading…</div>
          : rows.length === 0 ? (
            <div className="p-12 text-center text-silver-dim"><Zap className="mx-auto mb-2 h-6 w-6 opacity-50" />No automation rules yet.</div>
          ) : (
          <div className="divide-y divide-white/[0.06]">
            {rows.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 p-5">
                <div className="min-w-0">
                  <Link to="/admin/automations/$id" params={{ id: r.id }} className="font-display text-lg text-silver-bright hover:text-primary">{r.name}</Link>
                  <div className="text-xs text-silver-dim">
                    {TRIGGER_LABEL[r.trigger_type]} · priority {r.priority} · last run {formatWhen(r.last_run_at)}
                  </div>
                  {r.description && <div className="text-sm text-silver-bright/80 mt-1">{r.description}</div>}
                </div>
                <label className="inline-flex items-center gap-2 text-xs text-silver-dim">
                  <input type="checkbox" checked={r.is_active} onChange={(e) => toggle(r.id, e.target.checked)} />
                  {r.is_active ? "Active" : "Disabled"}
                </label>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
