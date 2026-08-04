import { Link } from "@tanstack/react-router";
import { type ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import { useCTARoute, type CTAIntent } from "@/lib/cta-routes";
import { usePersonalLens } from "@/lib/personal-lens";
import { useReveal, useTilt } from "@/hooks/use-reveal";

export function PageHero({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
}) {
  const lens = usePersonalLens();

  const heroEyebrow = lens ? lens.eyebrow : eyebrow;
  const heroTitle: ReactNode = lens ? lens.title : title;
  const heroDescription: ReactNode = lens ? lens.description : description;
  const heroChildren: ReactNode = lens ? (
    <div className="flex flex-wrap gap-3">
      {lens.links.map((l, i) => (
        <Link
          key={l.to + i}
          to={l.to}
          className={
            i === 0
              ? "group inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-all duration-300 hover:-translate-y-0.5"
              : "group inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.02] px-6 py-3 text-sm font-medium text-silver-bright transition-colors hover:bg-white/[0.06]"
          }
        >
          {l.label}
          <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </Link>
      ))}
    </div>
  ) : (
    children
  );

  return (
    <section className="relative overflow-hidden border-b border-white/[0.06]">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 [background:var(--gradient-hero)]"
      />
      <div aria-hidden className="pointer-events-none absolute inset-0 grid-bg" />
      {/* Horizon glow + prismatic hairline: the seam where the sky meets content */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-1/2 left-1/2 h-[120%] w-[140%] -translate-x-1/2 opacity-70"
        style={{
          background:
            "radial-gradient(50% 40% at 50% 100%, oklch(0.62 0.215 252 / 0.28), transparent 70%)",
          filter: "blur(30px)",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-px"
        style={{
          background:
            "linear-gradient(90deg, transparent, oklch(0.62 0.215 252 / 0.55) 25%, oklch(0.96 0.004 250 / 0.65) 50%, oklch(0.55 0.19 292 / 0.55) 75%, transparent)",
        }}
      />
      <div className="container-page relative py-24 md:py-32">
        {/* Provenance rule — engraved instrumentation above the headline */}
        <div className="mb-7 flex items-center gap-4">
          <span className="numeral">APEX / FLOW</span>
          <span aria-hidden className="h-px flex-1 max-w-[10rem] rule-ornament" />
          <span className="engraved hidden sm:inline">Systems Atelier</span>
        </div>
        {heroEyebrow && (
          <div className="chip-blue mb-6 animate-float-up ring-conic">
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-primary shadow-[0_0_10px_2px_oklch(0.62_0.215_252_/_0.8)]" />
            {heroEyebrow}
          </div>
        )}
        <h1 className="max-w-4xl text-balance text-4xl font-semibold tracking-tight text-platinum md:text-6xl lg:text-7xl [text-shadow:0_1px_0_oklch(0_0_0_/_0.6)]">
          <KineticTitle>{heroTitle}</KineticTitle>
        </h1>
        {heroDescription && (
          <p
            className="mt-6 max-w-2xl text-pretty text-lg leading-relaxed text-silver-dim md:text-xl animate-float-up"
            style={{ animationDelay: "420ms" }}
          >
            {heroDescription}
          </p>
        )}
        {heroChildren && (
          <div className="mt-10 animate-float-up" style={{ animationDelay: "520ms" }}>
            {heroChildren}
          </div>
        )}
      </div>
    </section>
  );
}

/**
 * KineticTitle — splits plain-text headlines into words that rise, unblur and
 * settle in sequence. Non-string children pass through untouched so rich
 * headline markup keeps working.
 */
function KineticTitle({ children }: { children: ReactNode }) {
  if (typeof children !== "string") return <>{children}</>;
  const words = children.split(" ");
  return (
    <>
      {words.map((w, i) => (
        <span key={`${w}-${i}`} className="inline-block overflow-hidden pb-[0.06em]">
          <span
            className="word-rise"
            style={{ animationDelay: `${60 + i * 70}ms` }}
          >
            {w}
          </span>
          {i < words.length - 1 ? "\u00A0" : ""}
        </span>
      ))}
    </>
  );
}


export function Section({
  children,
  className = "",
  id,
}: {
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  const { ref, shown } = useReveal<HTMLDivElement>(0.08);
  return (
    <section id={id} className={`py-20 md:py-28 ${className}`}>
      <div
        ref={ref}
        className={`container-page reveal-base ${shown ? "reveal-in" : ""}`}
      >
        {children}
      </div>
    </section>
  );
}


export function SectionHeader({
  eyebrow,
  title,
  description,
  align = "left",
  index,
}: {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  align?: "left" | "center";
  index?: number;
}) {
  const centered = align === "center";
  const alignCls = centered ? "text-center mx-auto" : "";
  return (
    <div className={`max-w-3xl ${alignCls} ${centered ? "" : "index-rail"}`}>
      <div
        className={`mb-5 flex items-center gap-3 ${centered ? "justify-center" : ""}`}
      >
        {typeof index === "number" && (
          <span className="numeral">
            {String(index).padStart(2, "0")}
          </span>
        )}
        {eyebrow && (
          <span className="chip-blue">
            <span className="inline-flex h-1.5 w-1.5 rounded-full bg-primary shadow-[0_0_10px_2px_oklch(0.62_0.215_252_/_0.8)]" />
            {eyebrow}
          </span>
        )}
      </div>
      <h2 className="text-balance text-3xl font-semibold tracking-tight text-platinum md:text-5xl [text-shadow:0_1px_0_oklch(0_0_0_/_0.55)]">
        {title}
      </h2>
      <div
        aria-hidden
        className={`mt-5 flex items-center gap-2 ${centered ? "justify-center" : ""}`}
      >
        <span
          className="h-px w-16"
          style={{
            background:
              "linear-gradient(90deg, oklch(0.62 0.215 252 / 0.95), oklch(0.96 0.004 250 / 0.55))",
          }}
        />
        <span
          className="h-[5px] w-[5px] rotate-45"
          style={{
            background:
              "linear-gradient(135deg, oklch(0.96 0.004 250), oklch(0.62 0.215 252))",
            boxShadow: "0 0 12px 1px oklch(0.62 0.215 252 / 0.55)",
          }}
        />
        <span
          className="h-px w-24"
          style={{
            background:
              "linear-gradient(90deg, oklch(0.96 0.004 250 / 0.35), transparent)",
          }}
        />
      </div>
      {description && (
        <p className="mt-5 text-pretty text-lg leading-relaxed text-silver-dim">
          {description}
        </p>
      )}
    </div>
  );
}

export function CTAButton({
  to,
  href,
  intent,
  children,
  variant = "primary",
}: {
  to?: string;
  href?: string;
  intent?: CTAIntent;
  children: ReactNode;
  variant?: "primary" | "ghost";
}) {
  const intentRoute = useCTARoute(intent ?? "buildPlatform");
  const base =
    "group relative isolate inline-flex items-center gap-2 overflow-hidden rounded-full px-6 py-3 text-sm font-semibold transition-all duration-300";
  const styles =
    variant === "primary"
      ? "text-primary-foreground shadow-[0_10px_30px_-12px_oklch(0_0_0_/_0.9),0_0_30px_-8px_oklch(0.62_0.215_252_/_0.7),inset_0_1px_0_0_oklch(1_0_0_/_0.45),inset_0_-2px_6px_-2px_oklch(0.30_0.14_260_/_0.9)] hover:shadow-[0_14px_38px_-12px_oklch(0_0_0_/_0.95),0_0_56px_-6px_oklch(0.62_0.215_252_/_0.95),inset_0_1px_0_0_oklch(1_0_0_/_0.55)] hover:-translate-y-0.5 [background:linear-gradient(135deg,oklch(0.74_0.19_242),oklch(0.60_0.215_254)_55%,oklch(0.50_0.20_262))]"
      : "border border-white/10 bg-white/[0.03] text-silver-bright backdrop-blur-md shadow-[inset_0_1px_0_0_oklch(1_0_0_/_0.12)] hover:bg-white/[0.07] hover:border-primary/40 hover:-translate-y-0.5";
  const inner = (
    <>
      {/* liquid-glass highlight sweep */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 -translate-x-full transition-transform duration-700 ease-out group-hover:translate-x-full"
        style={{
          background:
            "linear-gradient(100deg, transparent, oklch(1 0 0 / 0.38) 50%, transparent)",
        }}
      />
      {/* bezel top light */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-4 top-0 h-px"
        style={{
          background:
            "linear-gradient(90deg, transparent, oklch(1 0 0 / 0.6), transparent)",
        }}
      />
      <span className="relative z-10 inline-flex items-center gap-2">
        {children}
        <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
      </span>
    </>
  );
  if (href) {
    return (
      <a href={href} className={`${base} ${styles}`}>
        {inner}
      </a>
    );
  }
  const dest = intent ? intentRoute : (to ?? "/");
  return (
    <Link to={dest} className={`${base} ${styles}`}>
      {inner}
    </Link>
  );
}

export function FeatureCard({
  icon: Icon,
  title,
  description,
  href,
  index,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  href?: string;
  index?: number;
}) {
  const tiltRef = useTilt<HTMLDivElement>(6);
  const body = (
    <>
      <span aria-hidden className="foil" />
      <div className="relative z-10">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div className="relative inline-flex h-12 w-12 items-center justify-center rounded-xl border border-primary/30 bg-[linear-gradient(180deg,oklch(0.62_0.215_252_/_0.22),oklch(0.62_0.215_252_/_0.06))] text-primary shadow-[0_0_30px_-10px_oklch(0.62_0.215_252_/_0.95),inset_0_1px_0_0_oklch(1_0_0_/_0.22)] transition-transform duration-500 group-hover:scale-105">
            <Icon className="h-5 w-5" />
            <span
              aria-hidden
              className="pointer-events-none absolute inset-0 rounded-xl opacity-0 transition-opacity duration-500 group-hover:opacity-100"
              style={{
                background:
                  "radial-gradient(60% 60% at 30% 20%, oklch(1 0 0 / 0.30), transparent 70%)",
              }}
            />
          </div>
          {typeof index === "number" && (
            <span className="numeral pt-1">
              {String(index).padStart(2, "0")}
            </span>
          )}
        </div>
        <h3 className="text-xl font-semibold text-platinum">{title}</h3>
        <div aria-hidden className="mt-3 h-px w-10 bg-[linear-gradient(90deg,oklch(0.62_0.215_252_/_0.9),transparent)] transition-all duration-500 group-hover:w-20" />
        <p className="mt-3 text-sm leading-relaxed text-silver-dim">{description}</p>
        {href && (
          <div className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-primary opacity-80 transition-opacity group-hover:opacity-100">
            Learn more
            <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </div>
        )}
      </div>
    </>
  );
  const cls =
    "group relative block h-full plate brushed tick-corners foil-sweep spec-sheen p-7";
  return (
    <div ref={tiltRef} className="tilt-3d h-full">
      {href ? (
        <Link to={href} className={cls}>
          {body}
        </Link>
      ) : (
        <div className={cls}>{body}</div>
      )}
    </div>
  );
}


export function ComingSoonBlock({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <Section>
      <div className="mx-auto max-w-2xl rounded-3xl surface-card p-10 text-center md:p-16">
        <div className="chip-blue mx-auto mb-6">Coming soon</div>
        <h2 className="text-3xl font-semibold text-silver-bright md:text-4xl">
          {title}
        </h2>
        <p className="mt-4 text-pretty text-silver-dim">{description}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <CTAButton to="/contact">Get notified</CTAButton>
          <CTAButton to="/" variant="ghost">
            Back home
          </CTAButton>
        </div>
      </div>
    </Section>
  );
}
