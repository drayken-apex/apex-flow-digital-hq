import { createFileRoute, redirect, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Users, Mail, KeyRound, Loader2, Search, ExternalLink } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  listTeamAccounts,
  sendAccountEmail,
  type TeamAccountRow,
} from "@/lib/admin-account-email.functions";
import { ROLE_LABEL, type AppRole } from "@/hooks/use-role";

export const Route = createFileRoute("/_authenticated/admin/team")({
  ssr: false,
  beforeLoad: async () => {
    const { data: isOwner } = await supabase.rpc("am_i_platform_owner");
    if (!isOwner) throw redirect({ to: "/admin" });
  },
  head: () => ({
    meta: [
      { title: "Team Roster — Apex Owner Console" },
      { name: "description", content: "Every worker and client account, with password setup email status." },
      { property: "og:title", content: "Team Roster — Apex Owner Console" },
      { property: "og:description", content: "Every worker and client account, with password setup email status." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: TeamPage,
});

const INTERNAL = ["platform_owner", "admin", "manager", "employee", "partner"];

function when(value: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function TeamPage() {
  const load = useServerFn(listTeamAccounts);
  const send = useServerFn(sendAccountEmail);
  const [rows, setRows] = useState<TeamAccountRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"team" | "customers">("team");
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);

  const refresh = useCallback(async () => {
    try {
      setRows(await load({}));
    } catch (err) {
      setMsg({ tone: "err", text: err instanceof Error ? err.message : "Couldn't load accounts" });
    } finally {
      setLoading(false);
    }
  }, [load]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const visible = useMemo(() => {
    const term = q.trim().toLowerCase();
    return rows
      .filter((r) => {
        const internal = r.roles.some((role) => INTERNAL.includes(role));
        return tab === "team" ? internal : !internal;
      })
      .filter(
        (r) =>
          !term ||
          r.email.toLowerCase().includes(term) ||
          (r.fullName ?? "").toLowerCase().includes(term) ||
          (r.position ?? "").toLowerCase().includes(term),
      );
  }, [rows, tab, q]);

  const act = async (row: TeamAccountRow, action: "set_password" | "temp_password") => {
    const internal = row.roles.some((r) => INTERNAL.includes(r));
    const role =
      (row.roles.find((r) => ["admin", "manager", "employee", "partner", "customer"].includes(r)) as
        | string
        | undefined) ?? (internal ? "employee" : "customer");
    setBusy(`${row.id}:${action}`);
    setMsg(null);
    try {
      await send({
        data: {
          email: row.email,
          action,
          role,
          redirectTo: `${window.location.origin}/reset-password`,
        },
      });
      setMsg({
        tone: "ok",
        text:
          action === "temp_password"
            ? `${row.email} was reset to the temporary password.`
            : `Password setup email sent to ${row.email}.`,
      });
      await refresh();
    } catch (err) {
      setMsg({ tone: "err", text: err instanceof Error ? err.message : "That didn't send" });
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-silver-dim">
          <Users className="h-4 w-4 text-primary" /> Owner controls
        </div>
        <h1 className="mt-2 font-display text-3xl font-semibold text-silver-bright">Team roster</h1>
        <p className="mt-2 max-w-2xl text-sm text-silver-dim">
          Everyone with an account, split between your team and your clients. See who still needs to set a
          password, when their last setup email went out, and resend it in one click.
        </p>
        <Link
          to="/admin/emails"
          className="mt-3 inline-flex items-center gap-2 text-sm text-primary hover:underline"
        >
          <Mail className="h-4 w-4" /> Set up a new account email
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-flex rounded-full border border-white/10 p-1">
          {(["team", "customers"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`rounded-full px-4 py-1.5 text-sm transition-colors ${
                tab === t ? "bg-primary text-[#08111c]" : "text-silver-dim hover:text-silver-bright"
              }`}
            >
              {t === "team" ? "Team" : "Customers"}
            </button>
          ))}
        </div>
        <label className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-silver-dim" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name, email or position"
            className="w-full rounded-lg border border-white/10 bg-white/[0.02] py-2 pl-9 pr-3 text-sm text-silver-bright outline-none focus:border-primary/50"
          />
        </label>
      </div>

      {msg && (
        <p
          className={`rounded-md border px-3 py-2 text-xs ${
            msg.tone === "ok"
              ? "border-primary/30 bg-primary/10 text-primary"
              : "border-destructive/30 bg-destructive/10 text-destructive"
          }`}
        >
          {msg.text}
        </p>
      )}

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-silver-dim">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading accounts…
        </div>
      ) : visible.length === 0 ? (
        <p className="rounded-2xl surface-card p-6 text-sm text-silver-dim">
          No {tab === "team" ? "team" : "client"} accounts match that search yet.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-2xl surface-card">
          <table className="w-full min-w-[840px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-white/[0.08] text-left text-xs uppercase tracking-[0.12em] text-silver-dim">
                <th className="px-5 py-3 font-medium">Person</th>
                <th className="px-3 py-3 font-medium">Access</th>
                <th className="px-3 py-3 font-medium">Password set</th>
                <th className="px-3 py-3 font-medium">Last email</th>
                <th className="px-5 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((r) => (
                <tr key={r.id} className="border-b border-white/[0.05] last:border-0">
                  <td className="px-5 py-3">
                    <div className="font-medium text-silver-bright">{r.fullName ?? r.email}</div>
                    <div className="text-xs text-silver-dim">{r.email}</div>
                    {r.position && <div className="text-xs text-silver-dim">{r.position}</div>}
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex flex-wrap gap-1">
                      {r.roles.length === 0 ? (
                        <span className="text-xs text-silver-dim">No role assigned</span>
                      ) : (
                        r.roles.map((role) => (
                          <span
                            key={role}
                            className="rounded-full border border-white/10 px-2 py-0.5 text-xs text-silver-dim"
                          >
                            {ROLE_LABEL[role as AppRole] ?? role}
                          </span>
                        ))
                      )}
                    </div>
                  </td>
                  <td className="px-3 py-3 text-xs">
                    {r.lastSignInAt ? (
                      <span className="text-primary">Signed in {when(r.lastSignInAt)}</span>
                    ) : (
                      <span className="text-silver-dim">Never signed in</span>
                    )}
                  </td>
                  <td className="px-3 py-3 text-xs text-silver-dim">
                    {when(r.lastEmailAt)}
                    {r.lastEmailAction === "reset_to_temp_password" && r.lastEmailAt ? " (temp password)" : ""}
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <button
                        onClick={() => void act(r, "set_password")}
                        disabled={busy === `${r.id}:set_password`}
                        className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1.5 text-xs font-medium text-[#08111c] disabled:opacity-60"
                      >
                        <Mail className="h-3.5 w-3.5" />
                        {busy === `${r.id}:set_password` ? "Sending…" : "Send setup email"}
                      </button>
                      <button
                        onClick={() => void act(r, "temp_password")}
                        disabled={busy === `${r.id}:temp_password`}
                        className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 text-xs text-silver-bright disabled:opacity-60"
                      >
                        <KeyRound className="h-3.5 w-3.5" />
                        {busy === `${r.id}:temp_password` ? "Applying…" : "Temp password"}
                      </button>
                      <Link
                        to="/admin/users/$id"
                        params={{ id: r.id }}
                        className="inline-flex items-center gap-1 text-xs text-silver-dim hover:text-primary"
                      >
                        Manage <ExternalLink className="h-3 w-3" />
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
