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
      { property: "og:url", content: "https://www.apexflowsolutions.org/how-it-works" },
      { property: "og:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
      { name: "twitter:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
    ],
    links: [{ rel: "canonical", href: "https://www.apexflowsolutions.org/how-it-works" }],
  }),
  component: Page,
});

const stages = [
  {
    icon: Compass,
    title: "Discovery",
    body: "Within one business day of your request, we schedule a 20–45 minute working call — video or phone, your choice. We walk through your goals, the tools you already use (CRM, phone, scheduler, website, accounting, productivity suite), where the handoffs break, and who on your team touches each system. No slides, no sales script, and no obligation. You leave the call with a clear diagnosis, whether or not you continue.",
    anchor: "Every relationship begins here.",
  },
  {
    icon: Map,
    title: "Roadmap",
    body: "Within a few business days of Discovery, you receive a written roadmap: which modules to build first, which existing tools stay integrated, which get migrated and retired, a realistic timeline, and a fixed, itemized price. Nothing is scheduled, billed, or auto-renewed — the roadmap is yours to keep, share, or act on with anyone.",
    anchor: "Clarity before commitment.",
  },
  {
    icon: FileSignature,
    title: "Agreement",
    body: "When you're ready, a plain-English agreement covers scope, milestones, pricing, response-time commitments, data ownership, and how you can leave. Digitally signed. Monthly plans stay month-to-month; annual plans save roughly 13% and remain cancellable per our terms. You keep your data, credentials, and configuration either way.",
    anchor: "Transparent from day one.",
  },
  {
    icon: Wrench,
    title: "Build",
    body: "Kickoff happens within about a week of signing. Your portal goes live on day one with every milestone, document, decision, and integration status visible in real time. We migrate data from legacy systems in parallel — your old tools keep running until the replacements are proven. Integrations to systems that stay (Microsoft 365, your ERP, accounting, existing CRM) are configured, tested, and monitored. AI voice and messaging are trained on your language, your call flows, and your rules; you review and approve every script, voice, and automation before it touches a real customer. Expect a weekly async update from your implementation lead and a live checkpoint on the cadence you choose.",
    anchor: "Built to last, not to bill.",
  },
  {
    icon: Rocket,
    title: "Launch",
    body: "Before cutover we run the new stack alongside the old one so nothing goes dark. Your team gets role-based training — recorded sessions plus a written playbook — and a runbook for the first 30 days. On launch day, monitoring, backups, and disaster recovery are in place and your implementation lead is on call. First results (captured leads, booked appointments, response times, missed-call recovery) start showing up in your executive dashboard within the first weeks; the exact numbers depend on your call volume, market, and starting point, and we'll tell you what a realistic baseline looks like during Discovery.",
    anchor: "Calm, professional launches.",
  },
  {
    icon: TrendingUp,
    title: "Continuous Improvement",
    body: "After launch, you keep a direct line to your implementation lead — not a ticket queue — with response-time commitments in writing. Quarterly reviews tune AI, workflows, integrations, and reporting against the outcomes you told us mattered. New modules can be added on your timeline without restarting the relationship, and every improvement is versioned and reversible.",
    anchor: "The partnership continues.",
  },
];

function Page() {
  return (
    <>
      <PageHero
        eyebrow="How It Works"
        title={<>Discovery to launched platform — in weeks, not quarters.</>}
        description="Here is exactly what happens after you click Get Started: a real person replies within one business day, we scope a written roadmap before you're asked to sign anything, and every milestone from kickoff to launch is visible in your portal in real time. No auto-billing, no black boxes, no surprises."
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
