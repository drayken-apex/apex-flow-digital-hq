import { createFileRoute, redirect } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Crown, Loader2, Plus, RefreshCw, Trash2, DollarSign } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { syncSquareRevenue, squareStatus } from "@/lib/admin-revenue.functions";
import { money, shortDate } from "@/lib/owner-console";

export const Route = createFileRoute("/_authenticated/admin/revenue")({
  ssr: false,
  beforeLoad: async () => {
    const { data: isOwner } = await supabase.rpc("am_i_platform_owner");
    if (!isOwner) throw redirect({ to: "/admin" });
  },
  head: () => ({
    meta: [
      { title: "Revenue — Apex Owner Console" },
      { name: "description", content: "Track revenue from Square alongside manual entries." },
      { property: "og:title", content: "Revenue — Apex Owner Console" },
      { property: "og:description", content: "Track revenue from Square alongside manual entries." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: RevenuePage,
});

type Entry = {
  id: string;
  source: string;
  amount_cents: number;
  currency: string;
  occurred_at: string;
  description: string | null;
  customer_name: string | null;
  status: string;
};

function RevenuePage() {
  const sync = useServerFn(syncSquareRevenue);
  const status = useServerFn(squareStatus);

  const [rows, setRows] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [square, setSquare] = useState<{ connected: boolean; environment: string } | null>(null);
  const [msg, setMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);
  const [form, setForm] = useState({ amount: "", description: "", customer_name: "", occurred_at: "" });

  const refresh = useCallback(async () => {
    setLoading(true);
    const { data, error } = await (supabase.from("revenue_entries") as any)
      .select("id, source, amount_cents, currency, occurred_at, description, customer_name, status")
      .order("occurred_at", { ascending: false })
      .limit(300);
    if (error) setMsg({ tone: "err", text: error.message });
    setRows((data ?? []) as Entry[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    void refresh();
    void status().then(setSquare).catch(() => setSquare({ connected: false, environment: "production" }));
  }, [refresh, status]);

  const totals = useMemo(() => {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    const yearStart = new Date(now.getFullYear(), 0, 1).getTime();
    let month = 0;
    let year = 0;
    let all = 0;
    for (const r of rows) {
      if (r.status === "failed" || r.status === "canceled" || r.status === "refunded") continue;
      const t = new Date(r.occurred_at).getTime();
      all += r.amount_cents;
      if (t >= yearStart) year += r.amount_cents;
      if (t >= monthStart) month += r.amount_cents;
    }
    return { month, year, all };
  }, [rows]);

  const runSync = async () => {
    setSyncing(true);
    setMsg(null);
    try {
      const result = await sync({ data: { days: 90 } });
      setMsg({ tone: "ok", text: `Pulled ${result.imported} Square payments from the last 90 days.` });
      void refresh();
    } catch (e) {
      setMsg({ tone: "err", text: e instanceof Error ? e.message : "Square sync didn't finish" });
    } finally {
      setSyncing(false);
    }
  };

  const addManual = async () => {
    const dollars = Number(form.amount);
    if (!Number.isFinite(dollars) || dollars === 0) {
      setMsg({ tone: "err", text: "Enter an amount" });
      return;
    }
    const { error } = await (supabase.from("revenue_entries") as any).insert({
      source: "manual",
      amount_cents: Math.round(dollars * 100),
      currency: "USD",
      occurred_at: form.occurred_at ? new Date(form.occurred_at).toISOString() : new Date().toISOString(),
      description: form.description.trim() || null,
      customer_name: form.customer_name.trim() || null,
      status: "completed",
    });
    if (error) {
      setMsg({ tone: "err", text: error.message });
      return;
    }
    setForm({ amount: "", description: "", customer_name: "", occurred_at: "" });
    void refresh();
  };

  const remove = async (id: string) => {
    const { error } = await (supabase.from("revenue_entries") as any).delete().eq("id", id);
    if (error) {
      setMsg({ tone: "err", text: error.message });
      return;
    }
    setRows((prev) => prev.filter((r) => r.id !== id));
  };

  const inputClass =
    "rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-silver-bright placeholder:text-silver-dim focus:border-primary/40 focus:outline-none";

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-silver-dim">
          <Crown className="h-3.5 w-3.5 text-primary" /> Owner only
        </div>
        <h1 className="font-display text-2xl font-semibold text-silver-bright">Revenue</h1>
        <p className="max-w-2xl text-sm text-silver-dim">
          Square payments and anything you log by hand, in one ledger. Only you can see this page.
        </p>
      </header>

      {msg && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm ${
            msg.tone === "ok"
              ? "border-primary/30 bg-primary/10 text-primary"
              : "border-red-500/30 bg-red-500/10 text-red-300"
          }`}
        >
          {msg.text}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        {[
          { label: "This month", value: totals.month },
          { label: "This year", value: totals.year },
          { label: "All recorded", value: totals.all },
        ].map((c) => (
          <div key={c.label} className="rounded-2xl surface-card p-5">
            <div className="text-xs uppercase tracking-[0.16em] text-silver-dim">{c.label}</div>
            <div className="mt-2 font-display text-2xl font-semibold text-silver-bright">{money(c.value)}</div>
          </div>
        ))}
      </div>

      <section className="rounded-2xl surface-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-silver-bright">Square</h2>
            <p className="mt-1 text-sm text-silver-dim">
              {square === null
                ? "Checking your Square connection…"
                : square.connected
                  ? `Connected (${square.environment}). Pull the last 90 days whenever you want a fresh number.`
                  : "Square isn't connected yet — add your Square access token and this page starts filling in automatically."}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void runSync()}
            disabled={syncing || !square?.connected}
            className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-black disabled:opacity-50"
          >
            {syncing ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />} Sync Square
          </button>
        </div>
      </section>

      <section className="rounded-2xl surface-card p-5">
        <h2 className="font-display text-lg font-semibold text-silver-bright">Log revenue manually</h2>
        <div className="mt-3 grid gap-3 md:grid-cols-5">
          <input value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder="Amount (USD)" inputMode="decimal" className={inputClass} />
          <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What was it for?" className={`${inputClass} md:col-span-2`} />
          <input value={form.customer_name} onChange={(e) => setForm({ ...form, customer_name: e.target.value })} placeholder="Client" className={inputClass} />
          <input type="date" value={form.occurred_at} onChange={(e) => setForm({ ...form, occurred_at: e.target.value })} className={inputClass} aria-label="Date received" />
        </div>
        <button
          type="button"
          onClick={() => void addManual()}
          className="mt-3 inline-flex items-center gap-2 rounded-full border border-white/10 px-4 py-2 text-sm text-silver-bright hover:border-primary/40 hover:text-primary"
        >
          <Plus className="h-4 w-4" /> Add entry
        </button>
      </section>

      <div className="overflow-hidden rounded-2xl surface-card">
        {loading ? (
          <div className="flex items-center gap-2 p-8 text-sm text-silver-dim">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading ledger…
          </div>
        ) : rows.length === 0 ? (
          <div className="p-8 text-center text-sm text-silver-dim">
            <DollarSign className="mx-auto mb-2 h-5 w-5 text-primary" /> No revenue recorded yet.
          </div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/[0.06] text-xs uppercase tracking-wide text-silver-dim">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3">Client</th>
                <th className="px-4 py-3">Source</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3"> </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-b border-white/[0.04] last:border-0">
                  <td className="px-4 py-3 text-silver-dim">{shortDate(r.occurred_at)}</td>
                  <td className="px-4 py-3 text-silver-bright">{r.description ?? "—"}</td>
                  <td className="px-4 py-3 text-silver-dim">{r.customer_name ?? "—"}</td>
                  <td className="px-4 py-3 text-silver-dim capitalize">{r.source}</td>
                  <td className="px-4 py-3 text-right text-silver-bright">{money(r.amount_cents, r.currency)}</td>
                  <td className="px-4 py-3 text-right">
                    {r.source === "manual" && (
                      <button
                        type="button"
                        onClick={() => void remove(r.id)}
                        className="rounded-full p-2 text-silver-dim transition-colors hover:text-red-300"
                        aria-label="Remove entry"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
