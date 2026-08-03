import { createFileRoute, redirect } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, MailCheck, MousePointerClick, Search, ShieldCheck, Eye } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { listEmailTracking, type EmailTrackingRow } from "@/lib/admin-email-tracking.functions";
import { shortDate } from "@/lib/owner-console";

export const Route = createFileRoute("/_authenticated/admin/email-tracking")({
  ssr: false,
  beforeLoad: async () => {
    const { data: isOwner } = await supabase.rpc("am_i_platform_owner");
    if (!isOwner) throw redirect({ to: "/admin" });
  },
  head: () => ({
    meta: [
      { title: "Email Tracking — Apex Owner Console" },
      {
        name: "description",
        content: "Delivery, open and click history for every password setup email you send.",
      },
      { property: "og:title", content: "Email Tracking — Apex Owner Console" },
      {
        property: "og:description",
        content: "Delivery, open and click history for every password setup email you send.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: EmailTrackingPage,
});

type Filter = "all" | "workers" | "customers" | "opened" | "clicked" | "no-open" | "failed";

const STATUS_TONE: Record<string, string> = {
  sent: "bg-primary/10 text-primary",
  pending: "bg-white/[0.05] text-silver-dim",
  suppressed: "bg-amber-500/10 text-amber-300",
  dlq: "bg-red-500/10 text-red-300",
  failed: "bg-red-500/10 text-red-300",
  bounced: "bg-red-500/10 text-red-300",
  complained: "bg-red-500/10 text-red-300",
};

function isWorker(row: EmailTrackingRow) {
  return row.roles.some((r) => r !== "customer");
}

function timeStamp(value: string | null) {
  if (!value) return "—";
  const d = new Date(value);
  return `${shortDate(value)} · ${d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`;
}

function EmailTrackingPage() {
  const load = useServerFn(listEmailTracking);
  const [rows, setRows] = useState<EmailTrackingRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      setRows(await load({}));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load email tracking");
    } finally {
      setLoading(false);
    }
  }, [load]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const counts = useMemo(
    () => ({
      all: rows.length,
      workers: rows.filter(isWorker).length,
      customers: rows.filter((r) => !isWorker(r)).length,
      opened: rows.filter((r) => r.openCount > 0).length,
      clicked: rows.filter((r) => r.clickCount > 0).length,
      "no-open": rows.filter((r) => r.openCount === 0 && r.clickCount === 0).length,
      failed: rows.filter((r) => ["dlq", "failed", "bounced", "suppressed"].includes(r.status)).length,
    }),
    [rows],
  );

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return rows.filter((r) => {
      if (filter === "workers" && !isWorker(r)) return false;
      if (filter === "customers" && isWorker(r)) return false;
      if (filter === "opened" && r.openCount === 0) return false;
      if (filter === "clicked" && r.clickCount === 0) return false;
      if (filter === "no-open" && (r.openCount > 0 || r.clickCount > 0)) return false;
      if (filter === "failed" && !["dlq", "failed", "bounced", "suppressed"].includes(r.status)) return false;
      if (!term) return true;
      return `${r.recipient} ${r.fullName ?? ""} ${r.position ?? ""} ${r.roles.join(" ")}`
        .toLowerCase()
        .includes(term);
    });
  }, [rows, q, filter]);

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-silver-dim">
          <ShieldCheck className="h-3.5 w-3.5 text-primary" /> Owner only
        </div>
        <h1 className="font-display text-2xl font-semibold text-silver-bright">Email Tracking</h1>
        <p className="max-w-2xl text-sm text-silver-dim">
          Every password setup email you've sent, who it went to, whether it was delivered, and whether they
          opened it or clicked the setup link. Anyone sitting at "Not opened" is a good candidate for a resend.
        </p>
      </header>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-4">
        {([
          ["Sent", counts.all, MailCheck],
          ["Opened", counts.opened, Eye],
          ["Clicked", counts.clicked, MousePointerClick],
          ["Not opened", counts["no-open"], Eye],
        ] as [string, number, typeof Eye][]).map(([label, value, Icon]) => (
          <div key={label} className="rounded-2xl surface-card p-4">
            <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-silver-dim">
              <Icon className="h-3.5 w-3.5 text-primary" /> {label}
            </div>
            <div className="mt-2 font-display text-2xl text-silver-bright">{value}</div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {([
          ["all", "All sends"],
          ["workers", "Workers"],
          ["customers", "Clients"],
          ["opened", "Opened"],
          ["clicked", "Clicked link"],
          ["no-open", "Not opened"],
          ["failed", "Delivery issues"],
        ] as [Filter, string][]).map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => setFilter(value)}
            className={`rounded-full px-4 py-2 text-sm transition-colors ${
              filter === value ? "bg-primary/15 text-primary" : "text-silver-dim hover:bg-white/[0.04]"
            }`}
          >
            {label} <span className="text-xs opacity-70">{counts[value]}</span>
          </button>
        ))}
        <div className="relative ml-auto">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-silver-dim" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search email, name or title"
            className="w-72 rounded-full border border-white/10 bg-white/[0.03] py-2 pl-9 pr-4 text-sm text-silver-bright placeholder:text-silver-dim focus:border-primary/40 focus:outline-none"
          />
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl surface-card">
        {loading ? (
          <div className="flex items-center gap-2 p-8 text-sm text-silver-dim">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading email history…
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-sm text-silver-dim">
            No password setup emails match this view yet. Sends will appear here the moment they leave the queue.
          </div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/[0.06] text-xs uppercase tracking-wide text-silver-dim">
              <tr>
                <th className="px-4 py-3">Recipient</th>
                <th className="px-4 py-3">Who</th>
                <th className="px-4 py-3">Sent</th>
                <th className="px-4 py-3">Delivery</th>
                <th className="px-4 py-3">Opened</th>
                <th className="px-4 py-3">Clicked</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.messageId} className="border-b border-white/[0.04] last:border-0">
                  <td className="px-4 py-3 text-silver-bright">
                    {r.recipient}
                    {r.kind === "test" && (
                      <span className="ml-2 rounded-full bg-white/[0.05] px-2 py-0.5 text-[10px] uppercase tracking-wide text-silver-dim">
                        Test
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-silver-dim">
                    {r.fullName ?? "Unnamed"}
                    <span className="block text-xs opacity-70">
                      {r.position ?? (r.roles.length ? r.roles.join(", ") : "Not designated")}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-silver-dim">{timeStamp(r.sentAt)}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs ${
                        STATUS_TONE[r.status] ?? "bg-white/[0.05] text-silver-dim"
                      }`}
                    >
                      {r.status === "dlq" ? "failed" : r.status}
                    </span>
                    {r.errorMessage && (
                      <span className="mt-1 block text-xs text-red-300">{r.errorMessage}</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-silver-dim">
                    {r.openCount === 0 ? (
                      <span className="text-xs">Not opened</span>
                    ) : (
                      <>
                        {timeStamp(r.firstOpenAt)}
                        <span className="block text-xs opacity-70">
                          {r.openCount} open{r.openCount === 1 ? "" : "s"} · last {timeStamp(r.lastOpenAt)}
                        </span>
                      </>
                    )}
                  </td>
                  <td className="px-4 py-3 text-silver-dim">
                    {r.clickCount === 0 ? (
                      <span className="text-xs">No click</span>
                    ) : (
                      <>
                        {timeStamp(r.firstClickAt)}
                        <span className="block text-xs opacity-70">
                          {r.clickCount} click{r.clickCount === 1 ? "" : "s"}
                        </span>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <p className="text-xs text-silver-dim">
        Opens are measured with a tracking pixel, so a recipient who blocks images can read the email without
        registering an open — a click is the stronger signal. Clicks are recorded when someone follows the setup
        link, and the link still works exactly as before.
      </p>
    </div>
  );
}
