import { createFileRoute, redirect } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Flag, Plus } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin/feature-flags")({
  ssr: false,
  beforeLoad: async () => {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) throw redirect({ to: "/auth" });
    const { data: isOwner } = await supabase.rpc("is_platform_owner", { _user_id: u.user.id });
    if (!isOwner) throw redirect({ to: "/admin" });
  },
  head: () => ({ meta: [{ title: "Feature Flags — Owner Console" }, { name: "robots", content: "noindex" }] }),
  component: FeatureFlagsPage,
});

type Flag = {
  id: string;
  key: string;
  description: string | null;
  enabled: boolean;
  rollout_percent: number;
};

function FeatureFlagsPage() {
  const [flags, setFlags] = useState<Flag[]>([]);
  const [newKey, setNewKey] = useState("");
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const { data } = await supabase.from("feature_flags").select("id, key, description, enabled, rollout_percent").order("created_at", { ascending: false });
    setFlags((data as Flag[]) ?? []);
  };

  useEffect(() => {
    void load();
  }, []);

  const toggle = async (f: Flag) => {
    await supabase.from("feature_flags").update({ enabled: !f.enabled }).eq("id", f.id);
    void load();
  };

  const create = async () => {
    if (!newKey.trim()) return;
    setBusy(true);
    await supabase.from("feature_flags").insert({ key: newKey.trim() });
    setNewKey("");
    setBusy(false);
    void load();
  };

  return (
    <div className="space-y-8">
      <div>
        <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-silver-dim">
          <Flag className="h-4 w-4 text-primary" /> Owner-only
        </div>
        <h1 className="mt-2 font-display text-3xl font-semibold text-silver-bright">Feature Flags</h1>
        <p className="mt-2 max-w-2xl text-sm text-silver-dim">
          Roll out platform changes safely. Flags are readable by all signed-in users but only Platform Owners can create or toggle them.
        </p>
      </div>

      <div className="rounded-2xl surface-card p-6">
        <div className="flex flex-wrap items-center gap-3">
          <input
            value={newKey}
            onChange={(e) => setNewKey(e.target.value)}
            placeholder="new_flag_key"
            className="flex-1 min-w-[200px] rounded-md border border-white/10 bg-background/60 px-3 py-2 text-sm text-silver-bright placeholder:text-silver-dim/60 focus:border-primary focus:outline-none"
          />
          <button
            onClick={create}
            disabled={busy || !newKey.trim()}
            className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50"
          >
            <Plus className="h-4 w-4" /> Create flag
          </button>
        </div>
      </div>

      <div className="rounded-2xl surface-card divide-y divide-white/[0.06]">
        {flags.length === 0 ? (
          <div className="p-8 text-center text-sm text-silver-dim">No feature flags yet.</div>
        ) : (
          flags.map((f) => (
            <div key={f.id} className="flex items-center justify-between p-5">
              <div>
                <div className="font-mono text-sm text-silver-bright">{f.key}</div>
                <div className="text-xs text-silver-dim">{f.description ?? "—"}</div>
              </div>
              <button
                onClick={() => toggle(f)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                  f.enabled ? "bg-emerald-500/20 text-emerald-300" : "bg-white/5 text-silver-dim"
                }`}
              >
                {f.enabled ? "Enabled" : "Disabled"}
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
