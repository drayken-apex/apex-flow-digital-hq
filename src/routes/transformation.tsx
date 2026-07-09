import { createFileRoute } from "@tanstack/react-router";
import {
  Search,
  ClipboardList,
  Wrench,
  Bot,
  TrendingUp,
  Sparkles,
  ArrowDown,
} from "lucide-react";
import { CTAButton, PageHero, Section, SectionHeader } from "@/components/site/Section";

export const Route = createFileRoute("/transformation")({
  head: () => ({
    meta: [
      { title: "Business Transformation — Apex Flow Solutions" },
      {
        name: "description",
        content:
          "From overwhelmed to operational. The Apex transformation journey — Discovery, planning, implementation, automation, optimization.",
      },
      { property: "og:title", content: "Business Transformation — Apex Flow Solutions" },
      {
        property: "og:description",
        content:
          "How Apex transforms day-to-day operations from manual chaos into measured, automated growth.",
      },
      { property: "og:url", content: "https://www.apexflowsolutions.org/transformation" },
      { property: "og:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
      { name: "twitter:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
    ],
    links: [{ rel: "canonical", href: "https://www.apexflowsolutions.org/transformation" }],
  }),
  component: TransformationPage,
});

const stages = [
  {
    icon: Search,
    eyebrow: "Stage 01",
    title: "Discovery",
    body: "We map every customer touchpoint, every leak, and every system you're already paying for.",
    outcome: "A documented operational baseline.",
  },
  {
    icon: ClipboardList,
    eyebrow: "Stage 02",
    title: "Planning",
    body: "We design the smallest system that compounds — sequenced for fast wins and durable infrastructure.",
    outcome: "A 30/60/90 implementation roadmap.",
  },
  {
    icon: Wrench,
    eyebrow: "Stage 03",
    title: "Implementation",
    body: "Hand-built. Documented. Reversible. You watch the system come online module by module.",
    outcome: "Live AI, websites, and integrations.",
  },
  {
    icon: Bot,
    eyebrow: "Stage 04",
    title: "Automation",
    body: "Every repetitive task — quote, dispatch, follow-up, invoice — moves off your team's plate.",
    outcome: "Reclaimed operator hours per week.",
  },
  {
    icon: TrendingUp,
    eyebrow: "Stage 05",
    title: "Optimization",
    body: "Monthly review. Continuous tuning. Each quarter the system does more with less.",
    outcome: "Compounding revenue & margin.",
  },
];

function TransformationPage() {
  return (
    <>
      <PageHero
        eyebrow="Business Transformation"
        title={<>From manual chaos to measured growth.</>}
        description="Apex is a five-stage transformation, not a software install. Here's exactly how a business moves from 'before' to 'after.'"
      >
        <div className="flex flex-wrap gap-3">
          <CTAButton to="/contact">Build your solution</CTAButton>
          <CTAButton to="/consultation" variant="ghost">
            Free consultation
          </CTAButton>
        </div>
      </PageHero>

      <Section>
        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-3xl border border-white/[0.08] bg-white/[0.02] p-8">
            <div className="text-xs font-semibold uppercase tracking-[0.18em] text-silver-dim">
              Business before Apex
            </div>
            <ul className="mt-5 space-y-3 text-silver">
              {[
                "Missed calls go straight to voicemail",
                "Leads die in inbox limbo",
                "Manual scheduling, double-bookings",
                "Quotes written by hand, follow-ups forgotten",
                "Owner is the bottleneck",
              ].map((b) => (
                <li key={b} className="flex items-start gap-3">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-silver-dim" />
                  <span className="text-sm text-silver-dim">{b}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="relative overflow-hidden rounded-3xl border border-primary/30 bg-gradient-to-br from-[oklch(0.14_0.04_252)] to-[oklch(0.08_0.02_252)] p-8">
            <div
              aria-hidden
              className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-primary/20 blur-3xl"
            />
            <div className="relative">
              <div className="chip-blue inline-flex">
                <Sparkles className="h-3.5 w-3.5" /> Business after Apex
              </div>
              <ul className="mt-5 space-y-3">
                {[
                  "Every call answered in under 10 seconds",
                  "Follow-up runs itself, day or night",
                  "Calendar fills with qualified appointments",
                  "Quotes, intake & invoicing automated",
                  "Owner works on the business, not in it",
                ].map((b) => (
                  <li key={b} className="flex items-start gap-3">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                    <span className="text-sm text-silver">{b}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </Section>

      <Section className="border-t border-white/[0.06]">
        <SectionHeader
          eyebrow="The Apex journey"
          title="Five stages. One measurable transformation."
          description="Each stage produces a deliverable. Nothing is hidden, every step is reversible."
        />
        <ol className="mt-14 space-y-6">
          {stages.map((s, i) => (
            <li key={s.title} className="relative">
              <div className="grid gap-5 rounded-3xl surface-card surface-card-hover p-7 md:grid-cols-[80px_1fr_280px] md:items-center md:p-9">
                <div className="flex items-center gap-4 md:flex-col md:items-start">
                  <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10 text-primary">
                    <s.icon className="h-6 w-6" />
                  </div>
                  <div className="font-mono text-xs uppercase tracking-[0.18em] text-primary/80 md:mt-2">
                    {s.eyebrow}
                  </div>
                </div>
                <div>
                  <h3 className="font-display text-2xl font-semibold text-silver-bright">
                    {s.title}
                  </h3>
                  <p className="mt-2 text-silver-dim">{s.body}</p>
                </div>
                <div className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-4">
                  <div className="text-xs font-semibold uppercase tracking-[0.14em] text-silver-dim">
                    Stage outcome
                  </div>
                  <div className="mt-2 text-sm font-medium text-silver-bright">
                    {s.outcome}
                  </div>
                </div>
              </div>
              {i < stages.length - 1 && (
                <div className="flex justify-center py-4">
                  <ArrowDown className="h-5 w-5 text-primary/50" />
                </div>
              )}
            </li>
          ))}
        </ol>
      </Section>

      <Section className="pb-32">
        <div className="rounded-3xl border border-primary/20 bg-gradient-to-br from-[oklch(0.14_0.04_252)] to-[oklch(0.08_0.02_252)] p-10 text-center md:p-16">
          <h2 className="text-3xl font-semibold text-silver-bright md:text-4xl">
            Ready to start your transformation?
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-silver-dim">
            We'll map your stage-one priorities in a free 20-minute consultation.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <CTAButton to="/consultation">Book consultation</CTAButton>
            <CTAButton to="/contact" variant="ghost">
              Build your solution
            </CTAButton>
          </div>
        </div>
      </Section>
    </>
  );
}
