import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHero, Section, SectionHeader, CTAButton } from "@/components/site/Section";
import { Globe, PhoneCall, Workflow, ArrowUpRight } from "lucide-react";

export const Route = createFileRoute("/experiences")({
  head: () => ({
    meta: [
      { title: "Experiences — Apex Flow Solutions" },
      { name: "description", content: "Interactive walkthroughs of an Apex website build, AI phone call, and automation flow — explore before you ever schedule a call." },
      { property: "og:title", content: "Apex Experiences" },
      { property: "og:description", content: "See Apex work — before you ever talk to us." },
      { property: "og:url", content: "https://www.apexflowsolutions.org/experiences" },
      { property: "og:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
      { name: "twitter:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
    ],
    links: [{ rel: "canonical", href: "https://www.apexflowsolutions.org/experiences" }],
  }),
  component: Page,
});

const experiences = [
  {
    to: "/experience/website-build",
    icon: Globe,
    eyebrow: "Website Transformation",
    title: "From blank canvas to launched website.",
    body: "Walk through every stage of an Apex website build — Discovery, design system, performance, accessibility, launch, and growth.",
    why: "Explore this if your organization is considering a new website or transforming a legacy one.",
  },
  {
    to: "/experience/ai-call",
    icon: PhoneCall,
    eyebrow: "AI Call Experience",
    title: "Watch a missed call become a booked job.",
    body: "Step through a complete Apex AI phone call — answer, qualify, schedule, and confirm — in under sixty seconds.",
    why: "Explore this if your organization receives calls and worries about missing them.",
  },
  {
    to: "/experience/automation-flow",
    icon: Workflow,
    eyebrow: "Automation Flow",
    title: "See an end-to-end automation in motion.",
    body: "Follow a lead from capture to analytics across CRM, AI, scheduling, follow-up, and reviews.",
    why: "Explore this if your organization is drowning in repetitive operational work.",
  },
];

function Page() {
  return (
    <>
      <PageHero
        eyebrow="Experiences"
        title={<>See Apex work — before you talk to us.</>}
        description="Three interactive walkthroughs of the systems we deploy. Press play, or step through manually. No demo call required."
      />

      <Section>
        <div className="grid gap-6 lg:grid-cols-3">
          {experiences.map((e) => (
            <Link key={e.to} to={e.to} className="group relative overflow-hidden rounded-3xl surface-card surface-card-hover p-8 md:p-10 flex flex-col">
              <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full bg-primary/10 blur-3xl transition-opacity group-hover:opacity-150" />
              <div className="relative flex flex-col h-full">
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-primary/15 text-primary">
                  <e.icon className="h-6 w-6" />
                </div>
                <div className="chip-blue inline-flex mt-5 self-start">{e.eyebrow}</div>
                <h3 className="mt-4 font-display text-xl font-semibold text-silver-bright md:text-2xl">{e.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-silver-dim">{e.body}</p>
                <p className="mt-4 text-xs uppercase tracking-[0.14em] text-silver/60">Why explore</p>
                <p className="mt-1 text-sm text-silver-dim">{e.why}</p>
                <div className="mt-auto pt-6 inline-flex items-center gap-2 text-sm font-semibold text-primary">
                  Open experience <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </Section>

      <Section className="border-t border-white/[0.06] pb-32">
        <div className="mx-auto max-w-2xl rounded-3xl border border-primary/20 bg-gradient-to-br from-[oklch(0.14_0.04_252)] to-[oklch(0.08_0.02_252)] p-10 text-center md:p-14">
          <h2 className="text-3xl font-semibold text-silver-bright md:text-4xl">Ready for the real thing?</h2>
          <p className="mx-auto mt-4 max-w-md text-silver-dim">Discovery is how we apply these systems to your organization specifically.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <CTAButton to="/consultation">Start Discovery</CTAButton>
            <CTAButton to="/tools" variant="ghost">Try the tools</CTAButton>
          </div>
        </div>
      </Section>
    </>
  );
}
