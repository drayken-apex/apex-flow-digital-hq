import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  PROVIDER_LABEL, CATEGORY_LABEL, CONNECTION_STATUSES, STATUS_LABEL, STATUS_TONE,
  EVENT_LABEL, SYNC_STATUS_TONE, CATEGORIES,
  type IntegrationProvider, type IntegrationCategory, type IntegrationConnectionStatus,
  type IntegrationEventType, type IntegrationSyncStatus, type IntegrationWebhookStatus,
  formatWhen,
} from "@/lib/integration-constants";

export const Route = createFileRoute("/_authenticated/admin/integrations/$id")({
  component: AdminIntegrationDetail,
});

type Conn = {
  id: string; provider: IntegrationProvider; category: IntegrationCategory;
  status: IntegrationConnectionStatus; display_name: string | null;
  organization_id: string | null; external_account_id: string | null;
  is_active: boolean; admin_notes: string | null; error_message: string | null;
  scopes: string[]; last_synced_at: string | null;
};
type Org = { id: string; name: string };
type Event = { id: string; event_type: IntegrationEventType; created_at: string; details: unknown };
type Sync = { id: string; status: IntegrationSyncStatus; direction: string; started_at: string; completed_at: string | null; records_processed: number; error_message: string | null };
type Webhook = { id: string; event_type: string; status: IntegrationWebhookStatus; received_at: string; processed_at: string | null; error_message: string | null };

