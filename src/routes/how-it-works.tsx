import { createFileRoute } from "@tanstack/react-router";
import { PageHero, Section, CTAButton } from "@/components/site/Section";
import { Compass, Map, FileSignature, Wrench, Rocket, TrendingUp } from "lucide-react";

export const Route = createFileRoute("/how-it-works")({
  head: () => ({
    meta: [
      { title: "How Apex Works — Discovery to Launch in Weeks, Not Quarters" },
      { name: "description", content: "The six-stage Apex process: Discovery, Roadmap, Agreement, Build, Launch, and Continuous Improvement. Predictable timelines, transparent pricing, and every milestone visible in your portal." },
      { property: "og:title", content: "How Apex Works — Discovery to Launch" },
      { property: "og:description", content: "A predictable, instrumented delivery cadence with no black boxes — six stages from first conversation to long-term partnership." },
      { property: "og:url", content: "/how-it-works" },
    ],
    links: [{ rel: "canonical", href: "/how-it-works" }],
  }),
  component: Page,
});

const stages = [
  { icon: Compass, title: "Discovery", body: "We learn your organization — goals, challenges, people, and the systems already in place. Discovery is always the first step.", anchor: "Every relationship begins here." },
  { icon: Map, title: "Roadmap", body: "A personalized roadmap of recommendations, sequenced by impact. You see exactly what we'd improve and why.", anchor: "Clarity before commitment." },
  { icon: FileSignature, title: "Agreement", body: "A simple, written agreement — scope, expectations, timeline, and pricing. Digitally signed, fully reversible.", anchor: "Transparent from day one." },
  { icon: Wrench, title: "Build", body: "We build to software-company standards. You track milestones, documents, and progress live inside your portal.", anchor: "Built to last, not to bill." },
  { icon: Rocket, title: "Launch", body: "We launch carefully. Every system is documented, monitored, and verified before it goes live.", anchor: "Calm, professional launches." },
  { icon: TrendingUp, title: "Continuous Improvement", body: "Apex is a long-term partner. We refine, extend, and improve your systems as your organization evolves.", anchor: "The partnership continues." },
];

function Page() {
  return (
    <>
      <PageHero
        eyebrow="How It Works"
        title={<>Discovery to launched platform — in weeks, not quarters.</>}
        description="Six stages engineered so your organization always knows what's next, what it costs, and what it produces. No black boxes. No surprises. Every milestone visible in your portal in real time."
      >
        <CTAButton to="/consultation">Start Discovery</CTAButton>
      </PageHero>

      <Section>
        <ol className="space-y-6">
          {stages.map((s, i) => (
            <li key={s.title} className="relative rounded-3xl surface-card p-7 md:p-10">
              <div className="grid gap-6 md:grid-cols-[auto_1fr] md:items-start">
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10 text-primary">
                    <s.icon className="h-6 w-6" />
                  </div>
                  <div className="text-xs uppercase tracking-[0.18em] text-silver-dim md:hidden">Stage {i + 1}</div>
                </div>
                <div>
                  <div className="hidden text-xs uppercase tracking-[0.18em] text-silver-dim md:block">Stage {i + 1}</div>
                  <h2 className="mt-1 font-display text-2xl font-semibold text-silver-bright md:text-3xl">{s.title}</h2>
                  <p className="mt-3 text-pretty text-silver-dim md:text-lg">{s.body}</p>
                  <p className="mt-3 text-sm font-medium text-primary">{s.anchor}</p>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </Section>

      <Section className="border-t border-white/[0.06]">
        <div className="mx-auto max-w-4xl grid gap-5 md:grid-cols-2">
          <div className="rounded-2xl surface-card p-7">
            <div className="text-xs uppercase tracking-[0.14em] text-silver-dim">What you can expect</div>
            <ul className="mt-3 space-y-2 text-sm text-silver-dim">
              <li>• A written roadmap before any agreement is signed.</li>
              <li>• Fixed, itemized pricing scoped during Discovery — not by the hour.</li>
              <li>• A live portal showing every milestone, document, and decision.</li>
              <li>• Direct access to the person building your systems.</li>
              <li>• Your data, credentials, and configuration owned by you from day one.</li>
            </ul>
          </div>
          <div className="rounded-2xl surface-card p-7">
            <div className="text-xs uppercase tracking-[0.14em] text-silver-dim">What you won't experience</div>
            <ul className="mt-3 space-y-2 text-sm text-silver-dim">
              <li>• Automated sales sequences or high-pressure follow-up.</li>
              <li>• Surprise invoices or scope creep between reviews.</li>
              <li>• Long-term lock-in contracts or exit fees.</li>
              <li>• A hand-off to a stranger after the sale.</li>
              <li>• Your data used to train public AI models or resold to anyone.</li>
            </ul>
          </div>
        </div>
      </Section>

      <Section className="border-t border-white/[0.06]">
        <div className="mx-auto max-w-2xl rounded-3xl border border-primary/20 bg-gradient-to-br from-[oklch(0.14_0.04_252)] to-[oklch(0.08_0.02_252)] p-10 text-center md:p-14">
          <h2 className="text-3xl font-semibold text-silver-bright md:text-4xl">Ready to begin?</h2>
          <p className="mx-auto mt-4 max-w-md text-silver-dim">Discovery is free, low-pressure, and where every Apex partnership starts. You'll leave with a written roadmap — whether or not you work with us next.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <CTAButton to="/consultation">Start Discovery</CTAButton>
            <CTAButton to="/capabilities" variant="ghost">Explore Capabilities</CTAButton>
          </div>
        </div>
      </Section>
    </>
  );
}
