import { createFileRoute, Link, Outlet, redirect, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { ArrowLeft, Bell, Crown, KeyRound, Settings, Shield } from "lucide-react";
import { rememberWorkspacePath } from "@/hooks/use-role";
import { usePermissions } from "@/hooks/use-permissions";
import { NAV_PERMISSION } from "@/lib/permissions";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { WorkspaceSidebar } from "@/components/workspace/WorkspaceSidebar";
import { ADMIN_NAV_GROUPS } from "@/lib/workspace-nav";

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

  const eyebrow = isOwner ? "Apex Platform" : "Apex Admin";
  const title = isOwner ? "Owner Console" : "Operations Console";

  // Direct URL entry is gated too, not just the nav links.
  const currentSectionKey = Object.entries(NAV_PERMISSION).find(([to]) => path.startsWith(to))?.[1];
  const blocked = !isOwner && !permsLoading && !!currentSectionKey && !can(currentSectionKey);

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full">
        <WorkspaceSidebar groups={ADMIN_NAV_GROUPS} eyebrow={eyebrow} title={title} />
        <SidebarInset className="min-w-0 flex-1">
          <header className="sticky top-0 z-20 border-b border-white/[0.06] bg-[color:var(--surface-1)]/80 backdrop-blur">
            <div className="flex flex-wrap items-center gap-3 px-4 py-3 md:px-6">
              <SidebarTrigger />
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.18em] text-silver-dim">
                  {isOwner && <Crown className="h-3 w-3 text-primary" />} {eyebrow}
                </div>
                <div className="truncate font-display text-lg font-semibold text-silver-bright">{title}</div>
              </div>
              <div className="ml-auto flex items-center gap-3">
                <Link
                  to="/"
                  className="hidden items-center gap-2 text-sm text-silver-dim transition-colors hover:text-silver-bright sm:inline-flex"
                >
                  <ArrowLeft className="h-4 w-4" /> Return to Website
                </Link>
                {isOwner ? (
                  <>
                    <Link
                      to="/admin/permissions"
                      className="inline-flex items-center gap-2 text-sm text-silver-dim transition-colors hover:text-primary"
                    >
                      <KeyRound className="h-4 w-4" />
                      <span className="hidden md:inline">Permissions</span>
                    </Link>
                    <Link
                      to="/admin/platform-settings"
                      className="inline-flex items-center gap-2 text-sm text-silver-dim transition-colors hover:text-primary"
                    >
                      <Settings className="h-4 w-4" />
                      <span className="hidden md:inline">Platform Settings</span>
                    </Link>
                  </>
                ) : (
                  <Link
                    to="/admin/notifications"
                    className="inline-flex items-center gap-2 text-sm text-silver-dim transition-colors hover:text-silver-bright"
                  >
                    <Bell className="h-4 w-4" />
                    <span className="hidden md:inline">Notifications</span>
                  </Link>
                )}
              </div>
            </div>
          </header>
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
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
