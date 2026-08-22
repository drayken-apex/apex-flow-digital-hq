import { createFileRoute, redirect, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Check,
  Code2,
  Crown,
  KeyRound,
  Loader2,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import {
  auditBuilderAccess,
  grantBuilderAccess,
  revokeBuilderAccess,
  setBuilderAccessEnabled,
  setBuilderAccessTier,
  type AuditRow,
} from "@/lib/admin-ai-access.functions";

export const Route = createFileRoute("/_authenticated/admin/ai-access")({
  ssr: false,
  beforeLoad: async () => {
    const { data: isOwner } = await supabase.rpc("am_i_platform_owner");
    if (!isOwner) throw redirect({ to: "/admin" });
  },
  head: () => ({
    meta: [
      { title: "Apex AI Access — Apex Owner Console" },
      {
        name: "description",
        content:
          "Authorize, verify, and review which accounts can use Apex AI builder mode with coding capabilities.",
      },
      { property: "og:title", content: "Apex AI Access — Apex Owner Console" },
      {
        property: "og:description",
        content: "Owner control and verification for Apex AI builder authorization.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: AiAccessPage,
});

const field =
  "w-full rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-silver-bright placeholder:text-silver-dim/60 focus:border-primary/40 focus:outline-none";
const btn =
  "inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-sm text-silver-bright transition hover:border-primary/40 hover:text-primary disabled:opacity-50";
const chip =
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] uppercase tracking-[0.12em]";

function fmt(value: string | null): string {
  if (!value) return "never";
  return new Date(value).toLocaleString();
}

function AiAccessPage() {
  const grant = useServerFn(grantBuilderAccess);
  const toggle = useServerFn(setBuilderAccessEnabled);
  const revoke = useServerFn(revokeBuilderAccess);
  const setTierFn = useServerFn(setBuilderAccessTier);
  const audit = useServerFn(auditBuilderAccess);

  const [rows, setRows] = useState<AuditRow[]>([]);
  const [checkedAt, setCheckedAt] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [tier, setTier] = useState<"standard" | "unrestricted">("standard");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setVerifying(true);
    try {
      const result = await audit({ data: {} });
      setRows(result.rows);
      setCheckedAt(result.checkedAt);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setVerifying(false);
    }
  }, [audit]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const flagged = useMemo(() => rows.filter((r) => r.issues.length > 0).length, [rows]);
  const live = useMemo(() => rows.filter((r) => r.effectiveMode === "builder").length, [rows]);

  const add = async () => {
    setBusy(true);
    setMsg(null);
    try {
      await grant({ data: { email, tier, note } });
      setEmail("");
      setNote("");
      setMsg("Builder mode authorized.");
      await refresh();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <p className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.22em] text-silver-dim">
          <Crown className="h-3.5 w-3.5 text-primary" /> Owner only
        </p>
        <h1 className="text-2xl text-silver-bright md:text-3xl">Apex AI access</h1>
        <p className="max-w-2xl text-sm text-silver-dim">
          Everyone signed in gets Apex AI with memory. Builder mode — the engineering partner that
          reads and writes Apex platform code — only turns on for the accounts you list here. You
          always have it.{" "}
          <Link to="/apex-ai" className="text-primary underline-offset-4 hover:underline">
            Open Apex AI
          </Link>
          .
        </p>
        <div className="flex flex-wrap items-center gap-3 text-xs text-silver-dim">
          <span className="inline-flex items-center gap-2">
            <ShieldCheck className="h-3.5 w-3.5 text-primary" />
            {live} account{live === 1 ? "" : "s"} can build right now
          </span>
          {flagged > 0 && (
            <span className="inline-flex items-center gap-2 text-amber-200">
              <AlertTriangle className="h-3.5 w-3.5" /> {flagged} need{flagged === 1 ? "s" : ""} a look
            </span>
          )}
          <span>Last verified {fmt(checkedAt)}</span>
          <button type="button" onClick={() => void refresh()} disabled={verifying} className={btn}>
            {verifying ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            Verify accounts
          </button>
        </div>
      </header>

      <section className="lux-plate space-y-4 rounded-2xl p-5">
        <h2 className="inline-flex items-center gap-2 text-sm uppercase tracking-[0.14em] text-silver-dim">
          <ShieldCheck className="h-4 w-4 text-primary" /> Authorize an account
        </h2>
        <div className="grid gap-3 md:grid-cols-3">
          <label className="space-y-1 text-xs text-silver-dim">
            Account email
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="person@apexflowsolutions.org"
              className={field}
            />
          </label>
          <label className="space-y-1 text-xs text-silver-dim">
            Depth
            <select
              value={tier}
              onChange={(e) => setTier(e.target.value === "unrestricted" ? "unrestricted" : "standard")}
              className={field}
            >
              <option value="standard" className="bg-[#0d1016]">
                Standard — code help and reviews
              </option>
              <option value="unrestricted" className="bg-[#0d1016]">
                Unrestricted — full platform engineering
              </option>
            </select>
          </label>
          <label className="space-y-1 text-xs text-silver-dim">
            Why (for your records)
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Lead technician — building integrations"
              className={field}
            />
          </label>
        </div>
        <button type="button" onClick={add} disabled={busy || !email.trim()} className={btn}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
          Authorize builder mode
        </button>
        {msg && <p className="text-sm text-silver-dim">{msg}</p>}
        <p className="text-xs text-silver-dim">
          The person needs an Apex account first — send them a password setup email from{" "}
          <Link to="/admin/team" className="text-primary underline-offset-4 hover:underline">
            Team Roster
          </Link>
          .
        </p>
      </section>

      <section className="space-y-3">
        {rows.length === 0 && !verifying && (
          <p className="text-sm text-silver-dim">Nobody else is authorized yet.</p>
        )}
        {rows.map((r) => (
          <article key={r.user_id} className="lux-plate space-y-3 rounded-2xl p-4">
            <div className="flex flex-wrap items-center gap-3">
              <Code2 className="h-4 w-4 text-primary" />
              <span className="text-sm text-silver-bright">
                {r.accountEmail ?? r.email ?? r.user_id}
              </span>
              <span
                className={`${chip} ${
                  r.enabled
                    ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-200"
                    : "border-white/10 bg-white/[0.03] text-silver-dim"
                }`}
              >
                {r.enabled ? "active" : "paused"}
              </span>
              <span
                className={`${chip} ${
                  r.effectiveMode === "builder"
                    ? "border-primary/50 bg-primary/10 text-primary"
                    : "border-white/10 bg-white/[0.03] text-silver-dim"
                }`}
              >
                {r.effectiveMode === "builder" ? "builder mode live" : "standard assistant"}
              </span>
              <span className={`${chip} border-white/10 bg-white/[0.03] text-silver-dim`}>{r.tier}</span>
              {r.isOwner && (
                <span className={`${chip} border-white/10 bg-white/[0.03] text-silver-dim`}>owner</span>
              )}
              {r.isManager && (
                <span className={`${chip} border-white/10 bg-white/[0.03] text-silver-dim`}>manager</span>
              )}
              <div className="ml-auto flex flex-wrap items-center gap-2">
                <select
                  value={r.tier}
                  aria-label={`Builder depth for ${r.accountEmail ?? r.user_id}`}
                  onChange={async (e) => {
                    await setTierFn({
                      data: {
                        userId: r.user_id,
                        tier: e.target.value === "unrestricted" ? "unrestricted" : "standard",
                      },
                    });
                    await refresh();
                  }}
                  className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-silver-bright"
                >
                  <option value="standard" className="bg-[#0d1016]">
                    Standard
                  </option>
                  <option value="unrestricted" className="bg-[#0d1016]">
                    Unrestricted
                  </option>
                </select>
                <button
                  type="button"
                  onClick={async () => {
                    await toggle({ data: { userId: r.user_id, enabled: !r.enabled } });
                    await refresh();
                  }}
                  className={btn}
                >
                  {r.enabled ? "Pause" : "Resume"}
                </button>
                <button
                  type="button"
                  onClick={() => setExpanded(expanded === r.user_id ? null : r.user_id)}
                  className={btn}
                >
                  <KeyRound className="h-4 w-4" />
                  {expanded === r.user_id ? "Hide access" : "Review access"}
                </button>
                <button
                  type="button"
                  aria-label={`Revoke ${r.accountEmail ?? r.email ?? r.user_id}`}
                  onClick={async () => {
                    await revoke({ data: { userId: r.user_id } });
                    await refresh();
                  }}
                  className="rounded-full border border-white/10 p-2 text-silver-dim transition hover:border-rose-400/40 hover:text-rose-300"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>

            {r.note && <p className="text-xs text-silver-dim">{r.note}</p>}

            <div className="flex flex-wrap gap-4 text-xs text-silver-dim">
              <span className="inline-flex items-center gap-1.5">
                {r.accountExists ? (
                  <Check className="h-3.5 w-3.5 text-emerald-300" />
                ) : (
                  <AlertTriangle className="h-3.5 w-3.5 text-rose-300" />
                )}
                account {r.accountExists ? "verified" : "missing"}
              </span>
              <span className="inline-flex items-center gap-1.5">
                {r.emailConfirmed ? (
                  <Check className="h-3.5 w-3.5 text-emerald-300" />
                ) : (
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-300" />
                )}
                password {r.emailConfirmed ? "set" : "not set yet"}
              </span>
              <span>last signed in {fmt(r.lastSignInAt)}</span>
              <span>authorized {fmt(r.created_at)}</span>
            </div>

            {r.issues.length > 0 && (
              <ul className="space-y-1 rounded-xl border border-amber-400/30 bg-amber-400/5 p-3 text-xs text-amber-100">
                {r.issues.map((issue) => (
                  <li key={issue} className="flex items-start gap-2">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {issue}
                  </li>
                ))}
              </ul>
            )}

            {expanded === r.user_id && (
              <div className="space-y-3 rounded-xl border border-white/10 bg-white/[0.02] p-4">
                <div className="grid gap-2 text-xs text-silver-dim md:grid-cols-2">
                  <p>
                    <span className="text-silver-bright">Workspace roles:</span>{" "}
                    {r.roles.length > 0 ? r.roles.join(", ") : "none assigned"}
                  </p>
                  <p>
                    <span className="text-silver-bright">AI model in use:</span> {r.effectiveModel}
                  </p>
                </div>
                <div>
                  <p className="mb-2 text-xs uppercase tracking-[0.14em] text-silver-dim">
                    Effective permissions ({r.permissions.length})
                  </p>
                  {r.permissions.length === 0 ? (
                    <p className="text-xs text-silver-dim">
                      No workspace permissions yet — assign a role in{" "}
                      <Link to="/admin/users" className="text-primary underline-offset-4 hover:underline">
                        Users &amp; Access
                      </Link>
                      .
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {r.permissions.map((p) => (
                        <span
                          key={p.key}
                          title={`${p.category} · ${p.key}`}
                          className={`${chip} border-white/10 bg-white/[0.03] text-silver-dim`}
                        >
                          {p.label}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <Link
                  to="/admin/users"
                  className="inline-flex items-center gap-2 text-xs text-primary underline-offset-4 hover:underline"
                >
                  Manage roles and permissions for this person
                </Link>
              </div>
            )}
          </article>
        ))}
      </section>
    </div>
  );
}
