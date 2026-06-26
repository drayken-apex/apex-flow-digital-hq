import { createFileRoute } from "@tanstack/react-router";
import {
  Check,
  Gauge,
  Search,
  ShieldCheck,
  Smartphone,
  Zap,
  Monitor,
  Tablet,
  ArrowRight,
} from "lucide-react";
import dashboardAsset from "@/assets/apex-dashboard.png.asset.json";
import { CTAButton, PageHero, Section, SectionHeader } from "@/components/site/Section";
import { ExecutiveSummary } from "@/components/site/ExecutiveSummary";
import { AnimatedCounter } from "@/components/site/AnimatedCounter";

export const Route = createFileRoute("/services/website-development")({
  head: () => ({
    meta: [
      { title: "Premium Website Development — Apex Flow Solutions" },
      {
        name: "description",
        content:
          "Hand-crafted, conversion-engineered websites for service businesses. Sub-second load times, real SEO, integrated bookings.",
      },
      {
        property: "og:title",
        content: "Premium Website Development — Apex Flow Solutions",
      },
      {
        property: "og:description",
        content:
          "Hand-crafted, conversion-engineered websites that load fast, rank well, and turn visitors into bookings.",
      },
      { property: "og:url", content: "/services/website-development" },
    ],
    links: [{ rel: "canonical", href: "/services/website-development" }],
  }),
  component: WebDevPage,
});

const process = [
  {
    n: "01",
    title: "Discovery & strategy",
    body: "We map your audience, offers, and competition. You leave the call knowing exactly what we're building and why.",
    days: "Week 1",
  },
  {
    n: "02",
    title: "Design direction",
    body: "Three premium directions, your choice. Brand-aligned, conversion-led, never templated.",
    days: "Week 1–2",
  },
  {
    n: "03",
    title: "Engineering & integration",
    body: "Hand-built front-end, wired to your CRM, calendar, payments, and analytics from day one.",
    days: "Week 2–4",
  },
  {
    n: "04",
    title: "Launch & optimization",
    body: "Sub-second performance, real SEO foundations, ongoing measurement and refinement.",
    days: "Week 4+",
  },
];

const included = [
  "Custom design (no themes, no templates)",
  "Mobile-first, sub-second load times",
  "Technical SEO foundation built in",
  "Booking, lead capture, and CRM integration",
  "Analytics + conversion tracking wired up",
  "Accessibility (WCAG AA)",
  "Privacy, cookie, and consent infrastructure",
  "Hosting, SSL, and uptime monitoring",
  "Quarterly design + performance reviews",
];

const tiers = [
  {
    name: "Launch",
    price: "$2,499",
    sub: "one-time · 5 pages",
    body: "A polished, professional presence built in 2–3 weeks. Perfect for businesses that need to look the part — fast.",
  },
  {
    name: "Growth",
    price: "$4,999",
    sub: "one-time · 8–12 pages",
    body: "A conversion-engineered site with services, industries, and integrated lead capture. Our most-requested package.",
    featured: true,
  },
  {
    name: "Custom",
    price: "Quoted",
    sub: "fully bespoke",
    body: "Marketing platform, member portals, custom integrations. When the standard pages aren't enough.",
  },
];

const stack = [
  { t: "TanStack Start", c: "Full-stack React framework" },
  { t: "Tailwind v4", c: "Design-token-driven styling" },
  { t: "Edge hosting", c: "Cloudflare workers, global CDN" },
  { t: "TypeScript", c: "End-to-end type safety" },
  { t: "PostgreSQL", c: "Production database" },
  { t: "Structured data", c: "Schema.org JSON-LD" },
];

const beforeAfter = [
  { label: "Lighthouse performance", before: 48, after: 98, suffix: "/100" },
  { label: "Largest contentful paint", before: 4.2, after: 0.9, suffix: "s", dec: 1 },
  { label: "SEO score", before: 62, after: 100, suffix: "/100" },
  { label: "Accessibility", before: 71, after: 100, suffix: "/100" },
];

