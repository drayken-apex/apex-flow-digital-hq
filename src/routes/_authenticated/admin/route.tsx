import { createFileRoute, Link, Outlet, redirect, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { LayoutDashboard, Inbox, Quote, FileText, ArrowLeft, Building2, FolderKanban, Compass, Map, Sparkles, DollarSign, MessageSquare, Bell, FileSignature, Receipt, Zap, Activity, Plug, ScrollText, Gauge, Shield, Rocket, Flag, Settings, Crown, Users, KeyRound, Mail, Network, Target, Search, MailCheck, TrendingUp } from "lucide-react";
import { rememberWorkspacePath } from "@/hooks/use-role";
import { usePermissions } from "@/hooks/use-permissions";
import { NAV_PERMISSION } from "@/lib/permissions";

export const Route = createFileRoute("/_authenticated/admin")({
  ssr: false,
  beforeLoad: async () => {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) throw redirect({ to: "/auth" });
    const [{ data: isAdmin }, { data: isOwner }, { data: isManager }] = await Promise.all([
      supabase.rpc("has_role", { _user_id: u.user.id, _role: "admin" }),
      supabase.rpc("am_i_platform_owner"),
      supabase.rpc("am_i_manager"),
    ]);
    if (!isAdmin && !isOwner && !isManager) throw redirect({ to: "/portal" });
    return { user: u.user, isOwner: !!isOwner };
  },
  head: () => ({
    meta: [
      { title: "Operations Console — Apex Flow Solutions" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: AdminLayout,
});

const ADMIN_NAV = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { to: "/admin/executive", label: "Executive", icon: Gauge, exact: false },
  { to: "/admin/leads", label: "Leads", icon: Inbox, exact: false },
  { to: "/admin/organizations", label: "Organizations", icon: Building2, exact: false },
  { to: "/admin/projects", label: "Projects", icon: FolderKanban, exact: false },
  { to: "/admin/discovery", label: "Discovery", icon: Compass, exact: false },
  { to: "/admin/roadmaps", label: "Roadmaps", icon: Map, exact: false },
  { to: "/admin/capabilities", label: "Capabilities", icon: Sparkles, exact: false },
  { to: "/admin/pricing-requests", label: "Pricing Requests", icon: DollarSign, exact: false },
  { to: "/admin/agreements", label: "Agreements", icon: FileSignature, exact: false },
  { to: "/admin/billing", label: "Billing", icon: Receipt, exact: false },
  { to: "/admin/automations", label: "Automations", icon: Zap, exact: false },
  { to: "/admin/automation-runs", label: "Automation Runs", icon: Activity, exact: false },
  { to: "/admin/integrations", label: "Integrations", icon: Plug, exact: false },
  { to: "/admin/integration-logs", label: "Integration Logs", icon: ScrollText, exact: false },
  { to: "/admin/messages", label: "Messages", icon: MessageSquare, exact: false },
  { to: "/admin/workforce", label: "Workforce", icon: Users, exact: false },
  { to: "/admin/notifications", label: "Notifications", icon: Bell, exact: false },
  { to: "/admin/testimonials", label: "Testimonials", icon: Quote, exact: false },
  { to: "/admin/case-studies", label: "Case Studies", icon: FileText, exact: false },
  { to: "/admin/security-checklist", label: "Security", icon: Shield, exact: false },
  { to: "/admin/launch-readiness", label: "Launch", icon: Rocket, exact: false },
] as const;

const OWNER_NAV = [
  { to: "/admin/team", label: "Team Roster", icon: Users, exact: false },
  { to: "/admin/users", label: "Users & Access", icon: Users, exact: false },
  { to: "/admin/accounts", label: "Email Accounts", icon: Mail, exact: false },
  { to: "/admin/email-tracking", label: "Email Tracking", icon: MailCheck, exact: false },
  { to: "/admin/permissions", label: "Permissions", icon: KeyRound, exact: false },
  { to: "/admin/designations", label: "Org Designations", icon: Network, exact: false },
  { to: "/admin/niches", label: "Niches", icon: Target, exact: false },
  { to: "/admin/prospects", label: "Prospect Finder", icon: Search, exact: false },
  { to: "/admin/revenue", label: "Revenue", icon: DollarSign, exact: false },
  { to: "/admin/funnel", label: "Funnel Analytics", icon: TrendingUp, exact: false },
  { to: "/admin/coming-soon", label: "Coming Soon", icon: Sparkles, exact: false },



  { to: "/admin/feature-flags", label: "Feature Flags", icon: Flag, exact: false },
  { to: "/admin/audit-logs", label: "Audit Logs", icon: ScrollText, exact: false },
  { to: "/admin/system-health", label: "System Health", icon: Activity, exact: false },
  { to: "/admin/platform-settings", label: "Platform Settings", icon: Settings, exact: false },
] as const;

const OWNER_EMAIL_NAV = { to: "/admin/emails", label: "Emails", icon: Mail, exact: false } as const;

function AdminLayout() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [isOwner, setIsOwner] = useState(false);
  const { can, loading: permsLoading } = usePermissions();

  useEffect(() => {
    rememberWorkspacePath(path);
  }, [path]);

  useEffect(() => {
    (async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return;
      const { data } = await supabase.rpc("am_i_platform_owner");
      setIsOwner(!!data);
    })();
  }, []);

  // Non-owners only see sections their role has been granted in the
  // owner-managed permissions panel.
  const visibleAdminNav = ADMIN_NAV.filter((n) => {
    const key = NAV_PERMISSION[n.to];
    return !key || can(key);
  });
  const nav = isOwner
    ? [ADMIN_NAV[0], OWNER_EMAIL_NAV, ...ADMIN_NAV.slice(1), ...OWNER_NAV]
    : visibleAdminNav;
  const eyebrow = isOwner ? "Apex Platform" : "Apex Admin";
  const title = isOwner ? "Owner Console" : "Operations Console";

  // Direct URL entry is gated too, not just the nav chips.
  const currentSectionKey = Object.entries(NAV_PERMISSION).find(([to]) => path.startsWith(to))?.[1];
  const blocked = !isOwner && !permsLoading && !!currentSectionKey && !can(currentSectionKey);


  return (
    <div className="min-h-screen border-b border-white/[0.06]">
      <div className="border-b border-white/[0.06] bg-[color:var(--surface-1)]/60 backdrop-blur">
        <div className="container-page flex flex-col gap-4 py-6 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-silver-dim">
              {isOwner && <Crown className="h-3.5 w-3.5 text-primary" />} {eyebrow}
            </div>
            <div className="font-display text-2xl font-semibold text-silver-bright">{title}</div>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/" className="inline-flex items-center gap-2 text-sm text-silver-dim transition-colors hover:text-silver-bright">
              <ArrowLeft className="h-4 w-4" /> Return to Website
            </Link>
            {isOwner ? (
              <>
                <Link to="/admin/permissions" className="inline-flex items-center gap-2 text-sm text-silver-dim transition-colors hover:text-primary">
                  <KeyRound className="h-4 w-4" /> Permissions
                </Link>
                <Link to="/admin/platform-settings" className="inline-flex items-center gap-2 text-sm text-silver-dim transition-colors hover:text-primary">
                  <Settings className="h-4 w-4" /> Platform Settings
                </Link>
              </>
            ) : (
              <Link to="/admin/notifications" className="inline-flex items-center gap-2 text-sm text-silver-dim transition-colors hover:text-silver-bright">
                <Bell className="h-4 w-4" /> Notifications
              </Link>
            )}
          </div>
        </div>
        <div className="container-page flex flex-wrap gap-1 pb-3">
          {nav.map((n) => {
            const active = n.exact ? path === n.to : path.startsWith(n.to);
            const isOwnerItem = n.to === OWNER_EMAIL_NAV.to || (OWNER_NAV as readonly { to: string }[]).some((o) => o.to === n.to);
            return (
              <Link
                key={n.to}
                to={n.to}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm transition-colors ${
                  active
                    ? "bg-primary/15 text-primary"
                    : isOwnerItem
                    ? "text-silver-dim hover:bg-white/[0.04] hover:text-primary"
                    : "text-silver-dim hover:bg-white/[0.04] hover:text-silver-bright"
                }`}
              >
                <n.icon className="h-4 w-4" />
                {n.label}
                {isOwnerItem && !active && <Crown className="h-3 w-3 text-primary/70" />}
              </Link>
            );
          })}
        </div>
      </div>
      <div className="container-page py-10">
        {blocked ? (
          <div className="rounded-2xl surface-card p-8 text-center">
            <Shield className="mx-auto h-6 w-6 text-primary" />
            <h2 className="mt-3 font-display text-xl font-semibold text-silver-bright">
              This section isn't available to your role
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-silver-dim">
              The Platform Owner controls which sections each role can open. Ask them to grant access in
              Permissions if you need it.
            </p>
            <Link
              to="/admin"
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-[#08111c] hover:bg-primary/90"
            >
              Back to dashboard
            </Link>
          </div>
        ) : (
          <Outlet />
        )}

      </div>
    </div>
  );
}
