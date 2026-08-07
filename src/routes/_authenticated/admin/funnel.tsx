import { createFileRoute, redirect, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Crown, Filter, Loader2, TrendingDown } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/admin/funnel")({
  ssr: false,
  beforeLoad: async () => {
    const { data: isOwner } = await supabase.rpc("am_i_platform_owner");
    if (!isOwner) throw redirect({ to: "/admin" });
  },
  head: () => ({
    meta: [
      { title: "Funnel Analytics — Apex Owner Console" },
      { name: "description", content: "Where visitors start forms and where they quit." },
      { property: "og:title", content: "Funnel Analytics — Apex Owner Console" },
      { property: "og:description", content: "Where visitors start forms and where they quit." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: FunnelPage,
});

type Row = {
  id: string;
  event_type: string;
  form_key: string;
  path: string | null;
  session_id: string | null;
  created_at: string;
};

const RANGES = [
  { value: 1, label: "24 hours" },
  { value: 7, label: "7 days" },
  { value: 30, label: "30 days" },
] as const;

function FunnelPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [days, setDays] = useState<number>(7);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    const since = new Date(Date.now() - days * 86_400_000).toISOString();
    const { data, error } = await (supabase.from("funnel_events") as any)
      .select("id, event_type, form_key, path, session_id, created_at")
      .gte("created_at", since)
      .order("created_at", { ascending: false })
      .limit(5000);
    if (error) setError(error.message);
    setRows((data ?? []) as Row[]);
    setLoading(false);
  }, [days]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const byForm = useMemo(() => {
    const map = new Map<string, { starts: Set<string>; submits: Set<string>; errors: number }>();
    for (const r of rows) {
      const entry = map.get(r.form_key) ?? { starts: new Set<string>(), submits: new Set<string>(), errors: 0 };
      const key = r.session_id ?? r.id;
      if (r.event_type === "form_start") entry.starts.add(key);
      if (r.event_type === "form_submit") entry.submits.add(key);
      if (r.event_type === "form_error") entry.errors += 1;
      map.set(r.form_key, entry);
    }
    return [...map.entries()]
      .map(([formKey, v]) => {
        const starts = v.starts.size;
        const submits = v.submits.size;
        return {
          formKey,
          starts,
          submits,
          errors: v.errors,
          abandoned: Math.max(starts - submits, 0),
          rate: starts > 0 ? Math.round((submits / starts) * 100) : null,
        };
      })
      .sort((a, b) => b.starts - a.starts);
  }, [rows]);

  const ctaClicks = useMemo(() => rows.filter((r) => r.event_type === "cta_click").length, [rows]);
  const totalStarts = byForm.reduce((n, f) => n + f.starts, 0);
  const totalSubmits = byForm.reduce((n, f) => n + f.submits, 0);
  const overall = totalStarts > 0 ? Math.round((totalSubmits / totalStarts) * 100) : null;

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-silver-dim">
          <Crown className="h-3.5 w-3.5 text-primary" /> Owner only
        </div>
        <h1 className="font-display text-2xl font-semibold text-silver-bright">Funnel Analytics</h1>
        <p className="max-w-2xl text-sm text-silver-dim">
          Every time someone starts one of your forms and whether they finished it. Anonymous — no names,
          no emails, just where people quit so you know which page to fix.
        </p>
      </header>

      <div className="flex flex-wrap items-center gap-2">
        <Filter className="h-4 w-4 text-silver-dim" />
        {RANGES.map((r) => (
          <button
            key={r.value}
            type="button"
            onClick={() => setDays(r.value)}
            className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
              days === r.value
                ? "border-primary/40 bg-primary/10 text-primary"
                : "border-white/10 text-silver-dim hover:text-silver-bright"
            }`}
          >
            Last {r.label}
          </button>
        ))}
      </div>

      {error ? (
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-silver-bright">
          {error}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-4">
        <Stat label="Forms started" value={totalStarts} />
        <Stat label="Forms submitted" value={totalSubmits} />
        <Stat label="Completion rate" value={overall === null ? "—" : `${overall}%`} />
        <Stat label="CTA clicks" value={ctaClicks} />
      </div>

      <div className="surface-card overflow-hidden rounded-2xl">
        <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-4">
          <h2 className="text-sm font-semibold text-silver-bright">By form</h2>
          {loading ? <Loader2 className="h-4 w-4 animate-spin text-silver-dim" /> : null}
        </div>
        {byForm.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-silver-dim">
            {loading
              ? "Loading…"
              : "No form activity recorded in this window yet. Data appears as visitors interact with your forms."}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/[0.06] text-left text-xs uppercase tracking-wider text-silver-dim">
                  <th className="px-5 py-3 font-medium">Form</th>
                  <th className="px-5 py-3 font-medium">Started</th>
                  <th className="px-5 py-3 font-medium">Submitted</th>
                  <th className="px-5 py-3 font-medium">Abandoned</th>
                  <th className="px-5 py-3 font-medium">Errors</th>
                  <th className="px-5 py-3 font-medium">Completion</th>
                </tr>
              </thead>
              <tbody>
                {byForm.map((f) => (
                  <tr key={f.formKey} className="border-b border-white/[0.04] last:border-0">
                    <td className="px-5 py-3 text-silver-bright">{f.formKey}</td>
                    <td className="px-5 py-3 text-silver">{f.starts}</td>
                    <td className="px-5 py-3 text-silver">{f.submits}</td>
                    <td className="px-5 py-3 text-silver">
                      <span className="inline-flex items-center gap-1.5">
                        {f.abandoned > 0 ? <TrendingDown className="h-3.5 w-3.5 text-amber-400" /> : null}
                        {f.abandoned}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-silver">{f.errors}</td>
                    <td className="px-5 py-3">
                      <span
                        className={
                          f.rate === null
                            ? "text-silver-dim"
                            : f.rate >= 50
                              ? "text-emerald-400"
                              : f.rate >= 25
                                ? "text-amber-400"
                                : "text-rose-400"
                        }
                      >
                        {f.rate === null ? "—" : `${f.rate}%`}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="text-xs text-silver-dim">
        Leads themselves live in{" "}
        <Link to="/admin/leads" search={{ status: "all", source: "all", q: "" }} className="text-primary hover:underline">
          Leads
        </Link>
        .
      </p>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="surface-card rounded-2xl p-5">
      <div className="text-xs uppercase tracking-wider text-silver-dim">{label}</div>
      <div className="mt-2 font-display text-2xl font-semibold text-silver-bright">{value}</div>
    </div>
  );
}
