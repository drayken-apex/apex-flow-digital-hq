import { createFileRoute } from "@tanstack/react-router";
import {
  Wrench,
  Wind,
  Plug,
  Home as HomeIcon,
  Trees,
  Droplets,
  Construction,
  Sparkles as Clean,
  Bug,
  Sun,
  Car,
  HeartPulse,
} from "lucide-react";
import { CTAButton, PageHero, Section, SectionHeader } from "@/components/site/Section";

export const Route = createFileRoute("/industries")({
  head: () => ({
    meta: [
      { title: "Industries We Serve — Apex Flow Solutions" },
      {
        name: "description",
        content:
          "Built for plumbing, HVAC, electrical, roofing, restoration, landscaping and other service-based businesses — extensible to any industry.",
      },
      {
        property: "og:title",
        content: "Industries We Serve — Apex Flow Solutions",
      },
      {
        property: "og:description",
        content:
          "Built for home services and adaptable to any business that benefits from automation, communication, and digital systems.",
      },
      { property: "og:url", content: "/industries" },
    ],
    links: [{ rel: "canonical", href: "/industries" }],
  }),
  component: IndustriesPage,
});

const primary = [
  { icon: Wrench, t: "Plumbing", b: "Capture every after-hours leak call and route urgent jobs to the right tech." },
  { icon: Wind, t: "HVAC", b: "Seasonal demand spikes handled — no missed calls during August or January." },
  { icon: Plug, t: "Electrical", b: "Qualify residential vs. commercial leads automatically and route accordingly." },
  { icon: HomeIcon, t: "Roofing", b: "Storm-season volume managed; inspections booked while competitors are at voicemail." },
  { icon: Trees, t: "Landscaping", b: "Convert seasonal inquiries into recurring contracts with intelligent follow-up." },
  { icon: Droplets, t: "Restoration", b: "24/7 emergency intake — water, fire, mold — with urgency prioritization." },
  { icon: Construction, t: "Garage Doors", b: "Same-day repair leads captured and scheduled without staff bandwidth." },
  { icon: Clean, t: "Cleaning Services", b: "Recurring schedules, automated reminders, frictionless rescheduling." },
];

const expanding = [
  { icon: Bug, label: "Pest control" },
  { icon: Sun, label: "Solar" },
  { icon: Car, label: "Auto services" },
  { icon: HeartPulse, label: "Med spa & wellness" },
];

function IndustriesPage() {
  return (
    <>
      <PageHero
        eyebrow="Industries"
        title={<>Launching in home services. Built for SMBs everywhere.</>}
        description="Home services — plumbing, HVAC, electrical, roofing — is our primary launch market because the pain is sharpest there. But the underlying platform is industry-agnostic: any small or mid-sized business that runs on customer communication, scheduling, and follow-up is a fit."
      >
        <div className="flex flex-wrap gap-3">
          <CTAButton to="/demo">Book a demo</CTAButton>
          <CTAButton to="/contact" variant="ghost">
            Talk to us
          </CTAButton>
        </div>
      </PageHero>


      <Section>
        <SectionHeader eyebrow="Primary verticals" title="Where we shine today." />
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {primary.map((i) => (
            <div key={i.t} className="rounded-2xl surface-card surface-card-hover p-7">
              <div className="mb-5 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-primary/30 bg-primary/10 text-primary">
                <i.icon className="h-5 w-5" />
              </div>
              <h3 className="font-display text-lg font-semibold text-silver-bright">
                {i.t}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-silver-dim">{i.b}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section className="border-t border-white/[0.06]">
        <SectionHeader
          eyebrow="Expanding into"
          title="The platform isn't limited to one industry."
          description="If your business runs on customer communication, scheduling, or lead follow-up — Apex Flow fits."
        />
        <div className="mt-10 flex flex-wrap gap-4">
          {expanding.map((e) => (
            <span key={e.label} className="chip">
              <e.icon className="h-3.5 w-3.5 text-primary" />
              {e.label}
            </span>
          ))}
          <span className="chip">+ your industry · let's talk</span>
        </div>
      </Section>

      <Section className="pb-32">
        <div className="rounded-3xl border border-primary/20 bg-gradient-to-br from-[oklch(0.14_0.04_252)] to-[oklch(0.08_0.02_252)] p-10 text-center md:p-16">
          <h2 className="text-3xl font-semibold text-silver-bright md:text-4xl">
            Don't see your industry?
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-silver-dim">
            Most service businesses have the same problem — missed calls,
            slow follow-up, calendar chaos. If that's you, we can help.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <CTAButton to="/contact">Tell us about your business</CTAButton>
          </div>
        </div>
      </Section>
    </>
  );
}
