import { createFileRoute } from "@tanstack/react-router";
import { Check, X, Users, Target, Clock, TrendingUp, HelpCircle } from "lucide-react";
import { CTAButton, PageHero, Section, SectionHeader } from "@/components/site/Section";

export const Route = createFileRoute("/pricing")({
  head: () => ({
    meta: [
      { title: "Pricing — Apex Flow Solutions" },
      {
        name: "description",
        content:
          "Flow Growth, Flow Domination, and Flow Infinity. Premium AI phone automation packages, plus website, automation, and consulting investment tiers.",
      },
      { property: "og:title", content: "Pricing — Apex Flow Solutions" },
      {
        property: "og:description",
        content:
          "Three AI phone automation tiers plus website, automation, and consulting investments.",
      },
      { property: "og:url", content: "/pricing" },
    ],
    links: [{ rel: "canonical", href: "/pricing" }],
  }),
  component: PricingPage,
});

type Plan = {
  name: string;
  price: string;
  cadence: string;
  yearly?: string;
  tagline: string;
  forWho: string;
  problems: string[];
  outcome: string;
  implementation: string;
  size: string;
  ideal: string;
  features: { label: string; included: boolean }[];
  cta: { label: string; to: string };
  featured?: boolean;
  faqs: { q: string; a: string }[];
};

const sharedFeatures = [
  "Missed-call text back",
  "AI lead qualification",
  "Appointment scheduling",
  "CRM pipeline setup",
  "Automated follow-up",
  "Customer communication system",
  "Technician / team routing",
  "Urgency prioritization",
  "Dispatch notifications",
  "Advanced automations",
  "Automated review requests",
  "Enhanced follow-up sequences",
  "Multi-location orchestration",
  "Custom integrations & API access",
  "Dedicated implementation lead",
  "Quarterly strategy reviews",
];

const plans: Plan[] = [
  {
    name: "Flow Growth",
    price: "$349.99",
    cadence: "/month",
    yearly: "$3,674.90 / year · save ~13%",
    tagline: "Stop losing leads to voicemail.",
    forWho:
      "Owner-operators and small teams that miss calls during jobs and need an instant safety net.",
    problems: [
      "Missed calls go to voicemail and never call back",
      "Leads cool off before anyone can follow up",
      "Owner is the only one capturing inbound",
    ],
    outcome:
      "Every call captured, qualified, and routed in under 10 seconds — without hiring.",
    implementation: "Live in 5–7 business days. White-glove setup.",
    size: "1–10 employees",
    ideal: "Single-location service businesses doing 20–100 calls / week.",
    features: sharedFeatures.slice(0, 6).map((f) => ({ label: f, included: true })).concat(
      sharedFeatures.slice(6).map((f) => ({ label: f, included: false }))
    ),
    cta: { label: "Start with Growth", to: "/demo" },
    faqs: [
      { q: "How quickly does it pay for itself?", a: "Most teams recover the monthly cost within the first 2–3 captured jobs." },
      { q: "Do I need to switch phone providers?", a: "No. We layer on top of your existing number." },
    ],
  },
  {
    name: "Flow Domination",
    price: "$549.99",
    cadence: "/month",
    yearly: "$5,774.90 / year · save ~13%",
    tagline: "Full operational automation.",
    forWho:
      "Growing teams that need dispatching, urgency handling, and review velocity — not just call capture.",
    problems: [
      "Calls answered but jobs still routed by hand",
      "Urgent leads buried in the queue",
      "Reviews requested inconsistently",
      "Follow-up depends on someone remembering",
    ],
    outcome:
      "End-to-end automation: captured → qualified → dispatched → followed up → reviewed.",
    implementation: "Live in 7–10 business days. Includes workflow build.",
    size: "5–30 employees",
    ideal: "Multi-tech service teams scaling past the owner-operator stage.",
    features: sharedFeatures
      .slice(0, 12)
      .map((f) => ({ label: f, included: true }))
      .concat(sharedFeatures.slice(12).map((f) => ({ label: f, included: false }))),
    cta: { label: "Start with Domination", to: "/demo" },
    featured: true,
    faqs: [
      { q: "Can we route urgent calls differently?", a: "Yes — urgency rules and dispatch logic are built into your workflow." },
      { q: "Will it integrate with our CRM?", a: "Yes. We support most modern service CRMs out of the box." },
    ],
  },
  {
    name: "Flow Infinity",
    price: "Custom",
    cadence: "tailored to scale",
    tagline: "Enterprise-grade automation, multi-location, white-glove.",
    forWho:
      "Established operators with multiple locations, large teams, or custom integration needs.",
    problems: [
      "Fragmented systems across locations",
      "No single source of truth for ops & revenue",
      "Need bespoke integrations and SLAs",
    ],
    outcome:
      "A unified, dedicated automation platform — engineered around your exact operation.",
    implementation: "Scoped engagement, typically 3–6 weeks.",
    size: "30+ employees, multi-location",
    ideal: "Regional and multi-state service brands ready to consolidate.",
    features: sharedFeatures.map((f) => ({ label: f, included: true })),
    cta: { label: "Talk to us", to: "/consultation" },
    faqs: [
      { q: "Do you sign SLAs?", a: "Yes. Infinity engagements include uptime and support SLAs." },
      { q: "Can you build proprietary integrations?", a: "Yes — custom APIs and bespoke automations are included." },
    ],
  },
];

