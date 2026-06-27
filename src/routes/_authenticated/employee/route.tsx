import { createFileRoute, Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";
import { LogOut, FolderKanban, ArrowLeft, MessageSquare, Bell } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { rememberWorkspacePath } from "@/hooks/use-role";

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
    <div className="min-h-screen">
      <div className="border-b border-white/[0.06] bg-[color:var(--surface-1)]/60 backdrop-blur">
        <div className="container-page flex flex-col gap-4 py-6 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="text-xs uppercase tracking-[0.18em] text-silver-dim">Apex Team</div>
            <div className="font-display text-2xl font-semibold text-silver-bright">Employee Console</div>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/" className="inline-flex items-center gap-2 text-sm text-silver-dim hover:text-silver-bright">
              <ArrowLeft className="h-4 w-4" /> Return to Website
            </Link>
            <Link to="/portal" className="inline-flex items-center gap-2 text-sm text-silver-dim hover:text-silver-bright">
              Workspace
            </Link>

            <button onClick={signOut} className="inline-flex items-center gap-2 rounded-full border border-white/10 px-3 py-1.5 text-sm text-silver-bright hover:bg-white/[0.04]">
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          </div>
        </div>
        <div className="container-page flex flex-wrap gap-1 pb-3">
          <Link to="/employee/projects" className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm text-silver-dim hover:bg-white/[0.04] hover:text-silver-bright [&.active]:bg-primary/15 [&.active]:text-primary" activeProps={{ className: "active" }}>
            <FolderKanban className="h-4 w-4" /> Projects
          </Link>
          <Link to="/employee/messages" className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm text-silver-dim hover:bg-white/[0.04] hover:text-silver-bright [&.active]:bg-primary/15 [&.active]:text-primary" activeProps={{ className: "active" }}>
            <MessageSquare className="h-4 w-4" /> Messages
          </Link>
          <Link to="/employee/notifications" className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm text-silver-dim hover:bg-white/[0.04] hover:text-silver-bright [&.active]:bg-primary/15 [&.active]:text-primary" activeProps={{ className: "active" }}>
            <Bell className="h-4 w-4" /> Notifications
          </Link>
        </div>
      </div>
      <div className="container-page py-10">
        <Outlet />
      </div>
    </div>
  );
}
