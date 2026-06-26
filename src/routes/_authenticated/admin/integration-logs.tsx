import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ScrollText } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  EVENT_LABEL, SYNC_STATUS_TONE, PROVIDER_LABEL,
  type IntegrationEventType, type IntegrationSyncStatus, type IntegrationProvider,
  formatWhen,
} from "@/lib/integration-constants";

export const Route = createFileRoute("/_authenticated/admin/integration-logs")({
  component: IntegrationLogs,
});

type Event = { id: string; connection_id: string | null; provider: IntegrationProvider; event_type: IntegrationEventType; created_at: string };
type Sync = { id: string; connection_id: string | null; provider: IntegrationProvider; status: IntegrationSyncStatus; direction: string; started_at: string; records_processed: number; error_message: string | null };
type Webhook = { id: string; connection_id: string | null; provider: IntegrationProvider; event_type: string; status: string; received_at: string; error_message: string | null };

function IntegrationLogs() {
  const [tab, setTab] = useState<"events" | "syncs" | "webhooks">("events");
  const [events, setEvents] = useState<Event[]>([]);
  const [syncs, setSyncs] = useState<Sync[]>([]);
  const [hooks, setHooks] = useState<Webhook[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [{ data: e }, { data: s }, { data: w }] = await Promise.all([
        supabase.from("integration_events").select("id, connection_id, provider, event_type, created_at").order("created_at", { ascending: false }).limit(200),
        supabase.from("integration_sync_logs").select("id, connection_id, provider, status, direction, started_at, records_processed, error_message").order("started_at", { ascending: false }).limit(200),
        supabase.from("integration_webhooks").select("id, connection_id, provider, event_type, status, received_at, error_message").order("received_at", { ascending: false }).limit(200),
      ]);
      setEvents((e ?? []) as Event[]);
      setSyncs((s ?? []) as Sync[]);
      setHooks((w ?? []) as Webhook[]);
      setLoading(false);
    })();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-silver-bright">Integration logs</h1>
        <p className="text-sm text-silver-dim">Events, sync history, and inbound webhook traffic.</p>
      </div>

      <div className="flex gap-1 rounded-full border border-white/10 bg-white/[0.02] p-1 w-fit">
        {(["events","syncs","webhooks"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`rounded-full px-3 py-1.5 text-xs ${tab === t ? "bg-primary/20 text-primary" : "text-silver-dim hover:text-silver-bright"}`}>
            {t}
          </button>
        ))}
      </div>

      <div className="rounded-2xl surface-card p-4">
        {loading ? <div className="text-silver-dim text-sm">Loading…</div> : (
          <>
            {tab === "events" && (events.length === 0 ? <Empty/> : (
              <div className="divide-y divide-white/[0.06]">
                {events.map((e) => (
                  <Link key={e.id} to={e.connection_id ? "/admin/integrations/$id" : "/admin/integrations"} params={e.connection_id ? { id: e.connection_id } : undefined as never}
                    className="flex items-center justify-between gap-2 py-2 text-sm hover:bg-white/[0.03]">
                    <div>
                      <div className="text-silver-bright">{EVENT_LABEL[e.event_type]} <span className="text-silver-dim">· {PROVIDER_LABEL[e.provider]}</span></div>
                      <div className="text-[11px] text-silver-dim">{formatWhen(e.created_at)}</div>
                    </div>
                  </Link>
                ))}
              </div>
            ))}
            {tab === "syncs" && (syncs.length === 0 ? <Empty/> : (
              <div className="divide-y divide-white/[0.06]">
                {syncs.map((s) => (
                  <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                    <div>
                      <div className="text-silver-bright">{PROVIDER_LABEL[s.provider]} · {s.direction} · {s.records_processed} records</div>
                      <div className="text-[11px] text-silver-dim">{formatWhen(s.started_at)}</div>
                      {s.error_message && <div className="text-[11px] text-rose-300">{s.error_message}</div>}
                    </div>
                    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs ${SYNC_STATUS_TONE[s.status]}`}>{s.status}</span>
                  </div>
                ))}
              </div>
            ))}
            {tab === "webhooks" && (hooks.length === 0 ? <Empty/> : (
              <div className="divide-y divide-white/[0.06]">
                {hooks.map((h) => (
                  <div key={h.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                    <div>
                      <div className="text-silver-bright">{PROVIDER_LABEL[h.provider]} · {h.event_type}</div>
                      <div className="text-[11px] text-silver-dim">{formatWhen(h.received_at)}</div>
                      {h.error_message && <div className="text-[11px] text-rose-300">{h.error_message}</div>}
                    </div>
                    <span className="inline-flex rounded-full bg-white/[0.06] px-2 py-0.5 text-xs text-silver-bright">{h.status}</span>
                  </div>
                ))}
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
}

function Empty() {
  return <div className="p-8 text-center text-silver-dim"><ScrollText className="mx-auto mb-2 h-6 w-6 opacity-50" />Nothing yet.</div>;
}