const otherInvestments = [
  {
    t: "Website Development",
    p: "From $2,499",
    sub: "one-time project",
    forWho: "Businesses whose website actively costs them deals.",
    outcome: "A premium, conversion-engineered site that pulls its weight.",
    impl: "2–6 weeks depending on tier.",
    href: "/services/website-development",
    cta: "See website packages",
  },
  {
    t: "Business Automation",
    p: "Custom quote",
    sub: "scoped per engagement",
    forWho: "Teams losing hours to repetitive ops.",
    outcome: "Quotes, intake, dispatch, invoicing — running themselves.",
    impl: "Typically 2–4 weeks per workflow.",
    href: "/services/business-automation",
    cta: "Explore automation",
  },
  {
    t: "Consulting & Strategy",
    p: "Free 20-min intro",
    sub: "paid engagements quoted after",
    forWho: "Operators who need a plan before they need a system.",
    outcome: "A prioritized roadmap and ROI projection.",
    impl: "Same week.",
    href: "/consultation",
    cta: "Book a consultation",
  },
];

function PricingPage() {
  return (
    <>
      <PageHero
        eyebrow="Pricing"
        title={<>Investments, not subscriptions.</>}
        description="Each Apex package is engineered to compound. Pick the plan that matches the operation you're running today — and the one you're scaling toward."
      >
        <div className="mt-6 flex flex-wrap gap-3 text-xs">
          <span className="chip-blue">3 AI Phone tiers</span>
          <span className="chip">Website · Automation · Consulting priced below</span>
        </div>
      </PageHero>

      {/* TIER CARDS */}
      <Section>
        <div className="grid items-stretch gap-6 lg:grid-cols-3">
          {plans.map((p) => (
            <div
              key={p.name}
              className={`relative flex flex-col rounded-2xl p-8 md:p-9 ${
                p.featured
                  ? "border border-primary/40 bg-gradient-to-b from-[oklch(0.14_0.04_252)] to-[oklch(0.10_0.02_252)] glow-blue-soft"
                  : "surface-card"
              }`}
            >
              {p.featured && (
                <div className="absolute -top-3 left-8 chip-blue">Most popular</div>
              )}
              <div className="text-sm font-medium uppercase tracking-[0.16em] text-silver-dim">
                {p.name}
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="font-display text-4xl font-semibold text-silver-bright lg:text-5xl">
                  {p.price}
                </span>
                <span className="text-silver-dim">{p.cadence}</span>
              </div>
              {p.yearly && (
                <div className="mt-1 text-sm text-silver-dim">{p.yearly}</div>
              )}
              <p className="mt-5 text-silver">{p.tagline}</p>
              <ul className="mt-7 space-y-2.5">
                {p.features.map((f) => (
                  <li key={f.label} className="flex items-start gap-3">
                    {f.included ? (
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    ) : (
                      <X className="mt-0.5 h-4 w-4 shrink-0 text-silver-dim/50" />
                    )}
                    <span
                      className={`text-sm ${
                        f.included ? "text-silver" : "text-silver-dim/60"
                      }`}
                    >
                      {f.label}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-10">
                <CTAButton to={p.cta.to} variant={p.featured ? "primary" : "ghost"}>
                  {p.cta.label}
                </CTAButton>
              </div>
            </div>
          ))}
        </div>
      </Section>

      {/* DETAILED PER-PLAN BLOCKS */}
      {plans.map((p, idx) => (
        <Section
          key={`detail-${p.name}`}
          className={idx === 0 ? "border-t border-white/[0.06]" : "border-t border-white/[0.06]"}
        >
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="text-xs font-mono uppercase tracking-[0.18em] text-primary/80">
                {p.name}
              </div>
              <h2 className="mt-2 font-display text-3xl font-semibold text-silver-bright md:text-4xl">
                {p.tagline}
              </h2>
            </div>
            <CTAButton to={p.cta.to} variant={p.featured ? "primary" : "ghost"}>
              {p.cta.label}
            </CTAButton>
          </div>

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            <DetailCard icon={<Users className="h-4 w-4" />} label="Who it's for" body={p.forWho} />
            <DetailCard
              icon={<Target className="h-4 w-4" />}
              label="Problems solved"
              list={p.problems}
            />
            <DetailCard
              icon={<TrendingUp className="h-4 w-4" />}
              label="Expected outcome"
              body={p.outcome}
            />
            <DetailCard
              icon={<Clock className="h-4 w-4" />}
              label="Implementation"
              body={p.implementation}
            />
            <DetailCard
              icon={<Users className="h-4 w-4" />}
              label="Recommended size"
              body={p.size}
            />
            <DetailCard
              icon={<Target className="h-4 w-4" />}
              label="Ideal customer"
              body={p.ideal}
            />
          </div>

          {p.faqs.length > 0 && (
            <div className="mt-10 grid gap-4 md:grid-cols-2">
              {p.faqs.map((f) => (
                <div
                  key={f.q}
                  className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-5"
                >
                  <div className="flex items-start gap-3">
                    <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <div>
                      <div className="text-sm font-semibold text-silver-bright">
                        {f.q}
                      </div>
                      <p className="mt-1.5 text-sm text-silver-dim">{f.a}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Section>
      ))}

      {/* COMPARISON */}
      <Section className="border-t border-white/[0.06]">
        <SectionHeader
          eyebrow="Plan comparison"
          title="Side-by-side."
          description="Every feature, every tier."
        />
        <div className="mt-10 overflow-x-auto rounded-2xl border border-white/[0.06] bg-white/[0.02]">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-white/[0.06]">
                <th className="px-5 py-4 text-left font-semibold text-silver-bright">
                  Feature
                </th>
                {plans.map((p) => (
                  <th
                    key={p.name}
                    className="px-5 py-4 text-left font-semibold text-silver-bright"
                  >
                    {p.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sharedFeatures.map((feat, i) => (
                <tr
                  key={feat}
                  className={i % 2 === 0 ? "bg-white/[0.015]" : ""}
                >
                  <td className="px-5 py-3 text-silver">{feat}</td>
                  {plans.map((p) => {
                    const has = p.features.find((f) => f.label === feat)?.included;
                    return (
                      <td key={p.name + feat} className="px-5 py-3">
                        {has ? (
                          <Check className="h-4 w-4 text-primary" />
                        ) : (
                          <X className="h-4 w-4 text-silver-dim/50" />
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      {/* OTHER INVESTMENT CATEGORIES */}
      <Section className="border-t border-white/[0.06]">
        <SectionHeader
          eyebrow="Other investments"
          title="Apex isn't only AI phone."
          description="Website Development, Business Automation, and Consulting are scoped and priced separately."
        />
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {otherInvestments.map((c) => (
            <div key={c.t} className="flex flex-col rounded-2xl surface-card surface-card-hover p-7">
              <div className="text-xs font-semibold uppercase tracking-[0.16em] text-silver-dim">
                {c.t}
              </div>
              <div className="mt-3 font-display text-2xl font-semibold text-silver-bright">
                {c.p}
              </div>
              <div className="text-xs text-silver-dim">{c.sub}</div>
              <dl className="mt-5 space-y-3 text-sm">
                <div>
                  <dt className="text-xs uppercase tracking-[0.14em] text-silver-dim">Who</dt>
                  <dd className="mt-1 text-silver">{c.forWho}</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-[0.14em] text-silver-dim">Outcome</dt>
                  <dd className="mt-1 text-silver">{c.outcome}</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-[0.14em] text-silver-dim">Timeline</dt>
                  <dd className="mt-1 text-silver">{c.impl}</dd>
                </div>
              </dl>
              <div className="mt-6 flex-1" />
              <CTAButton to={c.href} variant="ghost">
                {c.cta}
              </CTAButton>
            </div>
          ))}
        </div>
      </Section>

      <Section className="pb-32 border-t border-white/[0.06]">
        <div className="rounded-3xl border border-primary/20 bg-gradient-to-br from-[oklch(0.14_0.04_252)] to-[oklch(0.08_0.02_252)] p-10 text-center md:p-16">
          <h2 className="text-3xl font-semibold text-silver-bright md:text-4xl">
            Not sure which pillar fits?
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-silver-dim">
            Discovery places your organization at the right pillar and surfaces capability-level pricing tailored to you.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <CTAButton to="/consultation">Start Discovery</CTAButton>
            <CTAButton to="/flow-pillars" variant="ghost">
              See Flow Pillars
            </CTAButton>
          </div>
        </div>
      </Section>
    </>
  );
}

function DetailCard({
  icon,
  label,
  body,
  list,
}: {
  icon: React.ReactNode;
  label: string;
  body?: string;
  list?: string[];
}) {
  return (
    <div className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-5">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-silver-dim">
        <span className="text-primary">{icon}</span>
        {label}
      </div>
      {body && <p className="mt-3 text-sm text-silver">{body}</p>}
      {list && (
        <ul className="mt-3 space-y-1.5">
          {list.map((l) => (
            <li key={l} className="flex items-start gap-2 text-sm text-silver">
              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-primary" />
              {l}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
