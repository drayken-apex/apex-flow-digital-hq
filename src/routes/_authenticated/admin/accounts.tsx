import { createFileRoute, redirect } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { KeyRound, Loader2, Search, ShieldCheck, MailCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { listAccountEmails, sendPasswordResetEmail, type AccountEmailRow } from "@/lib/admin-accounts.functions";
import { shortDate } from "@/lib/owner-console";

export const Route = createFileRoute("/_authenticated/admin/accounts")({
  ssr: false,
  beforeLoad: async () => {
    const { data: isOwner } = await supabase.rpc("am_i_platform_owner");
    if (!isOwner) throw redirect({ to: "/admin" });
  },
  head: () => ({
    meta: [
      { title: "Account Access — Apex Owner Console" },
      { name: "description", content: "Every email with an account on the platform and its password status." },
      { property: "og:title", content: "Account Access — Apex Owner Console" },
      { property: "og:description", content: "Every email with an account on the platform and its password status." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: AccountsPage,
});

type Filter = "all" | "set" | "pending" | "undesignated";

function AccountsPage() {
  const load = useServerFn(listAccountEmails);
  const reset = useServerFn(sendPasswordResetEmail);
  const [rows, setRows] = useState<AccountEmailRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      setRows(await load({}));
    } catch (e) {
      setMsg({ tone: "err", text: e instanceof Error ? e.message : "Could not load accounts" });
    } finally {
      setLoading(false);
    }
  }, [load]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return rows.filter((r) => {
      if (filter === "set" && !r.passwordSet) return false;
      if (filter === "pending" && r.passwordSet) return false;
      if (filter === "undesignated" && (r.roles.length > 0 || !!r.position)) return false;
      if (!term) return true;
      return `${r.email} ${r.fullName ?? ""} ${r.position ?? ""} ${r.roles.join(" ")}`.toLowerCase().includes(term);
    });
  }, [rows, q, filter]);

  const counts = useMemo(
    () => ({
      all: rows.length,
      set: rows.filter((r) => r.passwordSet).length,
      pending: rows.filter((r) => !r.passwordSet).length,
      undesignated: rows.filter((r) => r.roles.length === 0 && !r.position).length,
    }),
    [rows],
  );

  const sendReset = async (email: string) => {
    setBusy(email);
    setMsg(null);
    try {
      await reset({ data: { email, redirectTo: `${window.location.origin}/reset-password` } });
      setMsg({ tone: "ok", text: `Password reset link sent to ${email}.` });
      void refresh();
    } catch (e) {
      setMsg({ tone: "err", text: e instanceof Error ? e.message : "Could not send that reset email" });
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-silver-dim">
          <ShieldCheck className="h-3.5 w-3.5 text-primary" /> Owner only
        </div>
        <h1 className="font-display text-2xl font-semibold text-silver-bright">Account Access</h1>
        <p className="max-w-2xl text-sm text-silver-dim">
          Every email address with an account on this platform — including ones invited but never named or
          assigned a role. Send a reset link from here any time someone is locked out.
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

      <div className="flex flex-wrap items-center gap-2">
        {([
          ["all", "All accounts"],
          ["set", "Password set"],
          ["pending", "Awaiting setup"],
          ["undesignated", "Not designated"],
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

      <div className="overflow-hidden rounded-2xl surface-card">
        {loading ? (
          <div className="flex items-center gap-2 p-8 text-sm text-silver-dim">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading accounts…
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-sm text-silver-dim">No accounts match this view yet.</div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/[0.06] text-xs uppercase tracking-wide text-silver-dim">
              <tr>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Designation</th>
                <th className="px-4 py-3">Roles</th>
                <th className="px-4 py-3">Password</th>
                <th className="px-4 py-3">Last email</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.id} className="border-b border-white/[0.04] last:border-0">
                  <td className="px-4 py-3 text-silver-bright">{r.email}</td>
                  <td className="px-4 py-3 text-silver-dim">{r.fullName ?? "Unnamed"}</td>
                  <td className="px-4 py-3 text-silver-dim">{r.position ?? "—"}</td>
                  <td className="px-4 py-3 text-silver-dim">{r.roles.length ? r.roles.join(", ") : "Not designated"}</td>
                  <td className="px-4 py-3">
                    {r.passwordSet ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs text-primary">
                        <MailCheck className="h-3 w-3" /> Set
                      </span>
                    ) : (
                      <span className="rounded-full bg-white/[0.05] px-2.5 py-1 text-xs text-silver-dim">
                        Awaiting setup
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-silver-dim">{shortDate(r.lastEmailAt)}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      disabled={busy === r.email}
                      onClick={() => void sendReset(r.email)}
                      className="inline-flex items-center gap-2 rounded-full border border-white/10 px-3 py-1.5 text-xs text-silver-bright transition-colors hover:border-primary/40 hover:text-primary disabled:opacity-50"
                    >
                      {busy === r.email ? <Loader2 className="h-3 w-3 animate-spin" /> : <KeyRound className="h-3 w-3" />}
                      Send reset link
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <p className="text-xs text-silver-dim">
        “Password set” means the account has signed in at least once. Reset links are single-use and expire, and
        they send from your verified sending domain.
      </p>
    </div>
  );
}