function WebDevPage() {
  return (
    <>
      <PageHero
        eyebrow="Website Development"
        title={<>Websites that pull their weight. Built by humans, engineered for revenue.</>}
        description="Most service-business websites are brochures. Yours should be a salesperson — open 24/7, never tired, measurably converting. That's what we build."
      >
        <div className="flex flex-wrap gap-3">
          <CTAButton to="/consultation">Book a consultation</CTAButton>
          <CTAButton to="/contact" variant="ghost">
            Talk to us
          </CTAButton>
        </div>
      </PageHero>

      <ExecutiveSummary
        problem="Most SMB websites are templated, slow, and invisible to search — they cost the business deals every day they're live."
        beneficiary="Companies that depend on inbound, take their brand seriously, and want a site they own outright."
        timeline="Launch tier in 2–3 weeks. Growth tier 3–5 weeks. Custom builds scoped per engagement."
        outcomes="Sub-second load times, measurable conversion lift, real SEO foundation, and integrated CRM / booking from day one."
        edge="Hand-built — no themes, no plugins, no vendor lock-in. The same engineering standards a software company would apply to its own product."
      />

      {/* DEVICE SHOWCASE */}
      <Section className="border-t border-white/[0.06]">
        <SectionHeader
          eyebrow="Showcase"
          title="Designed once. Polished for every screen."
          description="Every Apex site is engineered mobile-first, then refined for tablet and desktop. Same content, same speed, no compromise."
        />
        <div className="mt-12 grid items-end gap-6 lg:grid-cols-[2fr_1.3fr_0.9fr]">
          <DeviceFrame variant="desktop" />
          <DeviceFrame variant="tablet" />
          <DeviceFrame variant="mobile" />
        </div>
      </Section>

      {/* WHY */}
      <Section className="border-t border-white/[0.06]">
        <SectionHeader
          eyebrow="What you actually get"
          title="A premium-feeling website, engineered like a product."
        />
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { icon: Gauge, t: "Sub-second performance", b: "Edge-deployed, optimized images, no template bloat. Speed is a feature." },
            { icon: Search, t: "SEO foundation built in", b: "Crawlable routes, structured data, proper metadata, sitemap & robots." },
            { icon: Smartphone, t: "Mobile-first design", b: "Designed for the phone first, polished for the desktop second." },
            { icon: ShieldCheck, t: "Accessibility & privacy", b: "WCAG AA, cookie consent, privacy infrastructure ready for regulators." },
            { icon: Zap, t: "Integrated, not bolted on", b: "Booking, CRM, payments, and analytics wired in from launch — no plugins required." },
            { icon: Check, t: "Real ownership", b: "Your code, your hosting, your data. No vendor lock-in." },
          ].map((f) => (
            <div key={f.t} className="rounded-2xl surface-card surface-card-hover p-7">
              <div className="mb-5 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-primary/30 bg-primary/10 text-primary">
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-semibold text-silver-bright">{f.t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-silver-dim">{f.b}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* BEFORE / AFTER */}
      <Section className="border-t border-white/[0.06]">
        <SectionHeader
          eyebrow="Before & after"
          title="Measurable improvement. Every metric."
          description="Representative gains we target for a typical SMB site rebuild — performance, SEO, and accessibility all elevated together."
        />
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {beforeAfter.map((m) => (
            <div key={m.label} className="rounded-2xl surface-card p-6">
              <div className="text-xs font-semibold uppercase tracking-[0.14em] text-silver-dim">
                {m.label}
              </div>
              <div className="mt-5 flex items-end justify-between gap-3">
                <div>
                  <div className="text-xs text-silver-dim">Before</div>
                  <div className="font-display text-2xl font-semibold text-silver-dim">
                    {m.before}
                    {m.suffix}
                  </div>
                </div>
                <ArrowRight className="mb-2 h-4 w-4 text-primary" />
                <div className="text-right">
                  <div className="text-xs text-primary/80">After</div>
                  <div className="font-display text-3xl font-semibold text-silver-bright">
                    <AnimatedCounter
                      value={m.after}
                      suffix={m.suffix}
                      decimals={m.dec ?? 0}
                    />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </Section>

      {/* PROCESS / TIMELINE */}
      <Section className="border-t border-white/[0.06]">
        <SectionHeader eyebrow="Process" title="Four phases. No surprises." />
        <ol className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {process.map((p) => (
            <li key={p.n} className="rounded-2xl surface-card surface-card-hover p-7">
              <div className="flex items-center justify-between">
                <div className="font-mono text-sm text-primary/70">{p.n}</div>
                <div className="text-xs uppercase tracking-[0.14em] text-silver-dim">
                  {p.days}
                </div>
              </div>
              <div className="mt-3 font-display text-lg font-semibold text-silver-bright">
                {p.title}
              </div>
              <p className="mt-2 text-sm leading-relaxed text-silver-dim">{p.body}</p>
            </li>
          ))}
        </ol>
      </Section>

      {/* TECH STACK */}
      <Section className="border-t border-white/[0.06]">
        <SectionHeader
          eyebrow="Technology stack"
          title="The same stack a modern software company would use."
          description="No PageBuilders, no plugin sprawl. Just professional infrastructure built to last."
        />
        <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {stack.map((s) => (
            <div
              key={s.t}
              className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-5"
            >
              <div className="font-display text-base font-semibold text-silver-bright">
                {s.t}
              </div>
              <div className="mt-1 text-sm text-silver-dim">{s.c}</div>
            </div>
          ))}
        </div>
      </Section>

      {/* PRICING */}
      <Section className="border-t border-white/[0.06]">
        <SectionHeader eyebrow="Pricing" title="Transparent. Tiered. No retainers required." />
        <div className="mt-12 grid gap-6 lg:grid-cols-3">
          {tiers.map((t) => (
            <div
              key={t.name}
              className={`relative rounded-2xl p-8 ${
                t.featured
                  ? "border border-primary/40 bg-gradient-to-b from-[oklch(0.14_0.04_252)] to-[oklch(0.10_0.02_252)] glow-blue-soft"
                  : "surface-card"
              }`}
            >
              {t.featured && (
                <div className="absolute -top-3 left-8 chip-blue">Most popular</div>
              )}
              <div className="text-sm font-medium uppercase tracking-[0.16em] text-silver-dim">
                {t.name}
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="font-display text-4xl font-semibold text-silver-bright">
                  {t.price}
                </span>
              </div>
              <div className="text-sm text-silver-dim">{t.sub}</div>
              <p className="mt-4 text-sm leading-relaxed text-silver">{t.body}</p>
              <div className="mt-8">
                <CTAButton
                  to="/consultation"
                  variant={t.featured ? "primary" : "ghost"}
                >
                  Start scoping
                </CTAButton>
              </div>
            </div>
          ))}
        </div>
      </Section>

      {/* INCLUDED */}
      <Section className="border-t border-white/[0.06]">
        <div className="grid gap-12 lg:grid-cols-2">
          <SectionHeader
            eyebrow="Always included"
            title="Every Apex website ships with these as standard."
            description="No 'enterprise tier' games. The fundamentals are non-negotiable, regardless of project size."
          />
          <ul className="grid gap-3 sm:grid-cols-2">
            {included.map((i) => (
              <li
                key={i}
                className="flex items-start gap-3 rounded-lg border border-white/[0.05] bg-white/[0.02] p-4"
              >
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span className="text-sm text-silver">{i}</span>
              </li>
            ))}
          </ul>
        </div>
      </Section>

      <Section className="pb-32">
        <div className="rounded-3xl border border-primary/20 bg-gradient-to-br from-[oklch(0.14_0.04_252)] to-[oklch(0.08_0.02_252)] p-10 text-center md:p-16">
          <h2 className="text-3xl font-semibold text-silver-bright md:text-4xl">
            Let's scope your website.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-silver-dim">
            Tell us about your business in a 20-minute consultation. You'll
            leave with a clear scope, a clear timeline, and a clear quote.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <CTAButton to="/consultation">Book consultation</CTAButton>
            <CTAButton to="/contact" variant="ghost">
              Send us details
            </CTAButton>
          </div>
        </div>
      </Section>
    </>
  );
}

function DeviceFrame({ variant }: { variant: "desktop" | "tablet" | "mobile" }) {
  if (variant === "desktop") {
    return (
      <div className="relative">
        <div className="mb-3 inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-silver-dim">
          <Monitor className="h-3.5 w-3.5 text-primary" /> Desktop
        </div>
        <div className="relative rounded-2xl border border-white/[0.10] bg-gradient-to-b from-[oklch(0.14_0.01_252)] to-[oklch(0.08_0.006_252)] p-3 shadow-elevated">
          <div className="flex items-center gap-1.5 px-2 pb-2">
            <span className="h-2 w-2 rounded-full bg-red-400/70" />
            <span className="h-2 w-2 rounded-full bg-amber-400/70" />
            <span className="h-2 w-2 rounded-full bg-emerald-400/70" />
          </div>
          <div className="overflow-hidden rounded-lg border border-white/[0.06]">
            <img src={dashboardAsset.url} alt="Desktop website mockup" className="block w-full" />
          </div>
        </div>
      </div>
    );
  }
  if (variant === "tablet") {
    return (
      <div className="relative">
        <div className="mb-3 inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-silver-dim">
          <Tablet className="h-3.5 w-3.5 text-primary" /> Tablet
        </div>
        <div className="relative rounded-3xl border border-white/[0.10] bg-gradient-to-b from-[oklch(0.14_0.01_252)] to-[oklch(0.08_0.006_252)] p-3 shadow-elevated">
          <div className="overflow-hidden rounded-2xl border border-white/[0.06]">
            <img src={dashboardAsset.url} alt="Tablet website mockup" className="block w-full" />
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="relative">
      <div className="mb-3 inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-silver-dim">
        <Smartphone className="h-3.5 w-3.5 text-primary" /> Mobile
      </div>
      <div className="relative mx-auto w-full max-w-[220px] rounded-[2rem] border border-white/[0.10] bg-gradient-to-b from-[oklch(0.14_0.01_252)] to-[oklch(0.08_0.006_252)] p-2 shadow-elevated">
        <div className="mx-auto mb-1.5 h-1 w-12 rounded-full bg-white/20" />
        <div className="overflow-hidden rounded-[1.5rem] border border-white/[0.06]">
          <img src={dashboardAsset.url} alt="Mobile website mockup" className="block w-full" />
        </div>
      </div>
    </div>
  );
}
