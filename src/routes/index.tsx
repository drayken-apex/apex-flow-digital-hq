import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowUpRight,
  PhoneCall,
  MessageSquare,
  CalendarCheck2,
  CheckCircle2,
  Bot,
  Globe,
  Workflow,
  Database,
  Sparkles,
  ShieldCheck,
  Zap,
  TrendingUp,
  Quote,
} from "lucide-react";
import dashboardAsset from "@/assets/apex-dashboard.png.asset.json";
import logoAsset from "@/assets/apex-logo.png.asset.json";
import {
  CTAButton,
  FeatureCard,
  Section,
  SectionHeader,
} from "@/components/site/Section";
import { TrustStats } from "@/components/site/TrustStats";
import { Compass, Calculator } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Apex Flow Solutions — Premium AI Automation & Websites" },
      {
        name: "description",
        content:
          "AI customer communication, premium website development, and business automation built for service companies. Never miss another call, lead, or appointment.",
      },
      {
        property: "og:title",
        content: "Apex Flow Solutions — Premium AI Automation & Websites",
      },
      {
        property: "og:description",
        content:
          "AI customer communication, premium website development, and business automation for service companies.",
      },
      { property: "og:url", content: "/" },
    ],
    links: [{ rel: "canonical", href: "/" }],
  }),
  component: Home,
});

const services = [
  {
    icon: PhoneCall,
    title: "AI Phone Automation",
    description:
      "Answer every missed call within seconds with a natural-sounding AI agent that qualifies and books.",
    href: "/services/ai-phone",
  },
  {
    icon: MessageSquare,
    title: "AI Customer Communication",
    description:
      "Two-way SMS, email and chat that responds instantly, follows up automatically, and never sleeps.",
    href: "/services/ai-communication",
  },
  {
    icon: Globe,
    title: "Premium Website Development",
    description:
      "Hand-crafted, conversion-engineered websites that load fast, rank well, and turn visitors into bookings.",
    href: "/services/website-development",
  },
  {
    icon: Workflow,
    title: "Business Automation",
    description:
      "Eliminate the repetitive busywork that drains your team — quotes, intake, dispatch, invoicing.",
    href: "/services/business-automation",
  },
  {
    icon: Database,
    title: "CRM & Workflow Integration",
    description:
      "A single source of truth for leads, jobs, customers and revenue — wired into the tools you already use.",
    href: "/services/crm-workflows",
  },
  {
    icon: CalendarCheck2,
    title: "Scheduling Systems",
    description:
      "Online booking, smart routing and reminders that fill the calendar without the back-and-forth.",
    href: "/services/scheduling",
  },
  {
    icon: TrendingUp,
    title: "Digital Growth Solutions",
    description:
      "Local SEO, review velocity, and paid acquisition systems engineered for measurable growth.",
    href: "/services/digital-growth",
  },
  {
    icon: Sparkles,
    title: "Custom AI Systems",
    description:
      "Have something specific in mind? We build bespoke AI tools tailored to your operation.",
    href: "/contact",
  },
];

const flow = [
  {
    icon: PhoneCall,
    label: "Missed call",
    detail: "Instantly captured",
  },
  {
    icon: MessageSquare,
    label: "Automated follow-up",
    detail: "Within 9 seconds",
  },
  {
    icon: CalendarCheck2,
    label: "Appointment booked",
    detail: "Right on your calendar",
  },
  {
    icon: CheckCircle2,
    label: "Job closed",
    detail: "Revenue captured",
  },
];

const industries = [
  "Plumbing",
  "HVAC",
  "Electrical",
  "Roofing",
  "Landscaping",
  "Restoration",
  "Garage Doors",
  "Cleaning",
  "Pest Control",
  "Solar",
  "Auto",
  "Med Spa",
];

