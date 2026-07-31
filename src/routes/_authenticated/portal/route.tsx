import { createFileRoute, Link, Outlet, redirect, useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";
import { ArrowLeft } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { rememberWorkspacePath } from "@/hooks/use-role";

export const Route = createFileRoute("/_authenticated/portal")({
  ssr: false,
  beforeLoad: async () => {
    // Owners and admins never see the customer workspace — send them to the
    // operations console instead.
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) throw redirect({ to: "/auth" });
    const [{ data: isAdmin }, { data: isOwner }] = await Promise.all([
      supabase.rpc("has_role", { _user_id: u.user.id, _role: "admin" }),
      supabase.rpc("is_platform_owner", { _user_id: u.user.id }),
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
    <div>
      <div className="border-b border-white/[0.06] bg-[color:var(--surface-1)]/40">
        <div className="container-page flex items-center justify-end py-2">
          <Link to="/" className="inline-flex items-center gap-1.5 text-xs text-silver-dim transition-colors hover:text-silver-bright">
            <ArrowLeft className="h-3.5 w-3.5" /> Return to Website
          </Link>
        </div>
      </div>
      <Outlet />
    </div>
  );
}
