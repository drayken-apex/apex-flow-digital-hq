import { createFileRoute, Link, Outlet, redirect, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";
import { LogOut, ArrowLeft, LayoutDashboard, Users, Megaphone, BookOpen, DollarSign } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { rememberWorkspacePath } from "@/hooks/use-role";

export const Route = createFileRoute("/_authenticated/partner")({
  ssr: false,
  beforeLoad: async () => {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) throw redirect({ to: "/auth" });
    const { data: isPartner } = await supabase.rpc("has_role", { _user_id: u.user.id, _role: "partner" });
    const { data: isAdmin } = await supabase.rpc("has_role", { _user_id: u.user.id, _role: "admin" });
    const { data: isOwner } = await supabase.rpc("is_platform_owner", { _user_id: u.user.id });
    if (!isPartner && !isAdmin && !isOwner) throw redirect({ to: "/portal" });
  },
  head: () => ({ meta: [{ title: "Partner Workspace — Apex Flow Solutions" }, { name: "robots", content: "noindex" }] }),
  component: PartnerLayout,
});

const NAV = [
  { to: "/partner", label: "Overview", icon: LayoutDashboard },
  { to: "/partner", label: "Organizations", icon: Users },
  { to: "/partner", label: "Referrals", icon: Megaphone },
  { to: "/partner", label: "Resources", icon: BookOpen },
  { to: "/partner", label: "Commissions", icon: DollarSign },
];

function PartnerLayout() {
  const navigate = useNavigate();
  const path = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    rememberWorkspacePath(path);
  }, [path]);

  const signOut = async () => {
    await supabase.auth.signOut();
    navigate({ to: "/" });
  };

  return (
    <div className="min-h-screen">
      <div className="border-b border-white/[0.06] bg-[color:var(--surface-1)]/60 backdrop-blur">
        <div className="container-page flex flex-col gap-4 py-6 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="text-xs uppercase tracking-[0.18em] text-silver-dim">Apex Partner</div>
            <div className="font-display text-2xl font-semibold text-silver-bright">Partner Workspace</div>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/" className="inline-flex items-center gap-2 text-sm text-silver-dim hover:text-silver-bright">
              <ArrowLeft className="h-4 w-4" /> Return to Website
            </Link>
            <button onClick={signOut} className="inline-flex items-center gap-2 rounded-full border border-white/10 px-3 py-1.5 text-sm text-silver-bright hover:bg-white/[0.04]">
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          </div>
        </div>
        <div className="container-page flex flex-wrap gap-1 pb-3">
          {NAV.map((n) => (
            <Link key={n.label} to={n.to} className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm text-silver-dim hover:bg-white/[0.04] hover:text-silver-bright">
              <n.icon className="h-4 w-4" /> {n.label}
            </Link>
          ))}
        </div>
      </div>
      <div className="container-page py-10">
        <Outlet />
      </div>
    </div>
  );
}
