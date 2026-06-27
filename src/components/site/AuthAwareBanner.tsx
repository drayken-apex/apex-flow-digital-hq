import { useRouterState } from "@tanstack/react-router";
import { ArrowUpRight, Sparkles, Crown } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useRoles, getLastWorkspacePath } from "@/hooks/use-role";

const HIDDEN_PREFIXES = ["/portal", "/admin", "/employee", "/partner", "/auth", "/forgot-password", "/reset-password"];

const CONTEXT: { match: (path: string) => boolean; eyebrow: string; label: string }[] = [
  { match: (p) => p === "/", eyebrow: "Welcome back", label: "Open your workspace" },
  { match: (p) => p.startsWith("/capabilities"), eyebrow: "Your platform", label: "See your active capabilities" },
  { match: (p) => p.startsWith("/pricing"), eyebrow: "Your account", label: "View invoices & private pricing" },
  { match: (p) => p.startsWith("/knowledge"), eyebrow: "Your library", label: "Open documentation & guides" },
  { match: (p) => p.startsWith("/build") || p.startsWith("/discovery") || p.startsWith("/our-approach"), eyebrow: "Your roadmap", label: "Continue your discovery" },
  { match: (p) => p.startsWith("/proof"), eyebrow: "Your implementation", label: "View milestones & deliverables" },
];

export function AuthAwareBanner() {
  const { isAuthenticated, user, loading } = useAuth();
  const { label, isPlatformOwner, workspaceHome, loading: rolesLoading } = useRoles();
  const path = useRouterState({ select: (s) => s.location.pathname });

  if (loading || rolesLoading || !isAuthenticated) return null;
  if (HIDDEN_PREFIXES.some((p) => path === p || path.startsWith(p + "/"))) return null;

  const ctx = CONTEXT.find((m) => m.match(path)) ?? { eyebrow: "Signed in", label: "Open your workspace" };
  const target = getLastWorkspacePath(workspaceHome);
  const firstName = (user?.user_metadata?.full_name as string | undefined)?.split(" ")[0]
    || user?.email?.split("@")[0]
    || "there";

  return (
    <div className="border-b border-white/[0.06] bg-primary/[0.06] backdrop-blur-sm">
      <div className="container-page flex flex-wrap items-center justify-between gap-3 py-2.5 text-sm">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-silver-bright">
          <Sparkles className="h-4 w-4 text-primary" />
          <span className="text-xs uppercase tracking-[0.16em] text-silver-dim">{ctx.eyebrow}, {firstName}</span>
          {label && (
            <>
              <span className="text-silver-dim hidden sm:inline">·</span>
              <span className="hidden sm:inline-flex items-center gap-1 text-silver">
                {isPlatformOwner && <Crown className="h-3 w-3 text-primary" />}
                {label}
              </span>
            </>
          )}
        </div>
        <a
          href={target}
          className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/20"
        >
          {ctx.label}
          <ArrowUpRight className="h-3.5 w-3.5" />
        </a>
      </div>
    </div>
  );
}
