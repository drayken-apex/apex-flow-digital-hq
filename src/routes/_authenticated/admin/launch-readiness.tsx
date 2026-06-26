import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Rocket, Check, Circle, AlertTriangle, MinusCircle, Loader2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/admin/launch-readiness")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Launch Readiness — Apex Admin" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: LaunchReadiness,
});

type Item = {
  id: string;
  section: string;
  title: string;
  description: string | null;
  status: "not_started" | "in_progress" | "blocked" | "complete" | "not_applicable";
  owner: string | null;
  notes: string | null;
  sort_order: number;
  updated_at: string;
};

const STATUS_OPTIONS: Item["status"][] = ["not_started", "in_progress", "blocked", "complete", "not_applicable"];

const STATUS_TONE: Record<Item["status"], string> = {
  not_started: "bg-white/5 text-silver-dim border-white/10",
  in_progress: "bg-blue-500/15 text-blue-200 border-blue-400/20",
  blocked: "bg-red-500/15 text-red-200 border-red-400/20",
  complete: "bg-emerald-500/15 text-emerald-200 border-emerald-400/20",
  not_applicable: "bg-white/5 text-silver-dim border-white/10",
};

function StatusIcon({ status }: { status: Item["status"] }) {
  if (status === "complete") return <Check className="h-3.5 w-3.5" />;
  if (status === "in_progress") return <Loader2 className="h-3.5 w-3.5" />;
  if (status === "blocked") return <AlertTriangle className="h-3.5 w-3.5" />;
  if (status === "not_applicable") return <MinusCircle className="h-3.5 w-3.5" />;
  return <Circle className="h-3.5 w-3.5" />;
}

function LaunchReadiness() {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const { data, error } = await (supabase as any)
      .from("launch_checklist_items")
      .select("*")
      .order("sort_order", { ascending: true });
    if (error) toast.error(error.message);
    setItems((data ?? []) as Item[]);
    setLoading(false);
  };
  useEffect(() => { void load(); }, []);

  const update = async (id: string, patch: Partial<Item>) => {
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, ...patch } as Item : i)));
    const { error } = await (supabase as any).from("launch_checklist_items").update(patch).eq("id", id);
    if (error) { toast.error(error.message); void load(); }
  };

  const grouped = useMemo(() => {
    const m = new Map<string, Item[]>();
    for (const i of items) {
      if (!m.has(i.section)) m.set(i.section, []);
      m.get(i.section)!.push(i);
    }
    return Array.from(m.entries());
  }, [items]);

  const total = items.length;
  const done = items.filter((i) => i.status === "complete" || i.status === "not_applicable").length;
  const pct = total ? Math.round((done / total) * 100) : 0;

  return (
    <div className="space-y-8">
      <header className="flex items-center justify-between">
        <div>
          <div className="text-xs uppercase tracking-[0.18em] text-silver-dim">Production Hardening</div>
          <h1 className="font-display text-3xl font-semibold text-silver-bright flex items-center gap-2">
            <Rocket className="h-6 w-6 text-primary" /> Launch readiness
          </h1>
          <p className="mt-1 text-sm text-silver">Track every system before going live.</p>
        </div>
        <div className="rounded-2xl surface-card px-5 py-3 text-right">
          <div className="text-xs uppercase tracking-wider text-silver-dim">Ready</div>
          <div className="font-display text-2xl font-semibold text-silver-bright tabular-nums">{pct}%</div>
          <div className="text-xs text-silver-dim">{done} / {total}</div>
        </div>
      </header>

      {loading ? (
        <div className="rounded-2xl surface-card p-6 text-sm text-silver-dim">Loading checklist…</div>
      ) : (
        <div className="space-y-6">
          {grouped.map(([section, rows]) => (
            <section key={section} className="rounded-2xl surface-card p-5">
              <h2 className="font-display text-lg font-semibold text-silver-bright mb-3">{section}</h2>
              <div className="divide-y divide-white/[0.06]">
                {rows.map((i) => (
                  <div key={i.id} className="grid gap-3 py-3 md:grid-cols-[1fr_auto_auto_auto] md:items-center">
                    <div>
                      <div className="text-sm text-silver-bright">{i.title}</div>
                      <textarea
                        defaultValue={i.notes ?? ""}
                        placeholder="Notes…"
                        onBlur={(e) => update(i.id, { notes: e.target.value })}
                        className="mt-1 w-full resize-none rounded-md border border-white/[0.06] bg-white/[0.02] px-2 py-1 text-xs text-silver-bright placeholder:text-silver-dim focus:outline-none focus:border-primary/40"
                        rows={1}
                      />
                    </div>
                    <input
                      defaultValue={i.owner ?? ""}
                      placeholder="Owner"
                      onBlur={(e) => update(i.id, { owner: e.target.value })}
                      className="rounded-md border border-white/[0.06] bg-white/[0.02] px-2 py-1 text-xs text-silver-bright placeholder:text-silver-dim focus:outline-none focus:border-primary/40 w-32"
                    />
                    <select
                      value={i.status}
                      onChange={(e) => update(i.id, { status: e.target.value as Item["status"] })}
                      className={`rounded-full border px-3 py-1 text-xs capitalize ${STATUS_TONE[i.status]}`}
                    >
                      {STATUS_OPTIONS.map((s) => (
                        <option key={s} value={s} className="bg-black">{s.replace(/_/g, " ")}</option>
                      ))}
                    </select>
                    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] uppercase tracking-wider ${STATUS_TONE[i.status]}`}>
                      <StatusIcon status={i.status} />
                      {new Date(i.updated_at).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
