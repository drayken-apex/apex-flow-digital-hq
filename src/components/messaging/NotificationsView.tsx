import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Check, CheckCheck, Filter } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import {
  NOTIFICATION_TYPES, NOTIFICATION_TYPE_LABEL, type NotificationType, formatWhen,
} from "@/lib/messaging-constants";

type Notification = Database["public"]["Tables"]["notifications"]["Row"];
type Prefs = Database["public"]["Tables"]["notification_preferences"]["Row"];

type Props = { scope: "admin" | "portal" | "employee" };

export function NotificationsView({ scope }: Props) {
  const [items, setItems] = useState<Notification[]>([]);
  const [filter, setFilter] = useState<NotificationType | "all">("all");
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [prefs, setPrefs] = useState<Prefs | null>(null);
  const [userId, setUserId] = useState<string>("");
  const navigate = useNavigate();

  const load = async () => {
    const { data } = await supabase.from("notifications").select("*")
      .order("created_at", { ascending: false }).limit(300);
    setItems((data ?? []) as Notification[]);
  };
  useEffect(() => {
    (async () => {
      const { data: u } = await supabase.auth.getUser();
      const uid = u.user?.id ?? ""; setUserId(uid);
      if (uid) {
        const { data: p } = await supabase.from("notification_preferences").select("*").eq("user_id", uid).maybeSingle();
        setPrefs(p as Prefs | null);
      }
      load();
    })();
  }, []);

  const filtered = useMemo(() => items.filter((n) => {
    if (filter !== "all" && n.notification_type !== filter) return false;
    if (unreadOnly && n.read_at) return false;
    return true;
  }), [items, filter, unreadOnly]);

  const markRead = async (id: string, read: boolean) => {
    await supabase.from("notifications").update({ read_at: read ? new Date().toISOString() : null }).eq("id", id);
    load();
  };
  const markAllRead = async () => {
    await supabase.from("notifications").update({ read_at: new Date().toISOString() })
      .is("read_at", null).eq("user_id", userId);
    load();
  };

  const savePrefs = async (patch: Partial<Prefs>) => {
    if (!userId) return;
    const next = { ...(prefs ?? { user_id: userId, email_enabled: true, in_app_enabled: true, project_updates: true, discovery_updates: true, pricing_updates: true, message_updates: true } as Prefs), ...patch };
    setPrefs(next as Prefs);
    await supabase.from("notification_preferences").upsert({ ...next, user_id: userId });
  };

  const linkFor = (n: Notification): { to: string; params?: Record<string, string> } | null => {
    if (scope === "admin") {
      if (n.project_id) return { to: "/admin/projects/$id", params: { id: n.project_id } };
      if (n.discovery_id) return { to: "/admin/discovery/$id", params: { id: n.discovery_id } };
      if (n.roadmap_id) return { to: "/admin/roadmaps/$id", params: { id: n.roadmap_id } };
      if (n.pricing_request_id) return { to: "/admin/pricing-requests" };
      if (n.lead_id) return { to: "/admin/leads/$id", params: { id: n.lead_id } };
      if (n.organization_id) return { to: "/admin/organizations/$id", params: { id: n.organization_id } };
      if (n.conversation_id) return { to: "/admin/messages" };
    } else if (scope === "portal") {
      if (n.project_id) return { to: "/portal/projects/$id", params: { id: n.project_id } };
      if (n.discovery_id) return { to: "/portal/discovery" };
      if (n.roadmap_id) return { to: "/portal/discovery" };
      if (n.pricing_request_id) return { to: "/portal/capabilities" };
      if (n.conversation_id) return { to: "/portal/messages" };
    } else {
      if (n.project_id) return { to: "/employee/projects" };
      if (n.conversation_id) return { to: "/employee/messages" };
    }
    return null;
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Filter className="h-4 w-4 text-silver-dim" />
          <select value={filter} onChange={(e) => setFilter(e.target.value as NotificationType | "all")}
            className="rounded-lg border border-white/10 bg-white/[0.02] px-3 py-1.5 text-sm text-silver-bright">
            <option value="all" className="bg-[#0b0f14]">All types</option>
            {NOTIFICATION_TYPES.map((t) => <option key={t} value={t} className="bg-[#0b0f14]">{NOTIFICATION_TYPE_LABEL[t]}</option>)}
          </select>
          <label className="inline-flex items-center gap-2 text-xs text-silver-dim">
            <input type="checkbox" checked={unreadOnly} onChange={(e) => setUnreadOnly(e.target.checked)} className="accent-primary" />
            Unread only
          </label>
          <button onClick={markAllRead} className="ml-auto inline-flex items-center gap-1 rounded-full border border-white/10 px-3 py-1.5 text-xs text-silver-bright hover:bg-white/[0.04]">
            <CheckCheck className="h-3.5 w-3.5" /> Mark all read
          </button>
        </div>

        <ul className="space-y-2">
          {filtered.map((n) => {
            const link = linkFor(n);
            return (
              <li key={n.id} className={`rounded-xl border p-3 ${n.read_at ? "border-white/[0.06] bg-white/[0.02]" : "border-primary/30 bg-primary/[0.06]"}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px] uppercase tracking-wider text-silver-dim">
                        {NOTIFICATION_TYPE_LABEL[n.notification_type]}
                      </span>
                      {!n.read_at && <span className="h-1.5 w-1.5 rounded-full bg-primary" />}
                    </div>
                    <div className="mt-1 text-sm text-silver-bright">{n.title}</div>
                    {n.body && <div className="mt-0.5 text-xs text-silver-dim">{n.body}</div>}
                    <div className="mt-1 text-[10px] text-silver-dim">{formatWhen(n.created_at)}</div>
                  </div>
                  <div className="flex flex-col items-end gap-1.5">
                    {link && (
                      <button
                        onClick={() => navigate({ to: link.to, params: link.params } as never)}
                        className="text-xs text-primary hover:underline"
                      >Open →</button>
                    )}
                    <button onClick={() => markRead(n.id, !n.read_at)} className="text-xs text-silver-dim hover:text-silver-bright inline-flex items-center gap-1">
                      <Check className="h-3 w-3" /> {n.read_at ? "Mark unread" : "Mark read"}
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
          {filtered.length === 0 && <li className="text-sm text-silver-dim">No notifications.</li>}
        </ul>
      </div>

      <aside className="rounded-2xl surface-card p-5 h-fit">
        <div className="text-xs uppercase tracking-[0.14em] text-silver-dim">Preferences</div>
        <div className="mt-3 space-y-2 text-sm text-silver-bright">
          <PrefRow label="Email notifications" value={prefs?.email_enabled ?? true} onChange={(v) => savePrefs({ email_enabled: v })} />
          <PrefRow label="In-app notifications" value={prefs?.in_app_enabled ?? true} onChange={(v) => savePrefs({ in_app_enabled: v })} />
          <PrefRow label="Project updates" value={prefs?.project_updates ?? true} onChange={(v) => savePrefs({ project_updates: v })} />
          <PrefRow label="Discovery updates" value={prefs?.discovery_updates ?? true} onChange={(v) => savePrefs({ discovery_updates: v })} />
          <PrefRow label="Pricing updates" value={prefs?.pricing_updates ?? true} onChange={(v) => savePrefs({ pricing_updates: v })} />
          <PrefRow label="Messages" value={prefs?.message_updates ?? true} onChange={(v) => savePrefs({ message_updates: v })} />
        </div>
      </aside>
    </div>
  );
}

function PrefRow({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center justify-between gap-3 border-b border-white/[0.06] pb-2 last:border-none">
      <span className="text-xs text-silver-dim">{label}</span>
      <input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} className="accent-primary" />
    </label>
  );
}
