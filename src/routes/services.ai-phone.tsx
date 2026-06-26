import { createFileRoute } from "@tanstack/react-router";
import { PhoneCall, Mic, Clock, ListChecks } from "lucide-react";
import { CTAButton, PageHero, Section, SectionHeader } from "@/components/site/Section";

export const Route = createFileRoute("/services/ai-phone")({
  head: () => ({
    meta: [
      { title: "AI Phone Automation — Apex Flow Solutions" },
      {
        name: "description",
        content:
          "Never miss another call. A natural-sounding AI agent answers in under 10 seconds, qualifies the lead, and books the appointment 24/7.",
      },
      { property: "og:title", content: "AI Phone Automation — Apex Flow Solutions" },
      { property: "og:description", content: "AI voice agents that answer 24/7, qualify, and book." },
      { property: "og:url", content: "/services/ai-phone" },
    ],
    links: [{ rel: "canonical", href: "/services/ai-phone" }],
  }),
  component: Page,
});

function Page() {
  return (
    <>
      <PageHero
        eyebrow="AI Phone Automation"
        title={<>An AI agent that never misses a call — and sounds nothing like one.</>}
        description="Trained on your business, your hours, your offers. Answers in seconds, qualifies the lead, books the appointment, and hands off to a human when it matters."
      >
        <CTAButton to="/demo">Hear a live demo</CTAButton>
      </PageHero>
      <Section>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: PhoneCall, t: "24/7 answering", b: "Every call captured — nights, weekends, holidays." },
            { icon: Mic, t: "Natural voice", b: "Tuned to your brand. Customers don't realize it's AI." },
            { icon: Clock, t: "9-second response", b: "Faster than any team can pick up." },
            { icon: ListChecks, t: "Smart qualification", b: "Routes urgent jobs to the right person, instantly." },
          ].map((f) => (
            <div key={f.t} className="rounded-2xl surface-card p-6">
              <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-primary/12 text-primary"><f.icon className="h-5 w-5" /></div>
              <div className="font-semibold text-silver-bright">{f.t}</div>
              <p className="mt-1 text-sm text-silver-dim">{f.b}</p>
            </div>
          ))}
        </div>
      </Section>
      <Section className="pb-32">
        <div className="rounded-3xl border border-primary/20 bg-gradient-to-br from-[oklch(0.14_0.04_252)] to-[oklch(0.08_0.02_252)] p-10 text-center md:p-16">
          <h2 className="text-3xl font-semibold text-silver-bright md:text-4xl">Ready to never miss another call?</h2>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <CTAButton to="/demo">Book a demo</CTAButton>
            <CTAButton to="/pricing" variant="ghost">See pricing</CTAButton>
          </div>
        </div>
      </Section>
    </>
  );
}
