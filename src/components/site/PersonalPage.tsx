import { Link, useRouterState } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { ArrowUpRight, Eye } from "lucide-react";
import { PersonalHome } from "@/components/site/PersonalHome";
import { usePersonalLens, usePersonalLensBody } from "@/lib/personal-lens";
import { useAuth } from "@/hooks/use-auth";
import { useRoles } from "@/hooks/use-role";
import { usePermissions } from "@/hooks/use-permissions";
import {
  ADMIN_NAV_GROUPS,
  EMPLOYEE_NAV_GROUPS,
  PORTAL_NAV_GROUPS,
  filterNavGroups,
} from "@/lib/workspace-nav";

/** Pages that stay identical for everyone — legal and account plumbing. */
const ALWAYS_PUBLIC = [
  "/privacy",
  "/terms",
  "/cookies",
  "/accessibility",
  "/login",
  "/auth",
  "/forgot-password",
  "/reset-password",
];

/**
 * Workspace surfaces render their own tools — the marketing lens must never
 * replace them (owner console, portal, employee desk, Apex AI studio, etc.).
 */
const WORKSPACE_PREFIXES = [
  "/admin",
  "/portal",
  "/employee",
  "/apex-ai",
  "/welcome",
  "/account",
  "/mcp",
  "/api",
];

/**
 * PersonalLensLayer — wraps the whole route outlet. For a visitor it renders the
 * public page untouched. For a signed-in person it replaces the entire page body
 * with a version written for their position, with an explicit escape hatch back
 * to the public page.
 */
export function PersonalLensLayer({ children }: { children: ReactNode }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const lens = usePersonalLens();
  const body = usePersonalLensBody();
  const [showPublic, setShowPublic] = useState(false);

  const excluded = [...ALWAYS_PUBLIC, ...WORKSPACE_PREFIXES].some(
    (p) => path === p || path.startsWith(p + "/"),
  );

  if (!lens || !body || excluded) return <>{children}</>;

  if (showPublic) {
    return (
      <>
        <div className="container-page pt-8">
          <button
            type="button"
            onClick={() => setShowPublic(false)}
            className="lux-control inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 text-xs font-medium text-silver-bright transition-colors hover:bg-white/[0.07]"
          >
            <Eye className="h-3.5 w-3.5 text-primary" />
            Return to my view
          </button>
        </div>
        {children}
      </>
    );
  }

  return <PersonalPage onShowPublic={() => setShowPublic(true)} />;
}

