import { createFileRoute, redirect, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { Code2, Crown, Loader2, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import {
  grantBuilderAccess,
  revokeBuilderAccess,
  setBuilderAccessEnabled,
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
        content: "Authorize which accounts can use Apex AI builder mode with coding capabilities.",
      },
      { property: "og:title", content: "Apex AI Access — Apex Owner Console" },
      { property: "og:description", content: "Owner control over Apex AI builder authorization." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: AiAccessPage,
});

type AccessRow = {
  user_id: string;
  email: string | null;
  enabled: boolean;
  tier: string;
  note: string | null;
  created_at: string;
};

const field =
  "w-full rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-silver-bright placeholder:text-silver-dim/60 focus:border-primary/40 focus:outline-none";
const btn =
  "inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-sm text-silver-bright transition hover:border-primary/40 hover:text-primary disabled:opacity-50";
const chip =
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] uppercase tracking-[0.12em]";

function AiAccessPage() {
  const grant = useServerFn(grantBuilderAccess);
  const toggle = useServerFn(setBuilderAccessEnabled);
  const revoke = useServerFn(revokeBuilderAccess);

  const [rows, setRows] = useState<AccessRow[]>([]);
  const [email, setEmail] = useState("");
  const [tier, setTier] = useState<"standard" | "unrestricted">("standard");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const { data, error } = await (supabase.from("ai_builder_access") as any)
      .select("user_id, email, enabled, tier, note, created_at")
      .order("created_at", { ascending: false });
    if (error) setMsg(error.message);
    setRows((data ?? []) as AccessRow[]);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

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
        {rows.length === 0 && (
          <p className="text-sm text-silver-dim">Nobody else is authorized yet.</p>
        )}
        {rows.map((r) => (
          <article key={r.user_id} className="lux-plate flex flex-wrap items-center gap-3 rounded-2xl p-4">
            <Code2 className="h-4 w-4 text-primary" />
            <span className="text-sm text-silver-bright">{r.email ?? r.user_id}</span>
            <span
              className={`${chip} ${
                r.enabled
                  ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-200"
                  : "border-white/10 bg-white/[0.03] text-silver-dim"
              }`}
            >
              {r.enabled ? "active" : "paused"}
            </span>
            <span className={`${chip} border-white/10 bg-white/[0.03] text-silver-dim`}>{r.tier}</span>
            {r.note && <span className="text-xs text-silver-dim">{r.note}</span>}
            <div className="ml-auto flex items-center gap-2">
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
                aria-label={`Revoke ${r.email ?? r.user_id}`}
                onClick={async () => {
                  await revoke({ data: { userId: r.user_id } });
                  await refresh();
                }}
                className="rounded-full border border-white/10 p-2 text-silver-dim transition hover:border-rose-400/40 hover:text-rose-300"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