function Home() {
  return (
    <>
      {/* ---------- HERO ---------- */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 [background:var(--gradient-hero)]"
        />
        <div aria-hidden className="pointer-events-none absolute inset-0 grid-bg" />
        <div
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-0 h-[600px] w-[600px] -translate-x-1/2 rounded-full bg-primary/20 blur-[120px] animate-pulse-glow"
        />

        <div className="container-page relative pt-20 pb-24 md:pt-28 md:pb-32 lg:pt-32">
          <div className="grid items-center gap-16 lg:grid-cols-[1.05fr_1fr]">
            <div className="animate-float-up">
              <div className="chip mb-6">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-primary animate-pulse-glow" />
                Missouri-registered · LC014751477 · Est. 2026
              </div>
              <h1 className="text-balance text-5xl font-semibold leading-[1.05] tracking-tight text-silver-bright md:text-6xl lg:text-7xl">
                AI that answers the call,
                <br />
                <span className="text-gradient-blue">
                  books the job,
                </span>{" "}
                and closes the loop.
              </h1>
              <p className="mt-6 max-w-xl text-pretty text-lg leading-relaxed text-silver-dim md:text-xl">
                Apex Flow Solutions builds premium AI communication systems,
                conversion-engineered websites, and business automations for
                small and mid-sized businesses that refuse to lose another lead.
              </p>

              <div className="mt-10 flex flex-wrap items-center gap-3">
                <CTAButton to="/demo">Book a demo</CTAButton>
                <CTAButton to="/services" variant="ghost">
                  Explore services
                </CTAButton>
              </div>
              <dl className="mt-12 grid max-w-md grid-cols-3 gap-6">
                {[
                  { k: "9s", v: "Avg. response time" },
                  { k: "24/7", v: "Always answering" },
                  { k: "100%", v: "U.S. operated" },
                ].map((s) => (
                  <div key={s.v}>
                    <dt className="text-2xl font-semibold text-silver-bright md:text-3xl">
                      {s.k}
                    </dt>
                    <dd className="mt-1 text-xs uppercase tracking-[0.14em] text-silver-dim">
                      {s.v}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            {/* Dashboard visual */}
            <div className="relative">
              <div
                aria-hidden
                className="pointer-events-none absolute -inset-10 rounded-[2rem] bg-primary/10 blur-3xl"
              />
              <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] shadow-elevated">
                <img
                  src={dashboardAsset.url}
                  alt="Apex Flow dashboard showing missed-call capture, automated follow-up, appointment booking, and revenue analytics"
                  className="block w-full"
                  loading="eager"
                />
              </div>
              <div className="absolute -bottom-6 -left-6 hidden rounded-xl border border-white/[0.08] bg-surface/90 p-4 backdrop-blur-xl md:block">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/15 text-primary">
                    <PhoneCall className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-xs uppercase tracking-wider text-silver-dim">
                      New missed call captured
                    </div>
                    <div className="font-medium text-silver-bright">
                      Replied in 9 seconds
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- FLOW ---------- */}
      <Section>
        <SectionHeader
          eyebrow="How Apex Flow works"
          title="The flow that turns missed calls into closed jobs."
          description="Four steps. Zero manual work. Every conversation captured, qualified, and routed to the right outcome — automatically."
        />
        <div className="relative mt-16">
          <div
            aria-hidden
            className="absolute left-0 right-0 top-12 hidden h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent md:block"
          />
          <ol className="grid gap-6 md:grid-cols-4">
            {flow.map((step, i) => (
              <li
                key={step.label}
                className="relative rounded-2xl surface-card p-6 text-center"
              >
                <div className="relative mx-auto mb-4 flex h-14 w-14 items-center justify-center">
                  <div
                    aria-hidden
                    className="absolute inset-0 rounded-full border border-primary/40 bg-primary/10"
                  />
                  <div
                    aria-hidden
                    className="absolute inset-2 rounded-full border border-primary/20"
                  />
                  <step.icon className="relative h-6 w-6 text-primary" />
                </div>
                <div className="mb-1 text-xs uppercase tracking-[0.14em] text-silver-dim">
                  Step {i + 1}
                </div>
                <div className="font-display text-base font-semibold text-silver-bright">
                  {step.label}
                </div>
                <div className="mt-1 text-sm text-silver-dim">{step.detail}</div>
              </li>
            ))}
          </ol>
        </div>
      </Section>

      {/* ---------- SERVICES GRID ---------- */}
      <Section className="border-t border-white/[0.06]">
        <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
          <SectionHeader
            eyebrow="Capabilities"
            title="Eight ways we move the needle."
            description="Pick the system you need today. Stack the ones you'll need tomorrow. Everything is built to work together."
          />
          <CTAButton to="/services" variant="ghost">
            All services
          </CTAButton>
        </div>
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {services.map((s) => (
            <FeatureCard key={s.title} {...s} />
          ))}
        </div>
      </Section>

      {/* ---------- WHY APEX ---------- */}
      <Section className="border-t border-white/[0.06]">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <SectionHeader
              eyebrow="Why Apex Flow"
              title="Software-company standards. Service-business empathy."
              description="We grew up around trucks, jobsites, and dispatch boards. We build the technology we wish those teams had — premium engineering without the agency markup."
            />
            <ul className="mt-8 space-y-4">
              {[
                {
                  icon: ShieldCheck,
                  title: "Trust by design",
                  body: "U.S.-based, Missouri-registered, owner-operated. Every system is documented, every change is reversible.",
                },
                {
                  icon: Zap,
                  title: "Built for speed",
                  body: "Implementation in days, not quarters. You see the first booked appointment before you see the first invoice.",
                },
                {
                  icon: Bot,
                  title: "AI that sounds human",
                  body: "Trained on your business, your offers, your tone. Customers don't feel handed off — they feel taken care of.",
                },
              ].map((b) => (
                <li
                  key={b.title}
                  className="flex gap-4 rounded-xl border border-white/[0.06] bg-white/[0.02] p-5"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/12 text-primary">
                    <b.icon className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="font-semibold text-silver-bright">
                      {b.title}
                    </div>
                    <div className="mt-1 text-sm text-silver-dim">{b.body}</div>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* Logo glow card */}
          <div className="relative">
            <div
              aria-hidden
              className="pointer-events-none absolute -inset-8 rounded-[2rem] bg-primary/15 blur-3xl"
            />
            <div className="relative grid place-items-center rounded-3xl border border-white/[0.08] bg-gradient-to-b from-[oklch(0.13_0.01_252)] to-[oklch(0.07_0.006_252)] p-12 shadow-elevated">
              <img
                src={logoAsset.url}
                alt="Apex Flow Solutions logo"
                className="w-56 md:w-64"
              />
              <div className="mt-8 grid w-full grid-cols-3 gap-px overflow-hidden rounded-xl border border-white/[0.06] bg-white/[0.04]">
                {[
                  { k: "LLC", v: "Missouri" },
                  { k: "2026", v: "Founded" },
                  { k: "USA", v: "Operated" },
                ].map((c) => (
                  <div
                    key={c.v}
                    className="bg-[oklch(0.10_0.008_252)] px-4 py-4 text-center"
                  >
                    <div className="text-lg font-semibold text-silver-bright">
                      {c.k}
                    </div>
                    <div className="text-[0.7rem] uppercase tracking-[0.14em] text-silver-dim">
                      {c.v}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </Section>

      {/* ---------- INDUSTRIES MARQUEE ---------- */}
      <section className="border-y border-white/[0.06] bg-[oklch(0.06_0.005_252)] py-12 overflow-hidden">
        <div className="container-page mb-6">
          <p className="text-center text-xs uppercase tracking-[0.22em] text-silver-dim">
            Launch market: home services · Built to serve SMBs across
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-4 px-6">
          {industries.map((i) => (
            <span
              key={i}
              className="text-base font-medium text-silver/60 transition-colors hover:text-silver-bright md:text-lg"
            >
              {i}
            </span>
          ))}
        </div>
      </section>

      {/* ---------- INTERACTIVE TOOLS ---------- */}
      <Section className="border-t border-white/[0.06]">
        <SectionHeader
          eyebrow="Interactive"
          title="Two tools. Zero sales call required."
          description="See your fit and your numbers before you ever talk to us."
        />
        <div className="mt-12 grid gap-5 lg:grid-cols-2">
          <Link
            to="/build"
            className="group relative overflow-hidden rounded-3xl border border-white/[0.08] bg-gradient-to-br from-[oklch(0.13_0.01_252)] to-[oklch(0.08_0.006_252)] p-8 transition-all hover:-translate-y-1 hover:border-primary/40 md:p-10"
          >
            <div aria-hidden className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-primary/15 blur-3xl transition-opacity group-hover:opacity-150" />
            <div className="relative">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-primary/15 text-primary">
                <Compass className="h-6 w-6" />
              </div>
              <h3 className="mt-6 font-display text-2xl font-semibold text-silver-bright md:text-3xl">
                Build Your Apex Solution
              </h3>
              <p className="mt-3 max-w-md text-silver-dim">
                Four guided questions. A personalized recommendation of the services, timeline, and next step that fit your business.
              </p>
              <div className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-primary">
                Start the builder <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>
            </div>
          </Link>
          <Link
            to="/roi-calculator"
            className="group relative overflow-hidden rounded-3xl border border-white/[0.08] bg-gradient-to-br from-[oklch(0.13_0.01_252)] to-[oklch(0.08_0.006_252)] p-8 transition-all hover:-translate-y-1 hover:border-primary/40 md:p-10"
          >
            <div aria-hidden className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-primary/15 blur-3xl transition-opacity group-hover:opacity-150" />
            <div className="relative">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-primary/15 text-primary">
                <Calculator className="h-6 w-6" />
              </div>
              <h3 className="mt-6 font-display text-2xl font-semibold text-silver-bright md:text-3xl">
                ROI Calculator
              </h3>
              <p className="mt-3 max-w-md text-silver-dim">
                See exactly what missed calls are costing you — and the revenue Apex can realistically recover each month.
              </p>
              <div className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-primary">
                Calculate impact <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>
            </div>
          </Link>
        </div>
      </Section>

      {/* ---------- SIGNATURE EXPERIENCES ---------- */}
      <Section className="border-t border-white/[0.06]">
        <SectionHeader
          eyebrow="Signature experiences"
          title="See Apex work — before you ever talk to us."
          description="Three interactive walkthroughs of the systems we deploy. Press play. Step through manually. No demo call required."
        />
        <div className="mt-12 grid gap-5 lg:grid-cols-3">
          {[
            {
              to: "/experience/website-build",
              eyebrow: "Website Build",
              title: "Blank canvas → launch in 11 stages",
              body: "Discovery, design system, performance, accessibility, launch, growth.",
            },
            {
              to: "/experience/ai-call",
              eyebrow: "AI Phone Call",
              title: "One missed call → booked job in 60 seconds",
              body: "Watch Apex AI answer, qualify, schedule, and confirm — end to end.",
            },
            {
              to: "/experience/automation-flow",
              eyebrow: "Automation Flow",
              title: "Lead → analytics in 8 automated stages",
              body: "CRM, AI, scheduling, follow-up, reviews — running while you sleep.",
            },
          ].map((e) => (
            <Link
              key={e.to}
              to={e.to}
              className="group relative overflow-hidden rounded-3xl surface-card surface-card-hover p-7 md:p-8"
            >
              <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full bg-primary/10 blur-3xl transition-opacity group-hover:opacity-150" />
              <div className="relative">
                <div className="chip-blue inline-flex">{e.eyebrow}</div>
                <h3 className="mt-5 font-display text-xl font-semibold text-silver-bright md:text-2xl">
                  {e.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-silver-dim">
                  {e.body}
                </p>
                <div className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-primary">
                  Open experience <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </Section>

      <TrustStats />


      {/* ---------- TESTIMONIAL / PROOF ---------- */}
      <Section>
        <div className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-gradient-to-br from-[oklch(0.13_0.01_252)] via-[oklch(0.10_0.008_252)] to-[oklch(0.10_0.02_252)] p-10 md:p-16">
          <div
            aria-hidden
            className="absolute -right-32 -top-32 h-80 w-80 rounded-full bg-primary/15 blur-3xl"
          />
          <Quote className="h-10 w-10 text-primary/60" />
          <blockquote className="mt-6 max-w-3xl text-balance text-2xl font-medium leading-snug text-silver-bright md:text-3xl">
            "We stopped losing leads the day we turned it on. The AI follows up
            faster than any human on our team — and it never forgets."
          </blockquote>
          <div className="mt-8 flex items-center gap-4">
            <div className="h-10 w-10 rounded-full bg-gradient-to-br from-primary to-blue-glow" />
            <div>
              <div className="font-semibold text-silver-bright">
                Founding customer · home services
              </div>
              <div className="text-sm text-silver-dim">
                Early access · 2026
              </div>
            </div>
          </div>
        </div>
      </Section>

      {/* ---------- FINAL CTA ---------- */}
      <Section className="pb-32">
        <div className="relative overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-br from-[oklch(0.14_0.04_252)] to-[oklch(0.08_0.02_252)] p-10 text-center md:p-20">
          <div
            aria-hidden
            className="absolute inset-0 grid-bg opacity-50"
          />
          <div className="relative">
            <h2 className="mx-auto max-w-3xl text-balance text-3xl font-semibold tracking-tight text-silver-bright md:text-5xl">
              Ready to stop losing leads to voicemail?
            </h2>
            <p className="mx-auto mt-5 max-w-xl text-pretty text-silver-dim md:text-lg">
              Book a 20-minute demo. We'll show you exactly how Apex Flow
              captures, qualifies, and books a customer end-to-end — using
              your phone number.
            </p>
            <div className="mt-10 flex flex-wrap justify-center gap-3">
              <CTAButton to="/demo">Book a demo</CTAButton>
              <CTAButton to="/consultation" variant="ghost">
                Free consultation
              </CTAButton>
            </div>
          </div>
        </div>
      </Section>
    </>
  );
}