function PersonalPage({ onShowPublic }: { onShowPublic: () => void }) {
  const lens = usePersonalLens();
  const body = usePersonalLensBody();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const { user } = useAuth();
  const { label, isPlatformOwner } = useRoles();
  const { can } = usePermissions();

  if (!lens || !body) return null;

  const isHome = path === "/";

  const groups =
    lens.audience === "owner"
      ? ADMIN_NAV_GROUPS
      : lens.audience === "worker"
        ? EMPLOYEE_NAV_GROUPS
        : PORTAL_NAV_GROUPS;
  const controls = filterNavGroups(groups, { isOwner: isPlatformOwner, can });

  const firstName =
    (user?.user_metadata?.full_name as string | undefined)?.split(" ")[0] ||
    user?.email?.split("@")[0] ||
    "there";

  return (
    <div>
      {isHome ? (
        <PersonalHome />
      ) : (
        <section className="relative overflow-hidden border-b border-white/[0.06]">
          <div aria-hidden className="pointer-events-none absolute inset-0 [background:var(--gradient-hero)]" />
          <div aria-hidden className="apex-mesh" />
          <div className="container-page relative py-20 md:py-28">
            <div className="mb-7 flex items-center gap-4">
              <span className="numeral">APEX / {lens.audience.toUpperCase()}</span>
              <span aria-hidden className="h-px flex-1 max-w-[10rem] rule-ornament" />
              <span className="engraved hidden sm:inline">
                {firstName} · {label ?? "Signed in"}
              </span>
            </div>
            <div className="chip case-platinum mb-6 inline-flex">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-primary animate-pulse-glow" />
              {lens.eyebrow}
            </div>
            <h1 className="max-w-4xl text-balance text-4xl font-semibold tracking-tight text-platinum md:text-6xl">
              {lens.title}
            </h1>
            <p className="mt-6 max-w-2xl text-pretty text-lg leading-relaxed text-silver-dim">
              {lens.description}
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-3">
              {lens.links.map((l, i) => (
                <Link
                  key={l.to + i}
                  to={l.to}
                  className={
                    i === 0
                      ? "group inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-transform duration-300 hover:-translate-y-0.5"
                      : "group inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-6 py-3 text-sm font-medium text-silver-bright transition-colors hover:bg-white/[0.07]"
                  }
                >
                  {l.label}
                  <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Body rewritten for this position */}
      <section className="py-16 md:py-24">
        <div className="container-page">
          <p className="max-w-2xl text-pretty text-base leading-[1.85] text-silver-dim md:text-lg">
            {body.brief}
          </p>

          <div className="mt-12 grid gap-5 lg:grid-cols-3">
            {body.blocks.map((b) => (
              <div
                key={b.index}
                className="lux-panel relative flex flex-col rounded-2xl border border-white/[0.07] bg-white/[0.015] p-6 backdrop-blur-sm transition-colors hover:border-primary/30"
              >
                <div className="flex items-center gap-3">
                  <span className="numeral">{b.index}</span>
                  <span aria-hidden className="h-px flex-1 seam" />
                </div>
                <h2 className="mt-5 text-xl font-semibold tracking-tight text-platinum">{b.title}</h2>
                <p className="mt-3 text-sm leading-[1.8] text-silver-dim">{b.body}</p>
                <ul className="mt-5 space-y-2">
                  {b.points.map((p) => (
                    <li key={p} className="flex items-start gap-2.5 text-sm text-silver-dim">
                      <span
                        aria-hidden
                        className="mt-[0.45rem] h-[5px] w-[5px] shrink-0 rotate-45 bg-primary/80"
                      />
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
                {b.action && (
                  <Link
                    to={b.action.to}
                    className="group mt-6 inline-flex items-center gap-2 text-sm font-medium text-silver-bright transition-colors hover:text-primary"
                  >
                    {b.action.label}
                    <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </Link>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Every control this position can reach */}
      {controls.length > 0 && (
        <section className="border-t border-white/[0.06] py-16 md:py-20">
          <div className="container-page">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="engraved">Your controls</div>
                <h2 className="mt-3 text-2xl font-semibold tracking-tight text-platinum md:text-3xl">
                  Everything you can operate from here.
                </h2>
              </div>
              <Link
                to={lens.workspace}
                className="group inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-5 py-2.5 text-sm font-medium text-silver-bright transition-colors hover:bg-white/[0.07]"
              >
                Open workspace
                <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>
            </div>

            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {controls.map((g, gi) => (
                <div
                  key={g.label}
                  className="rounded-2xl border border-white/[0.07] bg-white/[0.015] p-5 backdrop-blur-sm"
                >
                  <div className="flex items-center gap-3">
                    <span className="numeral">{String(gi + 1).padStart(2, "0")}</span>
                    <span className="engraved">{g.label}</span>
                  </div>
                  <div className="mt-4 space-y-1">
                    {g.items.map((item) => (
                      <Link
                        key={item.to}
                        to={item.to}
                        className="group flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm text-silver-dim transition-colors hover:bg-white/[0.05] hover:text-silver-bright"
                      >
                        <item.icon className="h-4 w-4 shrink-0 text-primary/80" />
                        <span className="min-w-0 flex-1 truncate">{item.label}</span>
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0 opacity-0 transition-opacity group-hover:opacity-100" />
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-12">
              <button
                type="button"
                onClick={onShowPublic}
                className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.02] px-5 py-2.5 text-xs font-medium text-silver-dim transition-colors hover:bg-white/[0.06] hover:text-silver-bright"
              >
                <Eye className="h-3.5 w-3.5" />
                View the public version of this page
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
