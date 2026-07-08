import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CheckCircle2, XCircle, FileSignature } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { PageHero, Section } from "@/components/site/Section";
import {
  AGREEMENT_STATUS_LABEL, AGREEMENT_STATUS_TONE, AGREEMENT_TYPE_LABEL, RELATIONSHIP_MODEL_LABEL,
  formatMoney, formatDate,
} from "@/lib/billing-constants";

export const Route = createFileRoute("/_authenticated/portal/agreements")({
  component: PortalAgreements,
});

type Agreement = Database["public"]["Tables"]["agreements"]["Row"];
type Item = Database["public"]["Tables"]["agreement_items"]["Row"];

function PortalAgreements() {
  const [rows, setRows] = useState<Agreement[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const { data } = await supabase
      .from("agreements")
      .select("id, organization_id, title, summary, body, status, agreement_type, relationship_model, currency, total_amount, created_at, sent_at, viewed_at, accepted_at, declined_at, expires_at")
      .order("created_at", { ascending: false });
    setRows((data ?? []) as Agreement[]);
  };
  useEffect(() => { load(); }, []);

  const open = async (id: string) => {
    setOpenId(id); setTyped("");
    // mark viewed
    const row = rows.find((r) => r.id === id);
    if (row?.status === "sent") await supabase.from("agreements").update({ status: "viewed" }).eq("id", id);
    const { data } = await supabase.from("agreement_items").select("*").eq("agreement_id", id).order("position");
    setItems((data ?? []) as Item[]);
  };

  const sign = async () => {
    if (!openId || typed.trim().length < 2) return;
    setBusy(true);
    const { error } = await supabase.rpc("sign_agreement", { _agreement_id: openId, _typed_name: typed.trim() });
    setBusy(false);
    if (error) { alert(error.message); return; }
    setTyped(""); setOpenId(null); load();
  };

  const decline = async () => {
    if (!openId) return;
    if (!confirm("Decline this agreement?")) return;
    const { error } = await supabase.from("agreements").update({ status: "declined" }).eq("id", openId);
    if (error) { alert(error.message); return; }
    setOpenId(null); load();
  };

  const active = rows.find((r) => r.id === openId) ?? null;
  const total = items.reduce((s, i) => s + Number(i.total_amount ?? 0), 0);

  return (
    <>
      <PageHero eyebrow="Portal" title="Agreements" description="Review and sign agreements from your Apex team." />
      <Section>
        {!active ? (
          <ul className="grid gap-3">
            {rows.map((r) => (
              <li key={r.id}>
                <button onClick={() => open(r.id)} className="w-full text-left rounded-2xl surface-card p-5 hover:bg-white/[0.04] transition-colors">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <FileSignature className="h-5 w-5 text-primary" />
                      <div className="min-w-0">
                        <div className="font-display text-base text-silver-bright truncate">{r.title}</div>
                        <div className="text-xs text-silver-dim">{AGREEMENT_TYPE_LABEL[r.agreement_type]} · {formatDate(r.created_at)}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-sm text-silver-bright">{formatMoney(r.total_amount, r.currency)}</span>
                      <span className={`rounded-full px-2.5 py-1 text-xs ${AGREEMENT_STATUS_TONE[r.status]}`}>{AGREEMENT_STATUS_LABEL[r.status]}</span>
                    </div>
                  </div>
                </button>
              </li>
            ))}
            {rows.length === 0 && <li className="text-sm text-silver-dim">No agreements yet. Contracts and statements of work from Apex will appear here, ready to review and sign.</li>}
          </ul>
        ) : (
          <div className="space-y-6">
            <button onClick={() => setOpenId(null)} className="text-xs text-silver-dim hover:text-silver-bright">← Back to agreements</button>
            <div className="rounded-2xl surface-card p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs uppercase tracking-[0.14em] text-silver-dim">{AGREEMENT_TYPE_LABEL[active.agreement_type]} · {RELATIONSHIP_MODEL_LABEL[active.relationship_model]}</div>
                  <h2 className="mt-1 font-display text-xl text-silver-bright">{active.title}</h2>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs ${AGREEMENT_STATUS_TONE[active.status]}`}>{AGREEMENT_STATUS_LABEL[active.status]}</span>
              </div>
              {active.summary && <p className="mt-3 text-sm text-silver-dim">{active.summary}</p>}
              {active.body && <pre className="mt-4 whitespace-pre-wrap rounded-lg border border-white/[0.06] bg-white/[0.02] p-4 text-sm text-silver-bright font-sans">{active.body}</pre>}

              <div className="mt-6">
                <h3 className="text-xs uppercase tracking-[0.14em] text-silver-dim">Scope</h3>
                <ul className="mt-2 divide-y divide-white/[0.06]">
                  {items.map((i) => (
                    <li key={i.id} className="flex items-center justify-between py-2 text-sm">
                      <div>
                        <div className="text-silver-bright">{i.name}</div>
                        {i.description && <div className="text-xs text-silver-dim">{i.description}</div>}
                      </div>
                      <div className="text-silver-bright">{formatMoney(i.total_amount, active.currency)}</div>
                    </li>
                  ))}
                  {items.length === 0 && <li className="py-2 text-sm text-silver-dim">No line items.</li>}
                </ul>
                <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-3 text-sm">
                  <span className="text-silver-dim">Total</span>
                  <span className="font-display text-lg text-silver-bright">{formatMoney(active.total_amount ?? total, active.currency)}</span>
                </div>
              </div>

              {(active.status === "sent" || active.status === "viewed") && (
                <div className="mt-6 rounded-xl border border-primary/30 bg-primary/[0.06] p-4">
                  <div className="text-sm text-silver-bright mb-2">Type your full legal name below and select Accept & sign to complete this agreement electronically.</div>
                  <div className="flex flex-wrap gap-2">
                    <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Type your full legal name"
                      className="flex-1 min-w-[220px] rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright" />
                    <button onClick={sign} disabled={busy || typed.trim().length < 2} className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-[#08111c] disabled:opacity-50">
                      <CheckCircle2 className="h-4 w-4" /> Accept & sign
                    </button>
                    <button onClick={decline} className="inline-flex items-center gap-2 rounded-full border border-white/10 px-4 py-2 text-sm text-rose-300">
                      <XCircle className="h-4 w-4" /> Decline
                    </button>
                  </div>
                </div>
              )}
              {active.status === "accepted" && active.accepted_at && (
                <div className="mt-6 rounded-xl border border-emerald-500/30 bg-emerald-500/[0.06] p-4 text-sm text-emerald-300">
                  Accepted on {formatDate(active.accepted_at)}.
                </div>
              )}
            </div>
          </div>
        )}
      </Section>
    </>
  );
}
