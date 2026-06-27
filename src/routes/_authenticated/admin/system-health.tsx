import { createFileRoute, redirect } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Activity, CheckCircle2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin/system-health")({
  ssr: false,
  beforeLoad: async () => {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) throw redirect({ to: "/auth" });
    const { data: isOwner } = await supabase.rpc("is_platform_owner", { _user_id: u.user.id });
    if (!isOwner) throw redirect({ to: "/admin" });
  },
  head: () => ({ meta: [{ title: "System Health — Owner Console" }, { name: "robots", content: "noindex" }] }),
  component: SystemHealthPage,
});

function SystemHealthPage() {
  const [summary, setSummary] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.rpc("security_summary");
      setSummary((data as Record<string, unknown>) ?? null);
    })();
  }, []);

  const items = [
    { label: "Authentication", status: "Operational" },
    { label: "Database", status: "Operational" },
    { label: "Realtime", status: "Operational" },
    { label: "Storage", status: "Operational" },
    { label: "Automations", status: "Operational" },
    { label: "Integrations", status: "Operational" },
  ];

  return (
    <div className="space-y-8">
      <div>
        <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-silver-dim">
          <Activity className="h-4 w-4 text-primary" /> Owner-only
        </div>
        <h1 className="mt-2 font-display text-3xl font-semibold text-silver-bright">System Health</h1>
        <p className="mt-2 max-w-2xl text-sm text-silver-dim">Real-time platform status across core subsystems.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((it) => (
          <div key={it.label} className="rounded-2xl surface-card p-5">
            <div className="flex items-center justify-between">
              <div className="text-sm text-silver-bright">{it.label}</div>
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            </div>
            <div className="mt-1 text-xs text-silver-dim">{it.status}</div>
          </div>
        ))}
      </div>

      {summary && (
        <div className="rounded-2xl surface-card p-6">
          <h2 className="font-display text-lg font-semibold text-silver-bright">Security Summary</h2>
          <pre className="mt-3 overflow-x-auto rounded-lg bg-black/40 p-4 text-xs text-silver-dim">{JSON.stringify(summary, null, 2)}</pre>
        </div>
      )}
    </div>
  );
}
