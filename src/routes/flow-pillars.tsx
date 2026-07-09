import { createFileRoute } from "@tanstack/react-router";
import { PageHero, Section, SectionHeader, CTAButton } from "@/components/site/Section";
import { Sparkles, TrendingUp, Trophy, Infinity as InfinityIcon, Globe2 } from "lucide-react";

export const Route = createFileRoute("/flow-pillars")({
  head: () => ({
    meta: [
      { title: "Flow Pillars — Apex Flow Solutions" },
      { name: "description", content: "The five Flow Pillars represent organizational size, complexity, and preparation — not service packages. Organizations grow upward over time." },
      { property: "og:title", content: "Flow Pillars" },
      { property: "og:description", content: "Foundation, Growth, Domination, Infinity, International — where your organization fits today." },
      { property: "og:url", content: "https://www.apexflowsolutions.org/flow-pillars" },
      { property: "og:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
      { name: "twitter:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
    ],
    links: [{ rel: "canonical", href: "https://www.apexflowsolutions.org/flow-pillars" }],
  }),
  component: Page,
});

const pillars = [
  { icon: Sparkles, name: "Flow Foundation", who: "Startups, new nonprofits, small teams, single-location organizations.", focus: "Establish presence, communications, and the first essential systems.", ready: "Basic operations defined, ready for a credible digital presence." },
  { icon: TrendingUp, name: "Flow Growth", who: "Growing organizations expanding staff, services, or locations.", focus: "Automate operations, unify data, and scale customer communication.", ready: "Repeatable processes exist; manual work is becoming the bottleneck." },
  { icon: Trophy, name: "Flow Domination", who: "Established organizations leading their category or region.", focus: "Advanced intelligence, multi-channel orchestration, and deep integrations.", ready: "Multiple systems in place; ready to consolidate and outperform peers." },
  { icon: InfinityIcon, name: "Flow Infinity", who: "Mature organizations partnering with Apex as their long-term platform.", focus: "Continuous improvement, custom platform services, and embedded intelligence.", ready: "Ready to treat Apex as the technology backbone of the organization." },
  { icon: Globe2, name: "Flow International", who: "Multi-region organizations operating across markets, languages, or jurisdictions.", focus: "Localization, multi-tenant architecture, regional compliance, global scale.", ready: "Operating internationally — or planning to within twelve months." },
];

function Page() {
  return (
    <>
      <PageHero
        eyebrow="Flow Pillars"
        title={<>Five pillars. One progression.</>}
        description="Flow Pillars represent organizational size, complexity, and preparation requirements — not service packages. Organizations continue moving upward as they grow."
      >
        <CTAButton to="/consultation">Start Discovery</CTAButton>
      </PageHero>

      <Section>
        <div className="rounded-3xl surface-card p-7 md:p-10">
          <p className="text-pretty text-silver-dim md:text-lg">
            Every Apex relationship begins at the pillar that matches your
            organization today. As you grow, you move upward — without
            re-platforming, re-onboarding, or losing the systems you've already
            built. Long-term partners unlock progressive loyalty discounts the
            higher and longer they remain.
          </p>
        </div>
      </Section>

      <Section className="!pt-0">
        <ol className="space-y-6">
          {pillars.map((p, i) => (
            <li key={p.name} className="rounded-3xl surface-card p-7 md:p-10">
              <div className="grid gap-6 md:grid-cols-[auto_1fr] md:items-start">
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10 text-primary">
                    <p.icon className="h-6 w-6" />
                  </div>
                  <div className="text-xs uppercase tracking-[0.18em] text-silver-dim md:hidden">Pillar {i + 1}</div>
                </div>
                <div>
                  <div className="hidden text-xs uppercase tracking-[0.18em] text-silver-dim md:block">Pillar {i + 1}</div>
                  <h2 className="mt-1 font-display text-2xl font-semibold text-silver-bright md:text-3xl">{p.name}</h2>
                  <dl className="mt-4 grid gap-4 sm:grid-cols-3 text-sm text-silver-dim">
                    <div><dt className="text-xs uppercase tracking-[0.14em] text-silver/60">Who it fits</dt><dd className="mt-1">{p.who}</dd></div>
                    <div><dt className="text-xs uppercase tracking-[0.14em] text-silver/60">Focus</dt><dd className="mt-1">{p.focus}</dd></div>
                    <div><dt className="text-xs uppercase tracking-[0.14em] text-silver/60">Readiness</dt><dd className="mt-1">{p.ready}</dd></div>
                  </dl>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </Section>

      <Section className="border-t border-white/[0.06]">
        <SectionHeader
          eyebrow="Loyalty"
          title="Progressive loyalty discounts."
          description="Apex rewards organizations that grow with us. The longer you partner — and the higher you climb — the better your terms become."
        />
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {[
            { k: "Year One", v: "Standard partnership terms with full access to your pillar's capabilities." },
            { k: "Year Two+", v: "Loyalty discounts begin on capabilities, retainers, and platform services." },
            { k: "Long-term", v: "Compounding discounts plus first access to Future Platform Services." },
          ].map((d) => (
            <div key={d.k} className="rounded-2xl surface-card p-7">
              <div className="chip-blue inline-flex">{d.k}</div>
              <p className="mt-4 text-sm leading-relaxed text-silver-dim">{d.v}</p>
            </div>
          ))}
        </div>
        <p className="mt-6 text-xs text-silver-dim">Exact discount percentages are presented during Discovery, based on your pillar and engagement model.</p>
      </Section>

      <Section className="border-t border-white/[0.06] pb-32">
        <div className="mx-auto max-w-2xl rounded-3xl border border-primary/20 bg-gradient-to-br from-[oklch(0.14_0.04_252)] to-[oklch(0.08_0.02_252)] p-10 text-center md:p-14">
          <h2 className="text-3xl font-semibold text-silver-bright md:text-4xl">Find your pillar.</h2>
          <p className="mx-auto mt-4 max-w-md text-silver-dim">Discovery places your organization at the pillar that fits today — and maps the next move.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <CTAButton to="/consultation">Start Discovery</CTAButton>
            <CTAButton to="/pricing" variant="ghost">View pricing</CTAButton>
          </div>
        </div>
      </Section>
    </>
  );
}
