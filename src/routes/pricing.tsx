import { createFileRoute } from "@tanstack/react-router";
import { Check, X } from "lucide-react";
import { CTAButton, PageHero, Section, SectionHeader } from "@/components/site/Section";

export const Route = createFileRoute("/pricing")({
  head: () => ({
    meta: [
      { title: "Pricing — Apex Flow Solutions" },
      {
        name: "description",
        content:
          "Transparent monthly pricing for AI automation and customer communication. Flow Growth and Flow Domination plans. Custom website projects available.",
      },
      { property: "og:title", content: "Pricing — Apex Flow Solutions" },
      {
        property: "og:description",
        content:
          "Transparent monthly pricing for AI automation and customer communication. Flow Growth and Flow Domination plans.",
      },
      { property: "og:url", content: "/pricing" },
    ],
    links: [{ rel: "canonical", href: "/pricing" }],
  }),
  component: PricingPage,
});

const features = [
  { f: "Missed-call text back", g: true, d: true },
  { f: "AI lead qualification", g: true, d: true },
  { f: "Appointment scheduling", g: true, d: true },
  { f: "CRM pipeline setup", g: true, d: true },
  { f: "Automated follow-up", g: true, d: true },
  { f: "Customer communication system", g: true, d: true },
  { f: "Technician / team routing", g: false, d: true },
  { f: "Urgency prioritization", g: false, d: true },
  { f: "Dispatch notifications", g: false, d: true },
  { f: "Advanced automations", g: false, d: true },
  { f: "Automated review requests", g: false, d: true },
  { f: "Enhanced follow-up sequences", g: false, d: true },
];

function PricingPage() {
  return (
    <>
      <PageHero
        eyebrow="AI Phone Automation — Pricing"
        title={<>Pricing for our AI Phone Automation packages.</>}
        description="These two plans cover our AI phone & customer-communication system — the fastest way to stop losing leads to voicemail. Website Development, Business Automation, and Consulting are scoped and priced separately below."
      >
        <div className="mt-6 flex flex-wrap gap-3 text-xs">
          <span className="chip-blue">Legacy AI Phone plans · being restructured</span>
          <span className="chip">Full pricing overhaul coming soon</span>
        </div>
      </PageHero>

      <Section>
        <div className="grid items-stretch gap-6 lg:grid-cols-2">
          {/* Growth */}
          <div className="relative flex flex-col rounded-2xl surface-card p-8 md:p-10">
            <div className="text-sm font-medium uppercase tracking-[0.16em] text-silver-dim">
              Flow Growth
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-display text-5xl font-semibold text-silver-bright">
                $349.99
              </span>
              <span className="text-silver-dim">/month</span>
            </div>
            <div className="mt-1 text-sm text-silver-dim">
              or $3,674.90 / year · save ~13%
            </div>
            <p className="mt-5 text-silver">
              Everything you need to stop losing leads to voicemail, and start
              filling your calendar automatically.
            </p>
            <ul className="mt-8 space-y-3">
              {features
                .filter((f) => f.g)
                .map((f) => (
                  <li key={f.f} className="flex items-start gap-3">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <span className="text-sm text-silver">{f.f}</span>
                  </li>
                ))}
            </ul>
            <div className="mt-10">
              <CTAButton to="/demo" variant="ghost">
                Start with Growth
              </CTAButton>
            </div>
          </div>

          {/* Domination */}
          <div className="relative flex flex-col rounded-2xl border border-primary/40 bg-gradient-to-b from-[oklch(0.14_0.04_252)] to-[oklch(0.10_0.02_252)] p-8 glow-blue-soft md:p-10">
            <div className="absolute -top-3 left-8 chip-blue">Most popular</div>
            <div className="text-sm font-medium uppercase tracking-[0.16em] text-silver-dim">
              Flow Domination
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-display text-5xl font-semibold text-silver-bright">
                $549.99
              </span>
              <span className="text-silver-dim">/month</span>
            </div>
            <div className="mt-1 text-sm text-silver-dim">
              or $5,774.90 / year · save ~13%
            </div>
            <p className="mt-5 text-silver">
              For teams that want full operational automation — dispatching,
              urgency handling, reviews, and advanced workflows.
            </p>
            <ul className="mt-8 space-y-3">
              {features.map((f) => (
                <li key={f.f} className="flex items-start gap-3">
                  {f.d ? (
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  ) : (
                    <X className="mt-0.5 h-4 w-4 shrink-0 text-silver-dim" />
                  )}
                  <span className="text-sm text-silver">{f.f}</span>
                </li>
              ))}
            </ul>
            <div className="mt-10">
              <CTAButton to="/demo">Start with Domination</CTAButton>
            </div>
          </div>
        </div>
      </Section>

      <Section className="border-t border-white/[0.06]">
        <SectionHeader
          eyebrow="Other service categories"
          title="Pricing for our other services."
          description="Apex is structured into four distinct service lines. The plans above cover one of them. Here's how the others are scoped."
        />
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {[
            {
              t: "Website Development",
              p: "From $2,499",
              b: "Premium, hand-built marketing sites and full custom platforms. Tiered one-time projects.",
              href: "/services/website-development",
              cta: "See website packages",
            },
            {
              t: "Business Automation",
              p: "Custom quote",
              b: "Operational automations — quotes, intake, dispatch, invoicing, CRM & workflow builds. Scoped per engagement.",
              href: "/services/business-automation",
              cta: "Explore automation",
            },
            {
              t: "Consulting & Strategy",
              p: "Free 20-min intro",
              b: "Strategy sessions and implementation roadmaps. Paid engagements quoted after the intro call.",
              href: "/consultation",
              cta: "Book a consultation",
            },
          ].map((c) => (
            <div key={c.t} className="flex flex-col rounded-2xl surface-card p-7">
              <div className="text-xs font-semibold uppercase tracking-[0.16em] text-silver-dim">
                {c.t}
              </div>
              <div className="mt-3 font-display text-2xl font-semibold text-silver-bright">
                {c.p}
              </div>
              <p className="mt-3 flex-1 text-sm leading-relaxed text-silver-dim">
                {c.b}
              </p>
              <div className="mt-6">
                <CTAButton to={c.href} variant="ghost">
                  {c.cta}
                </CTAButton>
              </div>
            </div>
          ))}
        </div>
      </Section>


      <Section className="pb-32 border-t border-white/[0.06]">
        <div className="rounded-3xl border border-primary/20 bg-gradient-to-br from-[oklch(0.14_0.04_252)] to-[oklch(0.08_0.02_252)] p-10 text-center md:p-16">
          <h2 className="text-3xl font-semibold text-silver-bright md:text-4xl">
            Not sure which plan fits?
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-silver-dim">
            A 20-minute call is the fastest way to pick the right plan for
            your team's volume and workflow.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <CTAButton to="/consultation">Free consultation</CTAButton>
            <CTAButton to="/contact" variant="ghost">
              Ask a question
            </CTAButton>
          </div>
        </div>
      </Section>
    </>
  );
}
