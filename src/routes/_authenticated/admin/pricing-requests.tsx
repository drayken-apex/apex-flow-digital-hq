import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Inbox, ShieldCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { getInternalNotes, setInternalNotes } from "@/lib/internal-notes";
import {
  PRICING_REQUEST_STATUSES,
  REQUEST_STATUS_LABEL,
  REQUEST_STATUS_TONE,
  type PricingRequestStatus,
} from "@/lib/capability-constants";

export const Route = createFileRoute("/_authenticated/admin/pricing-requests")({
  component: PricingRequestsAdmin,
});

type Row = {
  id: string;
  organization_id: string;
  capability_id: string;
  status: PricingRequestStatus;
  message: string | null;
  converted_project_id: string | null;
  created_at: string;
  capabilities?: { name: string } | null;
  organizations?: { name: string } | null;
};

function PricingRequestsAdmin() {
  const [rows, setRows] = useState<Row[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [orgs, setOrgs] = useState<Array<{ id: string; name: string; relationship_status: string; access_enabled: boolean }>>([]);

  const load = async () => {
    const { data } = await supabase
      .from("pricing_requests")
      .select("id, organization_id, capability_id, status, message, converted_project_id, created_at, capabilities(name), organizations(name)")
      .order("created_at", { ascending: false });
    const loaded = (data ?? []) as unknown as Row[];
    setRows(loaded);
    const entries = await Promise.all(
      loaded.map(async (r) => [r.id, await getInternalNotes("pricing_requests", r.id)] as const),
    );
    setNotes(Object.fromEntries(entries));

    const { data: oData } = await supabase
      .from("organizations")
      .select("id, name, relationship_status, organization_pricing_access(enabled)")
      .order("name");
    setOrgs(((oData ?? []) as any[]).map((o) => ({
      id: o.id, name: o.name, relationship_status: o.relationship_status,
      access_enabled: !!o.organization_pricing_access?.[0]?.enabled || !!o.organization_pricing_access?.enabled,
    })));
    setLoading(false);
  };
  useEffect(() => { void load(); }, []);

  const setStatus = async (id: string, status: PricingRequestStatus) => {
    await supabase.from("pricing_requests").update({ status }).eq("id", id);
    void load();
  };

  const convert = async (id: string) => {
    const { error } = await supabase.rpc("convert_pricing_request_to_project", { _request_id: id });
    if (error) alert(error.message); else void load();
  };

  const saveNotes = async (id: string, internal_notes: string) => {
    await setInternalNotes("pricing_requests", id, internal_notes);
  };

  const toggleAccess = async (orgId: string, enabled: boolean) => {
    await supabase.from("organization_pricing_access").upsert(
      { organization_id: orgId, enabled },
      { onConflict: "organization_id" },
    );
    void load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-silver-bright">Pricing Requests</h1>
        <p className="text-sm text-silver-dim">Capability requests from approved organizations.</p>
      </div>

      <div className="rounded-2xl surface-card p-5">
        <div className="mb-3 flex items-center gap-2 text-silver-bright">
          <ShieldCheck className="h-4 w-4 text-primary" />
          <h2 className="font-display text-lg">Private pricing access</h2>
        </div>
        <p className="mb-3 text-xs text-silver-dim">
          Toggle to grant or revoke private pricing for an organization. Access only takes effect when the relationship is Discovery, Planning, Active, Growing, or Optimizing.
        </p>
        <div className="divide-y divide-white/[0.06]">
          {orgs.map((o) => (
            <label key={o.id} className="flex items-center justify-between gap-3 py-2 text-sm">
              <div>
                <div className="text-silver-bright">{o.name}</div>
                <div className="text-xs text-silver-dim capitalize">{o.relationship_status}</div>
              </div>
              <input
                type="checkbox"
                checked={o.access_enabled}
                onChange={(e) => toggleAccess(o.id, e.target.checked)}
              />
            </label>
          ))}
          {orgs.length === 0 && <div className="py-3 text-sm text-silver-dim">No organizations yet.</div>}
        </div>
      </div>
      <div className="rounded-2xl surface-card overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-silver-dim">Loading…</div>
        ) : rows.length === 0 ? (
          <div className="p-12 text-center text-silver-dim">
            <Inbox className="mx-auto mb-2 h-6 w-6 opacity-50" />
            No pricing requests yet.
          </div>
        ) : (
          <div className="divide-y divide-white/[0.06]">
            {rows.map((r) => (
              <div key={r.id} className="p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="font-display text-lg text-silver-bright">{r.capabilities?.name ?? "Capability"}</div>
                    <div className="text-xs text-silver-dim">
                      <Link to="/admin/organizations/$id" params={{ id: r.organization_id }} className="hover:text-silver-bright">
                        {r.organizations?.name ?? r.organization_id}
                      </Link>
                      {" · "}{new Date(r.created_at).toLocaleString()}
                    </div>
                  </div>
                  <span className={`inline-flex rounded-full px-2.5 py-1 text-xs ${REQUEST_STATUS_TONE[r.status]}`}>
                    {REQUEST_STATUS_LABEL[r.status]}
                  </span>
                </div>
                {r.message && <p className="text-sm text-silver-bright/90 whitespace-pre-wrap">{r.message}</p>}
                <textarea
                  defaultValue={notes[r.id] ?? ""}
                  onBlur={(e) => saveNotes(r.id, e.target.value)}
                  placeholder="Internal notes (saved on blur)…"
                  rows={2}
                  className="w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none focus:border-primary/50"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.02] px-3 py-1.5 text-xs text-silver-dim">
                    <span className="uppercase tracking-wider">Status</span>
                    <select
                      value={r.status}
                      onChange={(e) => setStatus(r.id, e.target.value as PricingRequestStatus)}
                      className="bg-transparent text-sm text-silver-bright outline-none"
                    >
                      {PRICING_REQUEST_STATUSES.map((s) => (
                        <option key={s} value={s} className="bg-[#0b0f14]">{REQUEST_STATUS_LABEL[s]}</option>
                      ))}
                    </select>
                  </label>
                  {r.status === "approved" && !r.converted_project_id && (
                    <button
                      onClick={() => convert(r.id)}
                      className="rounded-full bg-primary px-4 py-1.5 text-xs font-medium text-[#08111c] hover:bg-primary/90"
                    >
                      Convert to project
                    </button>
                  )}
                  {r.converted_project_id && (
                    <Link to="/admin/projects/$id" params={{ id: r.converted_project_id }} className="text-xs text-primary hover:underline">
                      View project →
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
