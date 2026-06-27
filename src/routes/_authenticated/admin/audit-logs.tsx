import { createFileRoute, redirect } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { ScrollText } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin/audit-logs")({
  ssr: false,
  beforeLoad: async () => {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) throw redirect({ to: "/auth" });
    const { data: isOwner } = await supabase.rpc("is_platform_owner", { _user_id: u.user.id });
    if (!isOwner) throw redirect({ to: "/admin" });
  },
  head: () => ({ meta: [{ title: "Audit Logs — Owner Console" }, { name: "robots", content: "noindex" }] }),
  component: AuditLogsPage,
});

type Row = {
  id: string;
  action: string;
  target_type: string | null;
  target_id: string | null;
  actor_id: string | null;
  created_at: string;
};

function AuditLogsPage() {
  const [rows, setRows] = useState<Row[]>([]);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("platform_audit_logs")
        .select("id, action, target_type, target_id, actor_id, created_at")
        .order("created_at", { ascending: false })
        .limit(200);
      setRows((data as Row[]) ?? []);
    })();
  }, []);

  return (
    <div className="space-y-8">
      <div>
        <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-silver-dim">
          <ScrollText className="h-4 w-4 text-primary" /> Owner-only
        </div>
        <h1 className="mt-2 font-display text-3xl font-semibold text-silver-bright">Platform Audit Logs</h1>
        <p className="mt-2 max-w-2xl text-sm text-silver-dim">
          Privileged platform-level actions are recorded here. Visible only to Platform Owners.
        </p>
      </div>
      <div className="rounded-2xl surface-card overflow-hidden">
        {rows.length === 0 ? (
          <div className="p-8 text-center text-sm text-silver-dim">No audit events recorded yet.</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-white/[0.03] text-xs uppercase tracking-wider text-silver-dim">
              <tr>
                <th className="px-4 py-3 text-left">When</th>
                <th className="px-4 py-3 text-left">Action</th>
                <th className="px-4 py-3 text-left">Target</th>
                <th className="px-4 py-3 text-left">Actor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3 text-silver-dim">{new Date(r.created_at).toLocaleString()}</td>
                  <td className="px-4 py-3 text-silver-bright">{r.action}</td>
                  <td className="px-4 py-3 text-silver-dim">{r.target_type ?? "—"} {r.target_id ? `· ${r.target_id.slice(0, 8)}` : ""}</td>
                  <td className="px-4 py-3 font-mono text-xs text-silver-dim">{r.actor_id?.slice(0, 8) ?? "system"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
