import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, ArrowUpRight } from "lucide-react";
import { CTAButton, PageHero, Section, SectionHeader } from "@/components/site/Section";

export const Route = createFileRoute("/pricing")({
  head: () => ({
    meta: [
      { title: "Pricing — Apex Flow Operations Platform" },
      {
        name: "description",
        content:
          "Apex pricing is organized by organizational maturity, not feature gates. Starter, Growth, Professional, Enterprise, and the full Apex Platform — pick the stage that matches your organization today.",
      },
      { property: "og:title", content: "Pricing — Apex Flow Solutions" },
      { property: "og:description", content: "Platform pricing by organizational maturity — one AI-powered operations platform, priced to scale with you, not against you." },
      { property: "og:url", content: "https://www.apexflowsolutions.org/pricing" },
      { property: "og:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
      { name: "twitter:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
    ],
    links: [{ rel: "canonical", href: "https://www.apexflowsolutions.org/pricing" }],
  }),
  component: PricingPage,
});

type Tier = {
  name: string;
  stage: string;
  description: string;
  who: string;
  modules: string[];
  outcomes: string[];
  cta: { label: string; to: string };
  /**
   * Optional public price signal, e.g. "Starting at $1,200/mo".
   * Left undefined until Apex publishes a number — the card simply omits the
   * line rather than showing an invented figure.
   */
  startingAt?: string;
  featured?: boolean;
};

const tiers: Tier[] = [
  {
    name: "Starter",
    stage: "Stage 01",
    description: "Foundational systems. Get out of spreadsheets and missed calls.",
    who: "Owner-operators and small teams establishing their first connected system.",
    modules: ["Premium website", "CRM foundation", "AI receptionist", "SMS + email automation", "Scheduling"],
    outcomes: ["Every lead captured and contacted", "Single source of customer truth", "First automations live"],
    cta: { label: "Start Discovery", to: "/consultation" },
  },
  {
    name: "Growth",
    stage: "Stage 02",
    description: "Core platform modules wired together to compound revenue.",
    who: "Growing teams ready to consolidate vendors and scale acquisition.",
    modules: ["Everything in Starter", "Workflow automation engine", "Reputation management", "Conversion optimization", "Pipeline analytics"],
    outcomes: ["Multi-channel customer journeys", "Operational handoffs automated", "Visibility into what drives revenue"],
    cta: { label: "Start Discovery", to: "/consultation" },
    featured: true,
  },
  {
    name: "Professional",
    stage: "Stage 03",
    description: "Full operations platform with analytics and AI decision support.",
    who: "Established organizations replacing fragmented stacks with one platform.",
    modules: ["Everything in Growth", "Customer + team portals", "Dispatch + scheduling", "Executive dashboards", "AI decision support"],
    outcomes: ["End-to-end operational visibility", "Leadership-grade reporting", "AI tuned to your data"],
    cta: { label: "Start Discovery", to: "/consultation" },
  },
  {
    name: "Enterprise",
    stage: "Stage 04",
    description: "Multi-location, multi-team architecture with enterprise reliability.",
    who: "Organizations operating at scale with compliance, identity, and uptime requirements.",
    modules: ["Everything in Professional", "SSO + identity management", "Multi-tenant architecture", "Custom integrations", "SLA + dedicated support"],
    outcomes: ["Enterprise-grade observability", "Role-based access at scale", "Predictable performance under load"],
    cta: { label: "Talk to Apex", to: "/consultation" },
  },
  {
    name: "Platform",
    stage: "Stage 05",
    description: "Custom platform engagement with bespoke modules and dedicated engineering.",
    who: "Organizations building proprietary platforms on top of the Apex stack.",
    modules: ["Bespoke modules", "Dedicated engineering team", "Custom AI systems", "Strategic roadmap", "Co-engineered platform"],
    outcomes: ["Proprietary capability moats", "Platform built around your organization", "Long-term technology partnership"],
    cta: { label: "Engage Apex", to: "/consultation" },
  },
];

function PricingPage() {
  return (
    <>
      <PageHero
        eyebrow="Pricing"
        title={<>Pricing for one project or a connected platform.</>}
        description="We scope projects around what you need. Your written quote explains what’s included and lists any recurring costs separately."
      >
        <div className="flex flex-wrap gap-3">
          <CTAButton to="/contact">Request a quote</CTAButton>
          <CTAButton to="/capabilities" variant="ghost">Explore services</CTAButton>
        </div>
      </PageHero>

      <Section className="pb-10">
        <div className="mb-12 surface-card rounded-2xl p-6 sm:p-8">
          <h2 className="text-2xl font-semibold text-silver-bright">Individual projects</h2>
          <p className="mt-3 max-w-2xl text-silver-dim">
            Request a quote for a website, an AI receptionist, an automation, or custom software.
            We’ll ask what you need built, which tools it should connect to, and whether you want ongoing support.
          </p>
          <Link to="/contact" search={{ service: "individual-project", from: "/pricing" }} className="mt-4 inline-flex font-semibold text-primary hover:underline">
            Get a project quote
          </Link>
        </div>
        <h2 className="mb-8 text-2xl font-semibold text-silver-bright">Connected platform options</h2>
        <div className="grid gap-5 lg:grid-cols-3 xl:grid-cols-5">
          {tiers.map((t) => (
            <div
              key={t.name}
              className={`relative flex flex-col rounded-3xl border p-7 transition-all hover:-translate-y-1 ${
                t.featured
                  ? "border-primary/40 bg-gradient-to-br from-[oklch(0.14_0.04_252)] to-[oklch(0.08_0.02_252)] shadow-elevated"
                  : "surface-card surface-card-hover"
              }`}
            >
              <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-primary/70">{t.stage}</div>
              <h3 className="mt-2 font-display text-2xl font-semibold text-silver-bright">{t.name}</h3>
              {t.startingAt ? (
                <div className="mt-3 font-display text-lg font-semibold text-primary">{t.startingAt}</div>
              ) : null}
              <p className="mt-2 text-sm text-silver-dim">{t.description}</p>

              <div className="mt-5 border-t border-white/[0.06] pt-4">
                <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-silver-dim">Who it's for</div>
                <p className="mt-1.5 text-xs leading-relaxed text-silver">{t.who}</p>
              </div>

              <div className="mt-4">
                <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-silver-dim">Modules included</div>
                <ul className="mt-2 space-y-1.5">
                  {t.modules.map((m) => (
                    <li key={m} className="flex items-start gap-2 text-xs text-silver">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" /> {m}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-4">
                <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-silver-dim">Outcomes</div>
                <ul className="mt-2 space-y-1.5">
                  {t.outcomes.map((o) => (
                    <li key={o} className="text-xs text-silver-dim">— {o}</li>
                  ))}
                </ul>
              </div>

              <div className="mt-auto pt-6">
                <a
                  href={t.cta.to}
                  className={`inline-flex w-full items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold transition-all hover:-translate-y-0.5 ${
                    t.featured
                      ? "bg-primary text-primary-foreground shadow-[0_0_30px_-8px_oklch(0.62_0.215_252_/_0.7)]"
                      : "border border-white/15 text-silver-bright hover:bg-white/[0.04]"
                  }`}
                >
                  {t.cta.label} <ArrowUpRight className="h-4 w-4" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section className="border-t border-white/[0.06]">
        <SectionHeader
          eyebrow="How pricing works"
          title="Transparent. Scoped during Discovery. Built to scale with you."
          description="Every engagement is scoped during Discovery against your modules, integrations, and timelines. You always know what you're paying for — and what it unlocks."
        />
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {[
            { t: "No feature gates", b: "We don't restrict capabilities to push you into a higher tier. You graduate when your operations demand deeper architecture." },
            { t: "No surprise invoices", b: "Engagements are scoped in writing during Discovery. Quarterly reviews keep scope and outcomes aligned." },
            { t: "Implementation + platform", b: "Every tier includes white-glove implementation, documentation, and the long-term platform partnership." },
          ].map((b) => (
            <div key={b.t} className="rounded-2xl surface-card surface-card-hover p-7">
              <h3 className="font-display text-lg font-semibold text-silver-bright">{b.t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-silver-dim">{b.b}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section className="border-t border-white/[0.06] pb-32">
        <div className="mx-auto max-w-2xl rounded-3xl border border-primary/20 bg-gradient-to-br from-[oklch(0.14_0.04_252)] to-[oklch(0.08_0.02_252)] p-10 text-center md:p-14">
          <h2 className="text-3xl font-semibold text-silver-bright md:text-4xl">Not sure which tier fits?</h2>
          <p className="mx-auto mt-4 max-w-md text-silver-dim">Discovery is free, no-obligation, and ends with a written recommendation of the tier and modules that match where your organization is today — not the one that costs the most.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <CTAButton to="/consultation">Start Discovery</CTAButton>
            <CTAButton to="/flow-pillars" variant="ghost">See Flow Pillars</CTAButton>
          </div>
        </div>
      </Section>
    </>
  );
}
