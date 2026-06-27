import { createFileRoute, redirect } from "@tanstack/react-router";
import { Settings, ShieldCheck, Palette, Plug, Boxes } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/admin/platform-settings")({
  ssr: false,
  beforeLoad: async () => {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) throw redirect({ to: "/auth" });
    const { data: isOwner } = await supabase.rpc("is_platform_owner", { _user_id: u.user.id });
    if (!isOwner) throw redirect({ to: "/admin" });
  },
  head: () => ({ meta: [{ title: "Platform Settings — Owner Console" }, { name: "robots", content: "noindex" }] }),
  component: PlatformSettings,
});

function PlatformSettings() {
  const sections = [
    { icon: Palette, title: "Platform Branding", desc: "Logo, colors, typography, and brand voice across the platform." },
    { icon: ShieldCheck, title: "Security Configuration", desc: "Session policy, MFA enforcement, and access guardrails." },
    { icon: Plug, title: "Global Integration Management", desc: "Default connectors, OAuth apps, and credential rotation." },
    { icon: Boxes, title: "Release Management", desc: "Environments, deployment windows, and feature rollouts." },
  ];

  return (
    <div className="space-y-8">
      <div>
        <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-silver-dim">
          <Settings className="h-4 w-4 text-primary" /> Owner-only
        </div>
        <h1 className="mt-2 font-display text-3xl font-semibold text-silver-bright">Platform Settings</h1>
        <p className="mt-2 max-w-2xl text-sm text-silver-dim">
          Configure platform-wide behavior, branding, and security. These controls affect every organization on Apex.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {sections.map((s) => (
          <div key={s.title} className="rounded-2xl surface-card p-6">
            <s.icon className="h-5 w-5 text-primary" />
            <div className="mt-3 font-display text-lg font-semibold text-silver-bright">{s.title}</div>
            <p className="mt-1 text-sm text-silver-dim">{s.desc}</p>
            <div className="mt-3 text-xs uppercase tracking-wider text-silver-dim/70">Coming soon</div>
          </div>
        ))}
      </div>
    </div>
  );
}
