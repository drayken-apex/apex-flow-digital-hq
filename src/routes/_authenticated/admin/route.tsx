import { createFileRoute, Link, Outlet, redirect, useRouterState } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { LayoutDashboard, Inbox, Quote, FileText, ArrowLeft, Building2, FolderKanban, Compass, Map, Sparkles, DollarSign, MessageSquare, Bell, FileSignature, Receipt, Zap, Activity, Plug, ScrollText, Gauge, Shield, Rocket } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin")({
  ssr: false,
  beforeLoad: async () => {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) throw redirect({ to: "/auth" });
    const { data: isAdmin } = await supabase.rpc("has_role", {
      _user_id: u.user.id,
      _role: "admin",
    });
    if (!isAdmin) throw redirect({ to: "/portal" });
    return { user: u.user };
  },
  head: () => ({
    meta: [
      { title: "Admin — Apex Flow Solutions" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: AdminLayout,
});

const NAV = [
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
  { to: "/admin/notifications", label: "Notifications", icon: Bell, exact: false },
  { to: "/admin/testimonials", label: "Testimonials", icon: Quote, exact: false },
  { to: "/admin/case-studies", label: "Case Studies", icon: FileText, exact: false },
  { to: "/admin/security-checklist", label: "Security", icon: Shield, exact: false },
  { to: "/admin/launch-readiness", label: "Launch", icon: Rocket, exact: false },
] as const;

function AdminLayout() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  return (
    <div className="min-h-screen border-b border-white/[0.06]">
      <div className="border-b border-white/[0.06] bg-[color:var(--surface-1)]/60 backdrop-blur">
        <div className="container-page flex flex-col gap-4 py-6 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="text-xs uppercase tracking-[0.18em] text-silver-dim">Apex Admin</div>
            <div className="font-display text-2xl font-semibold text-silver-bright">Operations Console</div>
          </div>
          <Link
            to="/portal"
            className="inline-flex items-center gap-2 text-sm text-silver-dim transition-colors hover:text-silver-bright"
          >
            <ArrowLeft className="h-4 w-4" /> Back to portal
          </Link>
        </div>
        <div className="container-page flex flex-wrap gap-1 pb-3">
          {NAV.map((n) => {
            const active = n.exact ? path === n.to : path.startsWith(n.to);
            return (
              <Link
                key={n.to}
                to={n.to}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm transition-colors ${
                  active
                    ? "bg-primary/15 text-primary"
                    : "text-silver-dim hover:bg-white/[0.04] hover:text-silver-bright"
                }`}
              >
                <n.icon className="h-4 w-4" />
                {n.label}
              </Link>
            );
          })}
        </div>
      </div>
      <div className="container-page py-10">
        <Outlet />
      </div>
    </div>
  );
}
