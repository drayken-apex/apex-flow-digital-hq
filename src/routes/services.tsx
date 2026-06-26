import { createFileRoute } from "@tanstack/react-router";
import {
  PhoneCall,
  MessageSquare,
  Globe,
  Workflow,
  Database,
  CalendarCheck2,
  TrendingUp,
  Sparkles,
} from "lucide-react";
import { CTAButton, FeatureCard, PageHero, Section } from "@/components/site/Section";

export const Route = createFileRoute("/services")({
  head: () => ({
    meta: [
      { title: "Services — Apex Flow Solutions" },
      {
        name: "description",
        content:
          "Premium AI automation, website development, and business systems. Explore every Apex Flow Solutions service.",
      },
      { property: "og:title", content: "Services — Apex Flow Solutions" },
      {
        property: "og:description",
        content:
          "Premium AI automation, website development, and business systems built for service companies.",
      },
      { property: "og:url", content: "/services" },
    ],
    links: [{ rel: "canonical", href: "/services" }],
  }),
  component: ServicesPage,
});

const pillars = [
  {
    eyebrow: "Pillar 01",
    title: "AI Phone Automation",
    blurb:
      "Voice agents that answer 24/7, qualify the lead, and book the job. Sold as monthly packages.",
    items: [
      {
        icon: PhoneCall,
        title: "AI Phone Automation",
        description:
          "A natural-sounding AI agent answers calls 24/7, qualifies the lead, and books the job — all in your voice.",
        href: "/services/ai-phone",
      },
      {
        icon: MessageSquare,
        title: "AI Customer Communication",
        description:
          "Two-way SMS, email, and chat automations that respond instantly and follow up until the lead converts.",
        href: "/services/ai-communication",
      },
    ],
    cta: { label: "See package pricing", href: "/pricing" },
  },
  {
    eyebrow: "Pillar 02",
    title: "Website Development",
    blurb:
      "A first-class, premium service. Hand-crafted marketing sites and full custom platforms — sold as scoped projects.",
    items: [
      {
        icon: Globe,
        title: "Premium Website Development",
        description:
          "Hand-built, conversion-engineered websites with sub-second load times, real SEO, and bookings wired in. Tiered project pricing from $2,499.",
        href: "/services/website-development",
      },
      {
        icon: TrendingUp,
        title: "Digital Growth Solutions",
        description:
          "Local SEO, review velocity, and paid acquisition systems built to compound month over month.",
        href: "/services/digital-growth",
      },
    ],
    cta: { label: "See website packages", href: "/services/website-development" },
  },
  {
    eyebrow: "Pillar 03",
    title: "Business Automation",
    blurb:
      "Operational systems that eliminate the busywork — quoted per engagement to fit your stack.",
    items: [
      {
        icon: Workflow,
        title: "Business Automation",
        description:
          "Quotes, intake, dispatch, invoicing — we eliminate the busywork that's quietly draining your margin.",
        href: "/services/business-automation",
      },
      {
        icon: Database,
        title: "CRM & Workflow Integration",
        description:
          "One source of truth for leads, jobs, and customers — connected to the tools your team already uses.",
        href: "/services/crm-workflows",
      },
      {
        icon: CalendarCheck2,
        title: "Scheduling Systems",
        description:
          "Online booking, smart routing, reminders, and rescheduling — without the calendar Tetris.",
        href: "/services/scheduling",
      },
    ],
    cta: { label: "Scope an automation build", href: "/contact" },
  },
  {
    eyebrow: "Pillar 04",
    title: "Consulting & Strategy",
    blurb:
      "Free intro calls and paid strategy engagements. The fastest way to figure out what to build, and in what order.",
    items: [
      {
        icon: Sparkles,
        title: "Strategy Sessions",
        description:
          "A 20-minute working call. We map your fastest path to ROI and tell you exactly which system to deploy first.",
        href: "/consultation",
      },
    ],
    cta: { label: "Book a free consultation", href: "/consultation" },
  },
];


function ServicesPage() {
  return (
    <>
      <PageHero
        eyebrow="Services"
        title={<>Four pillars. One studio. Built for small and mid-sized businesses.</>}
        description="Apex is structured into four distinct service lines so you always know what you're buying. Home services is our launch market — but the platform fits any SMB that runs on customer communication, scheduling, and follow-up."
      >
        <div className="flex flex-wrap gap-3">
          <CTAButton to="/demo">Book a demo</CTAButton>
          <CTAButton to="/consultation" variant="ghost">
            Free consultation
          </CTAButton>
        </div>
      </PageHero>

      {pillars.map((p, idx) => (
        <Section
          key={p.title}
          className={idx > 0 ? "border-t border-white/[0.06]" : ""}
        >
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <div className="text-xs font-mono uppercase tracking-[0.18em] text-primary/80">
                {p.eyebrow}
              </div>
              <h2 className="mt-3 font-display text-3xl font-semibold text-silver-bright md:text-4xl">
                {p.title}
              </h2>
              <p className="mt-3 text-silver-dim md:text-lg">{p.blurb}</p>
            </div>
            <CTAButton to={p.cta.href} variant="ghost">
              {p.cta.label}
            </CTAButton>
          </div>
          <div
            className={`mt-10 grid gap-5 sm:grid-cols-2 ${
              p.items.length >= 3 ? "lg:grid-cols-3" : "lg:grid-cols-2"
            }`}
          >
            {p.items.map((s) => (
              <FeatureCard key={s.title} {...s} />
            ))}
          </div>
        </Section>
      ))}


      <Section className="pb-32">
        <div className="relative overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-br from-[oklch(0.14_0.04_252)] to-[oklch(0.08_0.02_252)] p-10 text-center md:p-16">
          <h2 className="text-3xl font-semibold text-silver-bright md:text-4xl">
            Not sure where to start?
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-silver-dim">
            Book a free 20-minute consultation. We'll map your fastest path to
            ROI and tell you exactly which system to deploy first.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <CTAButton to="/consultation">Free consultation</CTAButton>
            <CTAButton to="/contact" variant="ghost">
              Talk to a human
            </CTAButton>
          </div>
        </div>
      </Section>
    </>
  );
}
