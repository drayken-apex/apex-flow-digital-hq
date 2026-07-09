import { createFileRoute } from "@tanstack/react-router";
import {
  Crown,
  Zap,
  Bot,
  Calendar,
  HandshakeIcon,
  LifeBuoy,
  Layers,
  Award,
} from "lucide-react";
import { CTAButton, PageHero, Section, SectionHeader } from "@/components/site/Section";

export const Route = createFileRoute("/why-apex")({
  head: () => ({
    meta: [
      { title: "Why Apex — Apex Flow Solutions" },
      {
        name: "description",
        content:
          "Why Apex. Why modernize. Why AI. Why now. The executive case for choosing Apex as your long-term technology partner.",
      },
      { property: "og:title", content: "Why Apex — Apex Flow Solutions" },
      {
        property: "og:description",
        content:
          "An executive-level answer to the question every serious operator asks before signing.",
      },
      { property: "og:url", content: "https://www.apexflowsolutions.org/why-apex" },
      { property: "og:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
      { name: "twitter:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
    ],
    links: [{ rel: "canonical", href: "https://www.apexflowsolutions.org/why-apex" }],
  }),
  component: WhyApexPage,
});

const questions = [
  {
    icon: Crown,
    q: "Why Apex?",
    a: "Because the alternative is assembling and maintaining the stack yourself — a website vendor, a CRM, an AI voice tool, an automation consultant, a scheduler, a phone system, and the integrations between them. Apex is one connected platform under one accountable team, engineered to the standards a serious organization would apply if it had a software company on staff. Owner-operated accountability, no agency markup, and no vendors pointing fingers at each other when something breaks.",
  },
  {
    icon: Zap,
    q: "Why modernize now?",
    a: "Speed-to-lead has become the single biggest revenue lever in service. Operators on legacy phone, scheduling, and CRM stacks are losing 20–40% of new-customer revenue to faster competitors. The longer you wait, the more compounded the loss.",
  },
  {
    icon: Bot,
    q: "Why AI?",
    a: "Not because it's trendy — because it's the only way to answer every call, qualify every lead, and follow up on every quote without scaling headcount. AI is the leverage layer that lets a small team operate like a large one.",
  },
  {
    icon: Calendar,
    q: "Why now?",
    a: "AI voice is finally indistinguishable from a great human receptionist. The window where competitors haven't deployed it yet is short — early adopters are compounding a measurable advantage every month.",
  },
  {
    icon: HandshakeIcon,
    q: "What happens after I sign?",
    a: "Within 48 hours: kickoff call, access to your Apex Workspace, and a written implementation plan. Within a week: your first systems are live and capturing leads. You have a single point of contact from day one.",
  },
  {
    icon: Layers,
    q: "How does implementation work?",
    a: "White-glove. We do the setup, the integrations, the training, and the tuning. You review, approve, and watch it come online. No DIY dashboards, no 'platform' you have to learn.",
  },
  {
    icon: LifeBuoy,
    q: "How is support handled?",
    a: "Direct line to your implementation lead. Quarterly strategy reviews. Continuous tuning of your AI, workflows, and conversion path — included, not billed by the hour.",
  },
  {
    icon: Award,
    q: "Why Apex instead of hiring multiple vendors?",
    a: "Most operators stitch together a website agency, an AI voice vendor, an automation consultant, and a CRM admin — four contracts, four invoices, four roadmaps. Apex unifies all of it under one partner, one strategy, and one accountable team.",
  },
];

function WhyApexPage() {
  return (
    <>
      <PageHero
        eyebrow="Why Apex"
        title={<>The executive case for choosing Apex.</>}
        description="Eight questions every serious operator asks before signing — answered directly, in plain language."
      >
        <div className="flex flex-wrap gap-3">
          <CTAButton to="/consultation">Book a consultation</CTAButton>
          <CTAButton to="/compare" variant="ghost">
            Apex vs traditional
          </CTAButton>
        </div>
      </PageHero>

      <Section>
        <div className="grid gap-5 md:grid-cols-2">
          {questions.map((q, i) => (
            <div
              key={q.q}
              className="group relative overflow-hidden rounded-2xl surface-card surface-card-hover p-7 md:p-8"
            >
              <div className="flex items-start gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-primary/30 bg-primary/10 text-primary">
                  <q.icon className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-mono text-xs uppercase tracking-[0.16em] text-primary/70">
                    Question {String(i + 1).padStart(2, "0")}
                  </div>
                  <h3 className="mt-2 font-display text-2xl font-semibold text-silver-bright">
                    {q.q}
                  </h3>
                  <p className="mt-3 text-pretty leading-relaxed text-silver-dim">
                    {q.a}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section className="border-t border-white/[0.06]">
        <SectionHeader
          eyebrow="Long-term partnership"
          title="Apex isn't a vendor. We're the technology team you didn't have to hire."
          description="Every engagement is built around the assumption that we'll still be working together in three years. That changes how we design, how we document, and how we support you."
        />
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              t: "Owned outcomes",
              b: "We're accountable to the metrics that matter — booked appointments, captured revenue, retained customers.",
            },
            {
              t: "Reversible by design",
              b: "Every system we build is documented and portable. If we ever don't fit, you keep the work.",
            },
            {
              t: "Continuous improvement",
              b: "Quarterly tuning is included. Your platform gets sharper every quarter — not staler.",
            },
            {
              t: "One contract, one team",
              b: "Website, AI, automation, CRM, scheduling — under one roof, on one roadmap.",
            },
            {
              t: "U.S.-operated, registered LLC",
              b: "Real legal entity, real contracts, real support escalation paths.",
            },
            {
              t: "Premium without the markup",
              b: "Software-company engineering at a price built for organizations of every size — not just Fortune 500 budgets.",
            },
          ].map((b) => (
            <div
              key={b.t}
              className="rounded-2xl surface-card surface-card-hover p-6"
            >
              <div className="font-display text-lg font-semibold text-silver-bright">
                {b.t}
              </div>
              <p className="mt-2 text-sm leading-relaxed text-silver-dim">{b.b}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section className="pb-32 border-t border-white/[0.06]">
        <div className="rounded-3xl border border-primary/20 bg-gradient-to-br from-[oklch(0.14_0.04_252)] to-[oklch(0.08_0.02_252)] p-10 text-center md:p-16">
          <h2 className="text-3xl font-semibold text-silver-bright md:text-4xl">
            Decide on a 20-minute call.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-silver-dim">
            Bring your hardest questions. We'll bring direct answers and a clear next step.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <CTAButton to="/consultation">Book consultation</CTAButton>
            <CTAButton to="/contact" variant="ghost">
              Send us a message
            </CTAButton>
          </div>
        </div>
      </Section>
    </>
  );
}
