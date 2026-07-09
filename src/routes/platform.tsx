import { createFileRoute } from "@tanstack/react-router";
import { PageHero, Section, SectionHeader, CTAButton } from "@/components/site/Section";
import {
  Globe, MousePointerClick, Database, Bot, CalendarCheck2,
  Workflow, BarChart3, Brain, LayoutDashboard, Layers, ArrowDown,
} from "lucide-react";

export const Route = createFileRoute("/platform")({
  head: () => ({
    meta: [
      { title: "The Apex Ecosystem — AI Operations Platform for Organizations" },
      { name: "description", content: "See how every Apex capability connects — website, lead capture, CRM, AI receptionist, scheduling, automation, analytics, decision support, and executive dashboard on one AI-powered operations platform." },
      { property: "og:title", content: "The Apex Ecosystem — One Connected Operating Platform" },
      { property: "og:description", content: "One AI-powered operations platform. Every module shares the same architecture, identity, and data — so every signal flows from first click to executive insight." },
      { property: "og:url", content: "https://www.apexflowsolutions.org/platform" },
      { property: "og:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
      { name: "twitter:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
    ],
    links: [{ rel: "canonical", href: "https://www.apexflowsolutions.org/platform" }],
  }),
  component: Page,
});

const flow = [
  { icon: Globe, title: "Website", body: "The front door — engineered to convert and instrumented end to end." },
  { icon: MousePointerClick, title: "Lead Capture", body: "Every visitor, form, and signal lands in one unified pipeline." },
  { icon: Database, title: "CRM", body: "One source of truth for contacts, organizations, projects, and revenue." },
  { icon: Bot, title: "AI Receptionist", body: "Answers every call, qualifies every lead, escalates when it matters." },
  { icon: CalendarCheck2, title: "Scheduling", body: "Bookings, routing, and reminders — wired into the CRM and your team." },
  { icon: Workflow, title: "Automation", body: "Intake, dispatch, follow-up, invoicing — running in the background." },
  { icon: BarChart3, title: "Analytics", body: "Every event, every metric, every layer — collected and modeled." },
  { icon: Brain, title: "Decision Support", body: "AI assistants trained on your data surface what matters next." },
  { icon: LayoutDashboard, title: "Executive Dashboard", body: "Leadership sees the platform's full pulse — in real time." },
  { icon: Layers, title: "The Apex Platform", body: "Every capability above, unified into one connected operating system that compounds over time." },
];

function Page() {
  return (
    <>
      <PageHero
        eyebrow="The Apex Ecosystem"
        title={<>One connected operating platform.</>}
        description="Each Apex capability is a module on the same architecture, sharing the same data, identity, and automation layer. The result: every signal flows from the first website visit to the executive dashboard — and back into the next automated decision."
      >
        <div className="flex flex-wrap gap-3">
          <CTAButton to="/contact">Build Your Platform</CTAButton>
          <CTAButton to="/capabilities" variant="ghost">Explore Capabilities</CTAButton>
        </div>
      </PageHero>

      {/* Flow diagram */}
      <Section>
        <SectionHeader
          eyebrow="The flow"
          title="From first click to executive insight — on one platform."
          description="Every step inherits context from the last. No exports. No syncs. No stitching."
        />
        <div className="mt-14 mx-auto max-w-3xl">
          {flow.map((step, i) => {
            const last = i === flow.length - 1;
            const highlight = last;
            return (
              <div key={step.title} className="relative">
                <div
                  className={`group relative overflow-hidden rounded-2xl border p-6 transition-all hover:-translate-y-0.5 ${
                    highlight
                      ? "border-primary/40 bg-gradient-to-br from-[oklch(0.14_0.04_252)] to-[oklch(0.08_0.02_252)]"
                      : "surface-card surface-card-hover"
                  }`}
                  style={{ animationDelay: `${i * 40}ms` }}
                >
                  {highlight && (
                    <div aria-hidden className="absolute -right-24 -top-24 h-56 w-56 rounded-full bg-primary/20 blur-3xl" />
                  )}
                  <div className="relative flex items-start gap-5">
                    <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border ${highlight ? "border-primary/40 bg-primary/15 text-primary" : "border-primary/30 bg-primary/10 text-primary"}`}>
                      <step.icon className="h-6 w-6" />
                    </div>
                    <div className="flex-1">
                      <div className="font-mono text-xs uppercase tracking-[0.16em] text-primary/70">
                        Layer {String(i + 1).padStart(2, "0")}
                      </div>
                      <h3 className="mt-1 font-display text-xl font-semibold text-silver-bright">
                        {step.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-silver-dim">
                        {step.body}
                      </p>
                    </div>
                  </div>
                </div>
                {!last && (
                  <div className="my-3 flex justify-center" aria-hidden>
                    <div className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-background text-silver-dim">
                      <ArrowDown className="h-4 w-4 animate-pulse-glow" />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Section>

      {/* What this unlocks */}
      <Section className="border-t border-white/[0.06]">
        <SectionHeader
          eyebrow="What this unlocks"
          title="Connected systems compound."
        />
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {[
            { title: "No exports, no syncs", body: "Every Apex module reads and writes to the same graph. Data is never out of date." },
            { title: "One identity, one access model", body: "Customers, employees, and admins live in one identity layer with role-based access." },
            { title: "Every event is observable", body: "From a missed call to a closed invoice — every event is logged, queryable, and automatable." },
            { title: "Compounding intelligence", body: "The longer the platform runs, the smarter the decision support gets." },
            { title: "One roadmap", body: "Improvements ship to every module on a unified release cadence." },
            { title: "Reversible by design", body: "Every system is documented and portable. You always own your data." },
          ].map((b) => (
            <div key={b.title} className="rounded-2xl surface-card surface-card-hover p-6">
              <h3 className="font-display text-lg font-semibold text-silver-bright">{b.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-silver-dim">{b.body}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section className="border-t border-white/[0.06] pb-32">
        <div className="mx-auto max-w-2xl rounded-3xl border border-primary/20 bg-gradient-to-br from-[oklch(0.14_0.04_252)] to-[oklch(0.08_0.02_252)] p-10 text-center md:p-14">
          <h2 className="text-3xl font-semibold text-silver-bright md:text-4xl">Map your platform.</h2>
          <p className="mx-auto mt-4 max-w-md text-silver-dim">In two minutes, the Discovery Builder will model which Apex modules fit your organization today — and which ones to add as you grow.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <CTAButton to="/contact">Build Your Platform</CTAButton>
            <CTAButton to="/pricing" variant="ghost">View Pricing</CTAButton>
          </div>
        </div>
      </Section>
    </>
  );
}
