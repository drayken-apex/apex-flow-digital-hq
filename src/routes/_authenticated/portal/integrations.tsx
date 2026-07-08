import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Plug, Send } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  PROVIDER_LABEL, CATEGORY_LABEL, STATUS_LABEL, STATUS_TONE, PROVIDERS,
  type IntegrationProvider, type IntegrationCategory, type IntegrationConnectionStatus,
  formatWhen,
} from "@/lib/integration-constants";

export const Route = createFileRoute("/_authenticated/portal/integrations")({
  component: PortalIntegrations,
});

type Row = {
  id: string; provider: IntegrationProvider; category: IntegrationCategory;
  status: IntegrationConnectionStatus; display_name: string | null;
  last_synced_at: string | null;
};

function PortalIntegrations() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [requestProvider, setRequestProvider] = useState<IntegrationProvider>("custom_webhook");
  const [notes, setNotes] = useState("");
  const [sent, setSent] = useState(false);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("integration_connections")
        .select("id, provider, category, status, display_name, last_synced_at")
        .eq("is_active", true)
        .order("category");
      setRows((data ?? []) as Row[]);
      setLoading(false);
    })();
  }, []);

  const requestIntegration = async () => {
    const { data: u } = await supabase.auth.getUser();
    await supabase.from("leads").insert({
      full_name: u.user?.email ?? "Portal user",
      email: u.user?.email ?? "unknown@apex",
      message: `Integration request: ${PROVIDER_LABEL[requestProvider]}\n\n${notes}`,
      source: "other",
    });
    setSent(true);
    setNotes("");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-silver-bright">Integrations</h1>
        <p className="text-sm text-silver-dim">What Apex is connected to on your behalf.</p>
      </div>

      <div className="rounded-2xl surface-card overflow-hidden">
        {loading ? <div className="p-8 text-center text-silver-dim">Loading your integrations…</div>
          : rows.length === 0 ? (
            <div className="p-12 text-center text-silver-dim">
              <Plug className="mx-auto mb-2 h-6 w-6 opacity-50" />
              No active integrations yet. Request one below and your Apex team will handle the wiring.
            </div>
          ) : (
          <div className="divide-y divide-white/[0.06]">
            {rows.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <div className="font-display text-silver-bright">
                    {r.display_name ?? PROVIDER_LABEL[r.provider]}
                    <span className="ml-2 text-xs text-silver-dim">· {CATEGORY_LABEL[r.category]}</span>
                  </div>
                  <div className="text-xs text-silver-dim">Last sync {formatWhen(r.last_synced_at)}</div>
                </div>
                <span className={`inline-flex rounded-full px-2.5 py-1 text-xs ${STATUS_TONE[r.status]}`}>{STATUS_LABEL[r.status]}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-2xl surface-card p-5 space-y-3">
        <h2 className="font-display text-lg text-silver-bright">Request a new integration</h2>
        <p className="text-sm text-silver-dim">Tell us what you'd like Apex to connect to. Your team will review and follow up within one business day.</p>
        <div className="grid gap-3 md:grid-cols-[1fr_2fr]">
          <select value={requestProvider} onChange={(e) => setRequestProvider(e.target.value as IntegrationProvider)}
            className="rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none">
            {PROVIDERS.map((p) => <option key={p} value={p} className="bg-[#0b0f14]">{PROVIDER_LABEL[p]}</option>)}
          </select>
          <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)}
            placeholder="What should it do, and which account or workspace should we connect?"
            className="rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none" />
        </div>
        <button onClick={requestIntegration} disabled={sent}
          className="inline-flex items-center gap-2 rounded-full bg-primary/90 px-4 py-2 text-sm text-black hover:bg-primary disabled:opacity-50">
          <Send className="h-4 w-4" /> {sent ? "Request sent" : "Submit request"}
        </button>
      </div>
    </div>
  );
}
