import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Plug, Plus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  PROVIDER_LABEL, CATEGORY_LABEL, STATUS_LABEL, STATUS_TONE, PROVIDERS,
  type IntegrationProvider, type IntegrationCategory, type IntegrationConnectionStatus,
  formatWhen,
} from "@/lib/integration-constants";

export const Route = createFileRoute("/_authenticated/admin/integrations/")({
  component: AdminIntegrations,
});

type Row = {
  id: string;
  provider: IntegrationProvider;
  category: IntegrationCategory;
  status: IntegrationConnectionStatus;
  display_name: string | null;
  organization_id: string | null;
  is_active: boolean;
  last_synced_at: string | null;
  organizations?: { name: string } | null;
};
type Integration = { id: string; provider: IntegrationProvider; name: string };

function AdminIntegrations() {
  const [rows, setRows] = useState<Row[]>([]);
  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [newProvider, setNewProvider] = useState<IntegrationProvider>("custom_webhook");

  const load = async () => {
    const [{ data: c }, { data: i }] = await Promise.all([
      supabase.from("integration_connections")
        .select("id, provider, category, status, display_name, organization_id, is_active, last_synced_at, organizations(name)")
        .order("created_at", { ascending: false }),
      supabase.from("integrations").select("id, provider, name").order("name"),
    ]);
    setRows((c ?? []) as unknown as Row[]);
    setIntegrations((i ?? []) as Integration[]);
    setLoading(false);
  };
  useEffect(() => { void load(); }, []);

  const createConnection = async () => {
    const integ = integrations.find((x) => x.provider === newProvider);
    if (!integ) return alert("Integration catalog row missing for that provider.");
    setCreating(true);
    const { error } = await supabase.from("integration_connections").insert({
      integration_id: integ.id,
      provider: newProvider,
      category: "other" as IntegrationCategory,
      status: "not_connected" as IntegrationConnectionStatus,
      display_name: PROVIDER_LABEL[newProvider],
      is_active: false,
    });
    setCreating(false);
    if (error) alert(error.message); else void load();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-3 flex-wrap">
        <div>
          <h1 className="font-display text-2xl font-semibold text-silver-bright">Integrations</h1>
          <p className="text-sm text-silver-dim">External system connections used by Apex.</p>
        </div>
        <div className="flex items-center gap-2">
          <select value={newProvider} onChange={(e) => setNewProvider(e.target.value as IntegrationProvider)}
            className="rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none">
            {PROVIDERS.map((p) => <option key={p} value={p} className="bg-[#0b0f14]">{PROVIDER_LABEL[p]}</option>)}
          </select>
          <button onClick={createConnection} disabled={creating}
            className="inline-flex items-center gap-2 rounded-full bg-primary/90 px-4 py-2 text-sm text-black hover:bg-primary disabled:opacity-50">
            <Plus className="h-4 w-4" /> New connection
          </button>
        </div>
      </div>

      <div className="rounded-2xl surface-card overflow-hidden">
        {loading ? <div className="p-8 text-center text-silver-dim">Loading…</div>
          : rows.length === 0 ? (
            <div className="p-12 text-center text-silver-dim">
              <Plug className="mx-auto mb-2 h-6 w-6 opacity-50" />No connections yet.
            </div>
          ) : (
          <div className="divide-y divide-white/[0.06]">
            {rows.map((r) => (
              <Link key={r.id} to="/admin/integrations/$id" params={{ id: r.id }}
                className="block p-4 hover:bg-white/[0.03]">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="font-display text-silver-bright">
                      {r.display_name ?? PROVIDER_LABEL[r.provider]}
                      <span className="ml-2 text-xs text-silver-dim">· {CATEGORY_LABEL[r.category]}</span>
                    </div>
                    <div className="text-xs text-silver-dim mt-0.5">
                      {r.organizations?.name ?? "Global / Apex"} · last sync {formatWhen(r.last_synced_at)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {!r.is_active && <span className="rounded-full bg-white/[0.05] px-2 py-0.5 text-[11px] text-silver-dim">inactive</span>}
                    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs ${STATUS_TONE[r.status]}`}>{STATUS_LABEL[r.status]}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
