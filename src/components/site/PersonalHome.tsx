import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { HeroField } from "@/components/site/ApexNarrative";
import { EcosystemDiagram } from "@/components/site/EcosystemDiagram";
import { usePersonalLens } from "@/lib/personal-lens";
import { useAuth } from "@/hooks/use-auth";
import { useRoles } from "@/hooks/use-role";
import { usePermissions } from "@/hooks/use-permissions";
import {
  ADMIN_NAV_GROUPS,
  EMPLOYEE_NAV_GROUPS,
  PORTAL_NAV_GROUPS,
  filterNavGroups,
} from "@/lib/workspace-nav";

/**
 * The signed-in home. The marketing hero speaks to strangers; this speaks to
 * the person reading it — their position, their console, their controls.
 * Renders `null` for visitors so the public narrative is untouched.
 */
export function PersonalHome() {
  const lens = usePersonalLens();
  const { user } = useAuth();
  const { label, isPlatformOwner } = useRoles();
  const { can } = usePermissions();

  if (!lens) return null;

  const groups =
    lens.audience === "owner"
      ? ADMIN_NAV_GROUPS
      : lens.audience === "worker"
        ? EMPLOYEE_NAV_GROUPS
        : PORTAL_NAV_GROUPS;

  const controls = filterNavGroups(groups, { isOwner: isPlatformOwner, can }).slice(0, 4);

  const firstName =
    (user?.user_metadata?.full_name as string | undefined)?.split(" ")[0] ||
    user?.email?.split("@")[0] ||
    "there";

  return (
    <section className="relative overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0 [background:var(--gradient-hero)]" />
      <div aria-hidden className="apex-mesh" />
      <div aria-hidden className="apex-aurora" />
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-0 h-[620px] w-[620px] -translate-x-1/2 rounded-full bg-primary/15 blur-[130px]"
      />

      <div className="container-page relative pt-20 pb-20 md:pt-28 md:pb-24">
        <div className="grid items-start gap-14 lg:grid-cols-[1.12fr_1fr] lg:gap-16">
          <div className="animate-float-up">
            <div className="mb-7 flex items-center gap-4">
              <span className="chip case-platinum inline-flex">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-primary animate-pulse-glow" />
                {lens.eyebrow}
              </span>
              <span aria-hidden className="hidden h-px flex-1 seam sm:block" />
            </div>

            <div className="engraved mb-4">
              {firstName} · {label ?? "Signed in"}
            </div>

            <h1 className="text-platinum text-balance text-[2.35rem] font-semibold leading-[1.05] tracking-[-0.03em] sm:text-5xl sm:leading-[1.02] md:text-6xl">
              {lens.title}
            </h1>

            <p className="mt-8 max-w-xl text-pretty text-base leading-[1.85] text-silver-dim md:text-lg">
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

          {/* Same live operating layer the public hero uses — kept, not removed. */}
          <div className="relative animate-float-up [animation-delay:120ms]">
            <div aria-hidden className="pointer-events-none absolute -inset-8 rounded-[2.5rem] bg-primary/10 blur-3xl" />
            <div className="relative overflow-hidden rounded-[1.75rem] border border-white/[0.07] bg-[oklch(0.09_0.015_252_/_0.55)] backdrop-blur-xl shadow-[0_50px_120px_-60px_oklch(0_0_0_/_1)]">
              <div className="absolute inset-0">
                <HeroField />
              </div>
              <div className="relative p-6 md:p-7">
                <div className="flex items-center justify-between gap-4">
                  <div className="engraved">Your operating layer</div>
                  <div className="engraved">{lens.workspace}</div>
                </div>
                <div className="mt-5">
                  <EcosystemDiagram variant="compact" className="relative" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Every control available to this position — not a marketing menu. */}
        {controls.length > 0 && (
          <div className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {controls.map((g, gi) => (
              <div key={g.label} className="rounded-2xl border border-white/[0.07] bg-white/[0.015] p-5 backdrop-blur-sm">
                <div className="flex items-center gap-3">
                  <span className="numeral">{String(gi + 1).padStart(2, "0")}</span>
                  <span className="engraved">{g.label}</span>
                </div>
                <div className="mt-4 space-y-1">
                  {g.items.slice(0, 6).map((item) => (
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
        )}
      </div>
    </section>
  );
}
