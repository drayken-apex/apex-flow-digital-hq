import { createFileRoute, redirect, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Settings, ShieldCheck, Palette, Plug, Boxes, ChevronRight, ArrowUpRight, Lock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/admin/platform-settings")({
  ssr: false,
  beforeLoad: async () => {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) throw redirect({ to: "/auth" });
    const { data: isOwner } = await supabase.rpc("am_i_platform_owner");
    if (!isOwner) throw redirect({ to: "/admin" });
  },
  head: () => ({ meta: [{ title: "Platform Settings — Owner Console" }, { name: "robots", content: "noindex" }] }),
  component: PlatformSettings,
});

type LiveLink = { label: string; to: string };

type Section = {
  id: string;
  icon: typeof Palette;
  title: string;
  desc: string;
  status: "coming-soon";
  controls: { label: string; detail: string }[];
  live?: LiveLink[];
};

const SECTIONS: Section[] = [
  {
    id: "branding",
    icon: Palette,
    title: "Platform Branding",
    desc: "Logo, colors, typography, and brand voice across the platform.",
    status: "coming-soon",
    controls: [
      { label: "Logo & favicon", detail: "Upload light and dark marks used across the site, portal, and emails." },
      { label: "Color tokens", detail: "Set primary, surface, and accent tokens — applied everywhere at once." },
      { label: "Typography", detail: "Choose display and body typefaces with live preview before publishing." },
      { label: "Email branding", detail: "Header, footer, and signature used on every notification we send." },
    ],
  },
  {
    id: "security",
    icon: ShieldCheck,
    title: "Security Configuration",
    desc: "Session policy, MFA enforcement, and access guardrails.",
    status: "coming-soon",
    controls: [
      { label: "Session length", detail: "How long a signed-in session stays valid before re-authentication." },
      { label: "MFA enforcement", detail: "Require a second factor for owner, admin, and manager roles." },
      { label: "Login guardrails", detail: "Failed-attempt lockout, allowed email domains, and device alerts." },
      { label: "Data retention", detail: "How long audit logs, messages, and documents are retained." },
    ],
    live: [
      { label: "Security checklist", to: "/admin/security-checklist" },
      { label: "Audit logs", to: "/admin/audit-logs" },
      { label: "Permissions", to: "/admin/permissions" },
    ],
  },
  {
    id: "integrations",
    icon: Plug,
    title: "Global Integration Management",
    desc: "Default connectors, OAuth apps, and credential rotation.",
    status: "coming-soon",
    controls: [
      { label: "Default connectors", detail: "Which integrations every new organization starts with." },
      { label: "OAuth applications", detail: "Client IDs and redirect URIs for connected platforms." },
      { label: "Credential rotation", detail: "Rotation schedule and alerts for expiring credentials." },
      { label: "Sync policy", detail: "Global sync intervals, retry behavior, and failure escalation." },
    ],
    live: [
      { label: "Integrations", to: "/admin/integrations" },
      { label: "Integration logs", to: "/admin/integration-logs" },
    ],
  },
  {
    id: "release",
    icon: Boxes,
    title: "Release Management",
    desc: "Environments, deployment windows, and feature rollouts.",
    status: "coming-soon",
    controls: [
      { label: "Feature rollouts", detail: "Turn capabilities on for a subset of organizations before everyone." },
      { label: "Deployment windows", detail: "Approved change windows and freeze periods." },
      { label: "Environments", detail: "Preview vs production configuration and promotion steps." },
      { label: "Release notes", detail: "Publish what changed to customers and internal staff." },
    ],
    live: [
      { label: "Feature flags", to: "/admin/feature-flags" },
      { label: "Launch readiness", to: "/admin/launch-readiness" },
      { label: "System health", to: "/admin/system-health" },
    ],
  },
];

function PlatformSettings() {
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <div className="space-y-8">
      <div>
        <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-silver-dim">
          <Settings className="h-4 w-4 text-primary" /> Owner-only
        </div>
        <h1 className="mt-2 font-display text-3xl font-semibold text-silver-bright">Platform Settings</h1>
        <p className="mt-2 max-w-2xl text-sm text-silver-dim">
          Configure platform-wide behavior, branding, and security. Open any section to see exactly which controls it
          will contain — sections still in build are marked coming soon, and anything already live links straight to it.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {SECTIONS.map((s) => {
          const open = openId === s.id;
          return (
            <div key={s.id} className="rounded-2xl surface-card overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenId(open ? null : s.id)}
                aria-expanded={open}
                className="w-full p-6 text-left transition-colors hover:bg-white/[0.03]"
              >
                <div className="flex items-start justify-between gap-3">
                  <s.icon className="h-5 w-5 text-primary" />
                  <ChevronRight
                    className={`h-4 w-4 text-silver-dim transition-transform ${open ? "rotate-90" : ""}`}
                  />
                </div>
                <div className="mt-3 font-display text-lg font-semibold text-silver-bright">{s.title}</div>
                <p className="mt-1 text-sm text-silver-dim">{s.desc}</p>
                <div className="mt-3 flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 text-[10px] uppercase tracking-wider text-amber-300">
                    <Lock className="h-3 w-3" /> Coming soon
                  </span>
                  <span className="text-xs text-silver-dim/80">{open ? "Hide preview" : "Preview controls"}</span>
                </div>
              </button>

              {open && (
                <div className="border-t border-white/[0.06] px-6 py-5 space-y-4">
                  <p className="text-xs uppercase tracking-[0.14em] text-silver-dim">What this will contain</p>
                  <ul className="space-y-3">
                    {s.controls.map((c) => (
                      <li key={c.label} className="rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2.5">
                        <div className="text-sm font-medium text-silver-bright">{c.label}</div>
                        <p className="mt-0.5 text-xs text-silver-dim">{c.detail}</p>
                      </li>
                    ))}
                  </ul>
                  {s.live && s.live.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs uppercase tracking-[0.14em] text-silver-dim">Available now</p>
                      <div className="flex flex-wrap gap-2">
                        {s.live.map((l) => (
                          <Link
                            key={l.to}
                            to={l.to}
                            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-xs text-silver-bright transition-colors hover:border-primary/40 hover:text-primary"
                          >
                            {l.label} <ArrowUpRight className="h-3 w-3" />
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