function AdminIntegrationDetail() {
  const { id } = Route.useParams();
  const [conn, setConn] = useState<Conn | null>(null);
  const [orgs, setOrgs] = useState<Org[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [syncs, setSyncs] = useState<Sync[]>([]);
  const [hooks, setHooks] = useState<Webhook[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const [{ data: c }, { data: o }, { data: e }, { data: s }, { data: w }] = await Promise.all([
      supabase.from("integration_connections")
        .select("id, provider, category, status, display_name, organization_id, external_account_id, is_active, admin_notes, error_message, scopes, last_synced_at")
        .eq("id", id).maybeSingle(),
      supabase.from("organizations").select("id, name").order("name"),
      supabase.from("integration_events").select("id, event_type, created_at, details").eq("connection_id", id).order("created_at", { ascending: false }).limit(50),
      supabase.from("integration_sync_logs").select("id, status, direction, started_at, completed_at, records_processed, error_message").eq("connection_id", id).order("started_at", { ascending: false }).limit(50),
      supabase.from("integration_webhooks").select("id, event_type, status, received_at, processed_at, error_message").eq("connection_id", id).order("received_at", { ascending: false }).limit(50),
    ]);
    setConn(c as Conn | null);
    setOrgs((o ?? []) as Org[]);
    setEvents((e ?? []) as Event[]);
    setSyncs((s ?? []) as Sync[]);
    setHooks((w ?? []) as Webhook[]);
    setLoading(false);
  };
  useEffect(() => { void load(); }, [id]);

  const save = async (patch: Partial<Conn>) => {
    if (!conn) return;
    setConn({ ...conn, ...patch });
    await supabase.from("integration_connections").update(patch).eq("id", id);
  };

  const remove = async () => {
    if (!confirm("Delete this connection? Logs will cascade.")) return;
    await supabase.from("integration_connections").delete().eq("id", id);
    window.location.href = "/admin/integrations";
  };

  if (loading) return <div className="p-8 text-center text-silver-dim">Loading…</div>;
  if (!conn) return <div className="p-8 text-center text-silver-dim">Connection not found.</div>;

  return (
    <div className="space-y-6">
      <Link to="/admin/integrations" className="inline-flex items-center gap-2 text-sm text-silver-dim hover:text-silver-bright">
        <ArrowLeft className="h-4 w-4" /> All integrations
      </Link>

      <div className="rounded-2xl surface-card p-5 space-y-4">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <div className="text-xs uppercase tracking-[0.18em] text-silver-dim">{PROVIDER_LABEL[conn.provider]}</div>
            <h1 className="font-display text-2xl font-semibold text-silver-bright">{conn.display_name ?? PROVIDER_LABEL[conn.provider]}</h1>
          </div>
          <div className="flex items-center gap-2">
            <span className={`inline-flex rounded-full px-2.5 py-1 text-xs ${STATUS_TONE[conn.status]}`}>{STATUS_LABEL[conn.status]}</span>
            <button onClick={remove} className="rounded-full p-2 text-silver-dim hover:text-rose-300"><Trash2 className="h-4 w-4" /></button>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <label className="text-xs text-silver-dim">Display name
            <input value={conn.display_name ?? ""} onChange={(e) => save({ display_name: e.target.value })}
              className="mt-1 w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none" />
          </label>
          <label className="text-xs text-silver-dim">Status
            <select value={conn.status} onChange={(e) => save({ status: e.target.value as IntegrationConnectionStatus })}
              className="mt-1 w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none">
              {CONNECTION_STATUSES.map((s) => <option key={s} value={s} className="bg-[#0b0f14]">{STATUS_LABEL[s]}</option>)}
            </select>
          </label>
          <label className="text-xs text-silver-dim">Category
            <select value={conn.category} onChange={(e) => save({ category: e.target.value as IntegrationCategory })}
              className="mt-1 w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none">
              {CATEGORIES.map((c) => <option key={c} value={c} className="bg-[#0b0f14]">{CATEGORY_LABEL[c]}</option>)}
            </select>
          </label>
          <label className="text-xs text-silver-dim">Organization
            <select value={conn.organization_id ?? ""} onChange={(e) => save({ organization_id: e.target.value || null })}
              className="mt-1 w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none">
              <option value="" className="bg-[#0b0f14]">— Global / Apex —</option>
              {orgs.map((o) => <option key={o.id} value={o.id} className="bg-[#0b0f14]">{o.name}</option>)}
            </select>
          </label>
          <label className="text-xs text-silver-dim">External account ID
            <input value={conn.external_account_id ?? ""} onChange={(e) => save({ external_account_id: e.target.value })}
              className="mt-1 w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none" />
          </label>
          <label className="inline-flex items-center gap-2 self-end text-xs text-silver-dim">
            <input type="checkbox" checked={conn.is_active} onChange={(e) => save({ is_active: e.target.checked })} /> Active
          </label>
        </div>

        <label className="block text-xs text-silver-dim">Error message
          <textarea rows={2} value={conn.error_message ?? ""} onChange={(e) => save({ error_message: e.target.value })}
            className="mt-1 w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none" />
        </label>
        <label className="block text-xs text-silver-dim">Admin notes (internal only)
          <textarea rows={3} value={conn.admin_notes ?? ""} onChange={(e) => save({ admin_notes: e.target.value })}
            className="mt-1 w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none" />
        </label>
        <p className="text-[11px] text-silver-dim">Last synced {formatWhen(conn.last_synced_at)}. Raw secrets are never stored on this record.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Panel title="Recent events">
          {events.length === 0 ? <Empty>No events.</Empty> : events.map((e) => (
            <Row key={e.id} left={EVENT_LABEL[e.event_type]} right={formatWhen(e.created_at)} />
          ))}
        </Panel>
        <Panel title="Sync logs">
          {syncs.length === 0 ? <Empty>No syncs yet.</Empty> : syncs.map((s) => (
            <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 text-sm border-b border-white/[0.04] py-2 last:border-0">
              <div>
                <div className="text-silver-bright">{s.direction} · {s.records_processed} records</div>
                <div className="text-[11px] text-silver-dim">{formatWhen(s.started_at)}{s.completed_at && ` → ${formatWhen(s.completed_at)}`}</div>
                {s.error_message && <div className="text-[11px] text-rose-300">{s.error_message}</div>}
              </div>
              <span className={`inline-flex rounded-full px-2 py-0.5 text-xs ${SYNC_STATUS_TONE[s.status]}`}>{s.status}</span>
            </div>
          ))}
        </Panel>
      </div>

      <Panel title="Webhook events">
        {hooks.length === 0 ? <Empty>No webhooks received.</Empty> : hooks.map((h) => (
          <div key={h.id} className="flex flex-wrap items-center justify-between gap-2 text-sm border-b border-white/[0.04] py-2 last:border-0">
            <div>
              <div className="text-silver-bright">{h.event_type}</div>
              <div className="text-[11px] text-silver-dim">{formatWhen(h.received_at)}{h.processed_at && ` · processed ${formatWhen(h.processed_at)}`}</div>
              {h.error_message && <div className="text-[11px] text-rose-300">{h.error_message}</div>}
            </div>
            <span className="inline-flex rounded-full bg-white/[0.06] px-2 py-0.5 text-xs text-silver-bright">{h.status}</span>
          </div>
        ))}
      </Panel>
    </div>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl surface-card p-5 space-y-2">
      <h2 className="font-display text-lg text-silver-bright">{title}</h2>
      {children}
    </div>
  );
}
function Row({ left, right }: { left: string; right: string }) {
  return (
    <div className="flex items-center justify-between gap-2 border-b border-white/[0.04] py-2 last:border-0 text-sm">
      <span className="text-silver-bright">{left}</span>
      <span className="text-[11px] text-silver-dim">{right}</span>
    </div>
  );
}
function Empty({ children }: { children: React.ReactNode }) {
  return <div className="text-sm text-silver-dim">{children}</div>;
}
