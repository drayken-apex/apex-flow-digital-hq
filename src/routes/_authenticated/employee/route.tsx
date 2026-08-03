import { createFileRoute, Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";
import { ArrowLeft, LogOut } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { rememberWorkspacePath } from "@/hooks/use-role";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { WorkspaceSidebar } from "@/components/workspace/WorkspaceSidebar";
import { EMPLOYEE_NAV_GROUPS } from "@/lib/workspace-nav";

export const Route = createFileRoute("/_authenticated/employee")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Employee Console — Apex Flow Solutions" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: EmployeeLayout,
});

function EmployeeLayout() {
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
    <SidebarProvider>
      <div className="flex min-h-screen w-full">
        <WorkspaceSidebar groups={EMPLOYEE_NAV_GROUPS} eyebrow="Apex Team" title="Team Workspace" />
        <SidebarInset className="min-w-0 flex-1">
          <header className="sticky top-0 z-20 border-b border-white/[0.06] bg-[color:var(--surface-1)]/80 backdrop-blur">
            <div className="flex flex-wrap items-center gap-3 px-4 py-3 md:px-6">
              <SidebarTrigger />
              <div className="min-w-0">
                <div className="text-[10px] uppercase tracking-[0.18em] text-silver-dim">Apex Team</div>
                <div className="truncate font-display text-lg font-semibold text-silver-bright">Team Workspace</div>
              </div>
              <div className="ml-auto flex items-center gap-3">
                <Link
                  to="/"
                  className="hidden items-center gap-2 text-sm text-silver-dim hover:text-silver-bright sm:inline-flex"
                >
                  <ArrowLeft className="h-4 w-4" /> Return to Website
                </Link>
                <button
                  onClick={signOut}
                  className="inline-flex items-center gap-2 rounded-full border border-white/10 px-3 py-1.5 text-sm text-silver-bright hover:bg-white/[0.04]"
                >
                  <LogOut className="h-4 w-4" /> Sign out
                </button>
              </div>
            </div>
          </header>
          <div className="container-page py-10">
            <Outlet />
          </div>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
