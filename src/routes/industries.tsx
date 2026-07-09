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
  Church,
  HeartHandshake,
  Stethoscope,
  GraduationCap,
  Landmark,
  Factory,
  Briefcase,
  Store,
} from "lucide-react";
import { CTAButton, PageHero, Section, SectionHeader } from "@/components/site/Section";

export const Route = createFileRoute("/industries")({
  head: () => ({
    meta: [
      { title: "Industries We Serve — Apex Flow Solutions" },
      {
        name: "description",
        content:
          "One AI-powered operations platform for businesses, nonprofits, churches, municipalities, contractors, healthcare, education, manufacturers, and growing organizations of every size.",
      },
      {
        property: "og:title",
        content: "Industries We Serve — Apex Flow Solutions",
      },
      {
        property: "og:description",
        content:
          "Calibrated to your sector — home services, nonprofits, churches, municipalities, healthcare, education, manufacturing, professional services, and more.",
      },
      { property: "og:url", content: "https://www.apexflowsolutions.org/industries" },
      { property: "og:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
      { name: "twitter:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
    ],
    links: [{ rel: "canonical", href: "https://www.apexflowsolutions.org/industries" }],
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
  { icon: Construction, t: "Contractors", b: "Bid, schedule, dispatch, and invoice from one platform — no more clipboard-to-QuickBooks gaps." },
  { icon: Clean, t: "Cleaning Services", b: "Recurring schedules, automated reminders, frictionless rescheduling." },
];

const organizations = [
  { icon: Church, t: "Churches & Ministries", b: "Member care, giving, communications, volunteer coordination, and event operations on one platform." },
  { icon: HeartHandshake, t: "Nonprofits", b: "Donor CRM, program tracking, grant reporting, and constituent communications — unified and measurable." },
  { icon: Stethoscope, t: "Healthcare & Clinics", b: "Patient intake, scheduling, recall campaigns, and HIPAA-conscious communications wired into one operating layer." },
  { icon: GraduationCap, t: "Education & Training", b: "Enrollment, family communications, staff workflows, and program analytics without duct-taped SaaS." },
  { icon: Landmark, t: "Municipalities & Civic", b: "Constituent services, service requests, notifications, and department workflows on one accountable platform." },
  { icon: Factory, t: "Manufacturing", b: "Lead intake, quoting, production visibility, and customer portals connected to the ops floor." },
  { icon: Briefcase, t: "Professional Services", b: "Client intake, engagement management, invoicing, and knowledge operations — one intelligent workspace." },
  { icon: Store, t: "Retail & Hospitality", b: "Guest engagement, reviews, reservations, loyalty, and staff operations from one operating system." },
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
        eyebrow="Industries we serve"
        title={<>One platform. Calibrated to your sector.</>}
        description="Apex Flow is an AI-powered operations platform for organizations of every kind — businesses, nonprofits, churches, municipalities, contractors, healthcare, education, and manufacturers. Discovery tailors the modules, language, and workflows to the operational realities of your industry."
      >
        <div className="flex flex-wrap gap-3">
          <CTAButton to="/consultation">Start Discovery</CTAButton>
          <CTAButton to="/contact" variant="ghost">
            Talk to us
          </CTAButton>
        </div>
      </PageHero>


      <Section>
        <SectionHeader
          eyebrow="Home services"
          title="Where we launched."
          description="Home services is where the operating-platform pain is sharpest — after-hours calls, storm-season volume, dispatch chaos. Apex was proven here first."
        />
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
          eyebrow="Organizations of every size"
          title="Beyond home services — one platform for every kind of organization."
          description="Nonprofits, churches, municipalities, healthcare, education, manufacturing, and professional services run on the same fundamentals: people, communications, operations, and outcomes. Apex unifies all four."
        />
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {organizations.map((i) => (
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
          description="If your organization runs on people, communications, scheduling, or follow-up — Apex fits."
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
            Most organizations share the same operational reality — missed communications,
            slow follow-up, fragmented tools, invisible metrics. If that's you, Apex fits.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <CTAButton to="/contact">Tell us about your organization</CTAButton>
          </div>
        </div>
      </Section>
    </>
  );
}
