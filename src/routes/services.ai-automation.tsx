import { createFileRoute } from "@tanstack/react-router";
import { Bot, Brain, MessageSquare, PhoneCall, ShieldCheck, Sparkles } from "lucide-react";
import { CTAButton, PageHero, Section, SectionHeader } from "@/components/site/Section";

export const Route = createFileRoute("/services/ai-automation")({
  head: () => ({
    meta: [
      { title: "AI Automation — Apex Flow Solutions" },
      {
        name: "description",
        content:
          "Premium AI automation systems for service businesses: phone agents, communication, lead qualification, and intelligent follow-up.",
      },
      { property: "og:title", content: "AI Automation — Apex Flow Solutions" },
      {
        property: "og:description",
        content:
          "Premium AI automation systems for service businesses — phone agents, communication, lead qualification, and intelligent follow-up.",
      },
      { property: "og:url", content: "/services/ai-automation" },
    ],
    links: [{ rel: "canonical", href: "/services/ai-automation" }],
  }),
  component: AIPage,
});

function AIPage() {
  return (
    <>
      <PageHero
        eyebrow="AI Automation"
        title={<>AI that actually moves your business forward — not a chatbot.</>}
        description="We design, train, and operate AI systems tuned to your business: your offers, your tone, your booking rules. The result is software that earns its keep — quietly, every hour of the day."
      >
        <div className="flex flex-wrap gap-3">
          <CTAButton to="/demo">See a demo</CTAButton>
          <CTAButton to="/consultation" variant="ghost">
            Free consultation
          </CTAButton>
        </div>
      </PageHero>

      <Section>
        <SectionHeader
          eyebrow="What we build"
          title="Four production-grade systems. One unified stack."
        />
        <div className="mt-12 grid gap-5 md:grid-cols-2">
          {[
            { icon: PhoneCall, t: "AI voice agents", b: "Answer missed calls in under 10 seconds with a natural-sounding agent trained on your services, hours, and pricing." },
            { icon: MessageSquare, t: "Conversational SMS", b: "Two-way text that qualifies leads, books appointments, and re-engages quotes that went cold." },
            { icon: Brain, t: "Lead qualification", b: "Intent scoring, urgency detection, and intelligent routing to the right technician or sales rep." },
            { icon: Bot, t: "Follow-up automation", b: "Multi-touch sequences across SMS, email, and voice that recover the 40% of leads your team never followed up with." },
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

      <Section className="border-t border-white/[0.06]">
        <div className="grid gap-12 lg:grid-cols-2">
          <SectionHeader
            eyebrow="Built responsibly"
            title="Production AI, governed like production software."
            description="Every Apex AI system ships with conversation logs, escalation paths to a human, prompt versioning, and strict guardrails around what the agent can and can't promise."
          />
          <ul className="grid gap-4">
            {[
              { icon: ShieldCheck, t: "Human-in-the-loop", b: "Every conversation can be reviewed, replayed, and overridden by your team." },
              { icon: Sparkles, t: "Brand-tuned", b: "Trained on your tone, your offers, your booking rules — never generic." },
              { icon: Bot, t: "Hand-off ready", b: "When a customer needs a person, the AI hands off seamlessly with full context." },
            ].map((b) => (
              <li key={b.t} className="flex gap-4 rounded-xl border border-white/[0.06] bg-white/[0.02] p-5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/12 text-primary">
                  <b.icon className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-semibold text-silver-bright">{b.t}</div>
                  <div className="mt-1 text-sm text-silver-dim">{b.b}</div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </Section>

      <Section className="pb-32">
        <div className="rounded-3xl border border-primary/20 bg-gradient-to-br from-[oklch(0.14_0.04_252)] to-[oklch(0.08_0.02_252)] p-10 text-center md:p-16">
          <h2 className="text-3xl font-semibold text-silver-bright md:text-4xl">
            Hear it work on your number.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-silver-dim">
            Book a demo and we'll spin up a working AI agent for your business
            on a live call — no commitment, no slide deck.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <CTAButton to="/demo">Book a demo</CTAButton>
            <CTAButton to="/pricing" variant="ghost">
              See pricing
            </CTAButton>
          </div>
        </div>
      </Section>
    </>
  );
}
