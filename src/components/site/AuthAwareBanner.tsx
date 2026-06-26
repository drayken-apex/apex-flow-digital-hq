import { Link, useRouterState } from "@tanstack/react-router";
import { ArrowUpRight, Sparkles } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";

const HIDDEN_PREFIXES = ["/portal", "/admin", "/employee", "/auth", "/forgot-password", "/reset-password"];

const MESSAGES: { match: (path: string) => boolean; eyebrow: string; label: string; to: string }[] = [
  { match: (p) => p === "/", eyebrow: "Welcome back", label: "Open your workspace", to: "/portal" },
  { match: (p) => p.startsWith("/capabilities"), eyebrow: "Your platform", label: "See your active capabilities", to: "/portal/capabilities" },
  { match: (p) => p.startsWith("/pricing"), eyebrow: "Your account", label: "View invoices & private pricing", to: "/portal/billing" },
  { match: (p) => p.startsWith("/knowledge"), eyebrow: "Your library", label: "Open documentation & guides", to: "/portal" },
  { match: (p) => p.startsWith("/build") || p.startsWith("/discovery") || p.startsWith("/our-approach"), eyebrow: "Your roadmap", label: "Continue your discovery", to: "/portal/discovery" },
];

export function AuthAwareBanner() {
  const { isAuthenticated, loading } = useAuth();
  const path = useRouterState({ select: (s) => s.location.pathname });

  if (loading || !isAuthenticated) return null;
  if (HIDDEN_PREFIXES.some((p) => path === p || path.startsWith(p + "/"))) return null;

  const msg = MESSAGES.find((m) => m.match(path)) ?? {
    eyebrow: "Signed in",
    label: "Open your workspace",
    to: "/portal" as const,
  };

  return (
    <div className="border-b border-white/[0.06] bg-primary/[0.06] backdrop-blur-sm">
      <div className="container-page flex flex-wrap items-center justify-between gap-3 py-2.5 text-sm">
        <div className="flex items-center gap-2 text-silver-bright">
          <Sparkles className="h-4 w-4 text-primary" />
          <span className="text-xs uppercase tracking-[0.16em] text-silver-dim">{msg.eyebrow}</span>
          <span className="text-silver-dim hidden sm:inline">·</span>
          <span className="hidden sm:inline text-silver">Personalized for your organization.</span>
        </div>
        <Link
          to={msg.to}
          className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/20"
        >
          {msg.label}
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
