import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHero, Section, SectionHeader, CTAButton } from "@/components/site/Section";
import { Compass, Calculator, Sparkles, ArrowUpRight } from "lucide-react";

export const Route = createFileRoute("/tools")({
  head: () => ({
    meta: [
      { title: "Tools — Apex Flow Solutions" },
      { name: "description", content: "Free interactive tools — Solution Builder, ROI Calculator, and future assessments — to clarify what your organization needs." },
      { property: "og:title", content: "Apex Tools" },
      { property: "og:description", content: "Interactive tools to help your organization decide what to improve next." },
      { property: "og:url", content: "https://www.apexflowsolutions.org/tools" },
      { property: "og:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
      { name: "twitter:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
    ],
    links: [{ rel: "canonical", href: "https://www.apexflowsolutions.org/tools" }],
  }),
  component: Page,
});

const tools = [
  { to: "/build", icon: Compass, title: "Solution Builder", body: "Four guided questions. A personalized recommendation of services, timeline, and the right next step.", cta: "Start the builder" },
  { to: "/roi-calculator", icon: Calculator, title: "ROI Calculator", body: "See exactly what missed opportunities are costing your organization — and the impact Apex can realistically deliver.", cta: "Calculate impact" },
];

function Page() {
  return (
    <>
      <PageHero
        eyebrow="Tools"
        title={<>Decide with data, not a sales call.</>}
        description="Free interactive tools that help your organization clarify what to improve next."
      />

      <Section>
        <div className="grid gap-5 lg:grid-cols-2">
          {tools.map((t) => (
            <Link key={t.to} to={t.to} className="group relative overflow-hidden rounded-3xl surface-card surface-card-hover p-8 md:p-10">
              <div aria-hidden className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-primary/15 blur-3xl" />
              <div className="relative">
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-primary/15 text-primary">
                  <t.icon className="h-6 w-6" />
                </div>
                <h3 className="mt-6 font-display text-2xl font-semibold text-silver-bright md:text-3xl">{t.title}</h3>
                <p className="mt-3 max-w-md text-silver-dim">{t.body}</p>
                <div className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-primary">
                  {t.cta} <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </Section>

      <Section className="border-t border-white/[0.06]">
        <SectionHeader eyebrow="In development" title="More assessments coming soon." />
        <div className="mt-10 rounded-3xl surface-card p-7 md:p-10">
          <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-primary/30 bg-primary/10 text-primary">
            <Sparkles className="h-5 w-5" />
          </div>
          <p className="mt-5 text-pretty text-silver-dim md:text-lg">
            We're building additional self-serve assessments — readiness
            scores, capability gap analysis, and pillar placement tools.
            They'll appear here as they're released.
          </p>
        </div>
      </Section>

      <Section className="border-t border-white/[0.06] pb-32">
        <div className="mx-auto max-w-2xl rounded-3xl border border-primary/20 bg-gradient-to-br from-[oklch(0.14_0.04_252)] to-[oklch(0.08_0.02_252)] p-10 text-center md:p-14">
          <h2 className="text-3xl font-semibold text-silver-bright md:text-4xl">Want a human read on your results?</h2>
          <p className="mx-auto mt-4 max-w-md text-silver-dim">Bring your output into Discovery and we'll walk through it together.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <CTAButton to="/consultation">Start Discovery</CTAButton>
          </div>
        </div>
      </Section>
    </>
  );
}
