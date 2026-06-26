import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Shield, AlertTriangle, Users, Database, Zap, Plug, FileCheck, Beaker, Trash2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/admin/security-checklist")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Security Checklist — Apex Admin" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: SecurityChecklist,
});

function SecurityChecklist() {
  const [data, setData] = useState<any>(null);
  const [admins, setAdmins] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    const sb = supabase as any;
    const [s, a] = await Promise.all([
      sb.rpc("security_summary"),
      sb.from("user_roles").select("user_id, role, created_at").eq("role", "admin"),
    ]);
    if (s.error) toast.error(s.error.message);
    setData(s.data);
    setAdmins((a.data ?? []) as any[]);
    setLoading(false);
  };
  useEffect(() => { void load(); }, []);

  const seed = async () => {
    setBusy("seed");
    const { error } = await (supabase as any).rpc("seed_demo_data");
    setBusy(null);
    if (error) toast.error(error.message); else { toast.success("Demo data seeded (unpublished)"); void load(); }
  };
  const purge = async () => {
    if (!confirm("Delete every record tagged is_demo? This cannot be undone.")) return;
    setBusy("purge");
    const { data, error } = await (supabase as any).rpc("purge_demo_data");
    setBusy(null);
    if (error) toast.error(error.message); else { toast.success(`Purged: ${JSON.stringify(data)}`); void load(); }
  };
  const grantAdmin = async () => {
    const email = prompt("Email of user to promote to admin:");
    if (!email) return;
    const { error } = await (supabase as any).rpc("grant_admin_role", { _email: email });
    if (error) toast.error(error.message); else { toast.success("Admin granted"); void load(); }
  };

  return (
    <div className="space-y-8">
      <header className="flex items-center justify-between">
        <div>
          <div className="text-xs uppercase tracking-[0.18em] text-silver-dim">Production Hardening</div>
          <h1 className="font-display text-3xl font-semibold text-silver-bright flex items-center gap-2"><Shield className="h-6 w-6 text-primary"/> Security checklist</h1>
        </div>
        <div className="flex gap-2">
          <button onClick={grantAdmin} className="rounded-full border border-white/10 px-4 py-2 text-sm text-silver-bright hover:bg-white/5">Grant admin…</button>
          <button onClick={seed} disabled={busy==="seed"} className="rounded-full border border-white/10 px-4 py-2 text-sm text-silver-bright hover:bg-white/5 inline-flex items-center gap-2"><Beaker className="h-4 w-4"/>Seed demo data</button>
          <button onClick={purge} disabled={busy==="purge"} className="rounded-full bg-red-500/20 border border-red-400/30 px-4 py-2 text-sm text-red-200 hover:bg-red-500/30 inline-flex items-center gap-2"><Trash2 className="h-4 w-4"/>Purge demo data</button>
        </div>
      </header>

      {loading ? <div className="rounded-2xl surface-card p-6 text-sm text-silver-dim">Loading…</div> : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Stat icon={Users} label="Admin users" value={data?.admin_count ?? 0} />
            <Stat icon={Database} label="Tables (public)" value={data?.tables_total ?? 0} sub={`${data?.tables_rls_enabled ?? 0} RLS on`} />
            <Stat icon={AlertTriangle} label="Tables w/o policies" value={data?.tables_without_policies ?? 0} tone={data?.tables_without_policies > 0 ? "warn" : undefined} />
            <Stat icon={Zap} label="Failed automations (7d)" value={data?.failed_automations_7d ?? 0} tone={data?.failed_automations_7d > 0 ? "warn" : undefined} />
            <Stat icon={Plug} label="Integration errors" value={data?.integration_errors ?? 0} tone={data?.integration_errors > 0 ? "warn" : undefined} />
            <Stat icon={FileCheck} label="Published testimonials" value={data?.published_content?.testimonials ?? 0} />
            <Stat icon={FileCheck} label="Published case studies" value={data?.published_content?.case_studies ?? 0} />
            <Stat icon={Beaker} label="Demo records" value={Object.values(data?.demo_records ?? {}).reduce((a:number,b:any)=>a+Number(b||0),0)} tone={Object.values(data?.demo_records ?? {}).some((v:any)=>Number(v)>0) ? "warn" : undefined} />
          </div>

          <section className="rounded-2xl surface-card p-6">
            <h2 className="font-display text-lg font-semibold text-silver-bright mb-3">Admin users</h2>
            {admins.length === 0 ? <div className="text-sm text-silver-dim">No admins.</div> : (
              <ul className="divide-y divide-white/[0.06]">
                {admins.map((a) => (
                  <li key={a.user_id} className="py-2 text-sm flex justify-between"><span className="text-silver-bright font-mono text-xs">{a.user_id}</span><span className="text-silver-dim">{new Date(a.created_at).toLocaleDateString()}</span></li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-2xl surface-card p-6 text-sm text-silver-dim space-y-2">
            <h2 className="font-display text-lg font-semibold text-silver-bright">Admin-only setup</h2>
            <p>To assign the first admin, a database admin must insert a row into <code className="text-silver-bright">user_roles</code> via a migration. After that, existing admins can promote others using the "Grant admin…" button above. Public self-admin is not possible.</p>
            <p>Demo data is always tagged <code className="text-silver-bright">is_demo = true</code> and inserted as unpublished. Purge before launch.</p>
          </section>
        </>
      )}
    </div>
  );
}

function Stat({ icon: Icon, label, value, sub, tone }: { icon: any; label: string; value: any; sub?: string; tone?: "warn" }) {
  return (
    <div className="rounded-2xl surface-card p-5">
      <div className="flex items-center justify-between">
        <div className="text-xs uppercase tracking-[0.14em] text-silver-dim">{label}</div>
        <Icon className="h-4 w-4 text-silver-dim" />
      </div>
      <div className={`mt-2 font-display text-3xl font-semibold tabular-nums ${tone === "warn" ? "text-amber-300" : "text-silver-bright"}`}>{value}</div>
      {sub && <div className="mt-1 text-xs text-silver-dim">{sub}</div>}
    </div>
  );
}
