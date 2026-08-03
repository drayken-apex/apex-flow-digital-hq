import { createFileRoute, Link, Outlet, redirect, useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";
import { ArrowLeft } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { rememberWorkspacePath } from "@/hooks/use-role";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { WorkspaceSidebar } from "@/components/workspace/WorkspaceSidebar";
import { PORTAL_NAV_GROUPS } from "@/lib/workspace-nav";

export const Route = createFileRoute("/_authenticated/portal")({
  ssr: false,
  beforeLoad: async () => {
    // Owners and admins never see the customer workspace — send them to the
    // operations console instead.
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) throw redirect({ to: "/auth" });
    const [{ data: isAdmin }, { data: isOwner }] = await Promise.all([
      supabase.rpc("has_role", { _user_id: u.user.id, _role: "admin" }),
      supabase.rpc("am_i_platform_owner"),
    ]);
    if (isAdmin || isOwner) throw redirect({ to: "/admin" });
  },
  head: () => ({
    meta: [
      { title: "Apex Workspace — Apex Flow Solutions" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: PortalLayout,
});

function PortalLayout() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  useEffect(() => {
    rememberWorkspacePath(path);
  }, [path]);
  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full">
        <WorkspaceSidebar groups={PORTAL_NAV_GROUPS} eyebrow="Apex Workspace" title="Your Organization" />
        <SidebarInset className="min-w-0 flex-1">
          <header className="sticky top-0 z-20 border-b border-white/[0.06] bg-[color:var(--surface-1)]/80 backdrop-blur">
            <div className="flex items-center gap-3 px-4 py-3 md:px-6">
              <SidebarTrigger />
              <div className="min-w-0">
                <div className="text-[10px] uppercase tracking-[0.18em] text-silver-dim">Apex Workspace</div>
                <div className="truncate font-display text-lg font-semibold text-silver-bright">Your Organization</div>
              </div>
              <Link
                to="/"
                className="ml-auto inline-flex items-center gap-1.5 text-xs text-silver-dim transition-colors hover:text-silver-bright"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Return to Website
              </Link>
            </div>
          </header>
          <Outlet />
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
