import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Plus, Search, FileSignature } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import {
  AGREEMENT_STATUSES, AGREEMENT_STATUS_LABEL, AGREEMENT_STATUS_TONE,
  AGREEMENT_TYPES, AGREEMENT_TYPE_LABEL,
  formatMoney, formatDate, type AgreementStatus, type AgreementType,
} from "@/lib/billing-constants";

export const Route = createFileRoute("/_authenticated/admin/agreements/")({
  component: AgreementsList,
});

type Row = Database["public"]["Tables"]["agreements"]["Row"] & { organization?: { name: string } | null };
type Org = { id: string; name: string };

function AgreementsList() {
  const [rows, setRows] = useState<Row[]>([]);
  const [orgs, setOrgs] = useState<Org[]>([]);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<AgreementStatus | "all">("all");
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ organization_id: "", title: "", agreement_type: "custom" as AgreementType });

  const load = async () => {
    const { data } = await supabase.from("agreements")
      .select("*, organization:organizations(name)")
      .order("created_at", { ascending: false }).limit(200);
    setRows((data ?? []) as Row[]);
    const { data: o } = await supabase.from("organizations").select("id, name").order("name");
    setOrgs((o ?? []) as Org[]);
  };
  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => rows.filter((r) => {
    if (status !== "all" && r.status !== status) return false;
    const ql = q.toLowerCase();
    if (ql && !(r.title.toLowerCase().includes(ql) || (r.organization?.name ?? "").toLowerCase().includes(ql))) return false;
    return true;
  }), [rows, q, status]);

  const create = async () => {
    if (!form.organization_id || !form.title.trim()) return;
    const { data: u } = await supabase.auth.getUser();
    const { data, error } = await supabase.from("agreements").insert({
      organization_id: form.organization_id, title: form.title.trim(),
      agreement_type: form.agreement_type, created_by: u.user?.id,
    }).select("id").single();
    if (error) { alert(error.message); return; }
    setCreating(false); setForm({ organization_id: "", title: "", agreement_type: "custom" });
    window.location.assign(`/admin/agreements/${data.id}`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold text-silver-bright">Agreements</h1>
          <p className="text-sm text-silver-dim">Drafts, sent agreements, signatures, and acceptance.</p>
        </div>
        <button onClick={() => setCreating((v) => !v)} className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-[#08111c]">
          <Plus className="h-4 w-4" /> New agreement
        </button>
      </div>

      {creating && (
        <div className="rounded-2xl surface-card p-5 grid gap-3 md:grid-cols-4">
          <select value={form.organization_id} onChange={(e) => setForm({ ...form, organization_id: e.target.value })} className={inputCls}>
            <option value="" className="bg-[#0b0f14]">— Organization —</option>
            {orgs.map((o) => <option key={o.id} value={o.id} className="bg-[#0b0f14]">{o.name}</option>)}
          </select>
          <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Agreement title" className={inputCls} />
          <select value={form.agreement_type} onChange={(e) => setForm({ ...form, agreement_type: e.target.value as AgreementType })} className={inputCls}>
            {AGREEMENT_TYPES.map((t) => <option key={t} value={t} className="bg-[#0b0f14]">{AGREEMENT_TYPE_LABEL[t]}</option>)}
          </select>
          <button onClick={create} className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-[#08111c]">Create draft</button>
        </div>
      )}

      <div className="rounded-2xl surface-card p-5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-silver-dim" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search title or organization"
              className="w-full rounded-lg border border-white/10 bg-white/[0.02] pl-8 pr-3 py-2 text-sm text-silver-bright" />
          </div>
          <select value={status} onChange={(e) => setStatus(e.target.value as AgreementStatus | "all")} className="rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright">
            <option value="all" className="bg-[#0b0f14]">All statuses</option>
            {AGREEMENT_STATUSES.map((s) => <option key={s} value={s} className="bg-[#0b0f14]">{AGREEMENT_STATUS_LABEL[s]}</option>)}
          </select>
        </div>

        <ul className="mt-4 divide-y divide-white/[0.06]">
          {filtered.map((r) => (
            <li key={r.id}>
              <Link to="/admin/agreements/$id" params={{ id: r.id }} className="flex items-center justify-between gap-3 py-3 hover:bg-white/[0.02] rounded-lg px-2 -mx-2 transition-colors">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <FileSignature className="h-4 w-4 text-silver-dim" />
                    <span className="text-silver-bright truncate">{r.title}</span>
                  </div>
                  <div className="mt-0.5 text-xs text-silver-dim truncate">{r.organization?.name ?? "—"} · {AGREEMENT_TYPE_LABEL[r.agreement_type]} · {formatDate(r.created_at)}</div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-sm text-silver-bright">{formatMoney(r.total_amount, r.currency)}</span>
                  <span className={`rounded-full px-2.5 py-1 text-xs ${AGREEMENT_STATUS_TONE[r.status]}`}>{AGREEMENT_STATUS_LABEL[r.status]}</span>
                </div>
              </Link>
            </li>
          ))}
          {filtered.length === 0 && <li className="py-8 text-center text-sm text-silver-dim">No agreements yet.</li>}
        </ul>
      </div>
    </div>
  );
}

const inputCls = "w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none focus:border-primary/50";
