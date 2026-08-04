import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  ArrowUpRight,
  Layers,
  Sparkles,
  ShieldCheck,
  Quote,
  Building2,
  Stethoscope,
  Briefcase,
  HardHat,
  GraduationCap,
  Church,
  HeartHandshake,
  Scale,
  Factory,
  Store,
  UtensilsCrossed,
  Search,
  PenTool,
  Cpu,
  Rocket,
  Plus,
  Minus,
} from "lucide-react";
import { CTAButton, Section, SectionHeader } from "@/components/site/Section";
import { EcosystemDiagram } from "@/components/site/EcosystemDiagram";
import { ProofStrip } from "@/components/site/ProofStrip";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Apex Flow Solutions — AI-Powered Operations Platform" },
      {
        name: "description",
        content:
          "Run your entire organization from one intelligent platform. Apex unifies AI, automation, CRM, communications, analytics, websites, and custom software for businesses, nonprofits, churches, municipalities, healthcare, education, and manufacturers.",
      },
      { property: "og:title", content: "Apex Flow Solutions — One Operating Platform for Organizations" },
      {
        property: "og:description",
        content:
          "One AI-powered operating platform replacing 10+ disconnected tools — built for organizations that run on people, not paperwork.",
      },
      { property: "og:url", content: "https://www.apexflowsolutions.org/" },
      { property: "og:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
      { name: "twitter:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
    ],
    links: [{ rel: "canonical", href: "https://www.apexflowsolutions.org/" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: [
            { "@type": "Question", name: "Is Apex a software product, an agency, or a consultancy?", acceptedAnswer: { "@type": "Answer", text: "Apex is an operational intelligence platform. We design and build the platform for your organization, then operate, improve, and extend it as a long-term partner. Every engagement results in software you own." } },
            { "@type": "Question", name: "What happens to the tools we're already paying for?", acceptedAnswer: { "@type": "Answer", text: "Discovery starts with an audit of your current stack. Tools you rely on — Microsoft 365, your ERP, your accounting system, an enterprise CRM your team is committed to — stay in place and integrate through Apex. Tools that overlap with Apex modules are migrated and shut off on your timeline. Nothing gets ripped out until the replacement is running." } },
            { "@type": "Question", name: "How fast does an organization typically go live?", acceptedAnswer: { "@type": "Answer", text: "Starter and Growth platforms typically launch in two to five weeks. Professional and Enterprise platforms run five to twelve weeks depending on integrations, migrations, and module count." } },
            { "@type": "Question", name: "Do we own our data and our platform?", acceptedAnswer: { "@type": "Answer", text: "Yes. Every module is documented, observable, and reversible. Your data, identity, and configuration are portable on day one and every day after. You can export at any time, and if you ever leave you take everything — including credentials to any third-party accounts we set up on your behalf. No exit fees." } },
            { "@type": "Question", name: "How is security handled?", acceptedAnswer: { "@type": "Answer", text: "Customer data is encrypted in transit and at rest, access is role-based and audit-logged, and every environment runs on managed cloud infrastructure with monitoring, encrypted backups, and documented disaster recovery. We never sell your data, share it for marketing, or train public AI models on it." } },
            { "@type": "Question", name: "How does Apex scale as we grow?", acceptedAnswer: { "@type": "Answer", text: "The same platform supports a one-person operation and a multi-location, multi-team organization. Modules, users, integrations, and locations are added on your timeline — you don't migrate to a new product when you outgrow the current one." } },
            { "@type": "Question", name: "How is pricing structured?", acceptedAnswer: { "@type": "Answer", text: "Pricing is organized by organizational maturity — Starter, Growth, Professional, Enterprise, Platform — not by feature gates. Your exact investment is scoped in writing during Discovery, and you grow into the next tier when the architecture, not the price, calls for it." } },
          ],
        }),
      },
    ],
  }),
  component: Home,
});

const industries = [
  { name: "Home Services", icon: HardHat },
  { name: "Healthcare", icon: Stethoscope },
  { name: "Professional Services", icon: Briefcase },
  { name: "Construction", icon: Building2 },
  { name: "Education", icon: GraduationCap },
  { name: "Churches", icon: Church },
  { name: "Nonprofits", icon: HeartHandshake },
  { name: "Legal", icon: Scale },
  { name: "Manufacturing", icon: Factory },
  { name: "Retail", icon: Store },
  { name: "Hospitality", icon: UtensilsCrossed },
];

const timeline = [
  { week: "Week 0", title: "Discovery", body: "Map your systems, goals, and bottlenecks. Model the right Apex platform tier." },
  { week: "Week 1–2", title: "Architecture", body: "Configure your modules, integrate identity, and migrate data from legacy systems." },
  { week: "Week 2–4", title: "Build & Wire", body: "Stand up website, CRM, AI, automations, and analytics on one connected architecture." },
  { week: "Week 4–6", title: "Launch", body: "Cut over, train your team, instrument every event, and hand over the executive dashboard." },
  { week: "Ongoing", title: "Compound", body: "Quarterly improvements, new modules, and AI decision support sharpen the platform every cycle." },
];

const faqs = [
  {
    q: "Is Apex a software product, an agency, or a consultancy?",
    a: "Apex is an operational intelligence platform. We design and build the platform for your organization, then operate, improve, and extend it as a long-term partner. Every engagement results in software you own.",
  },
  {
    q: "What happens to the tools we're already paying for?",
    a: "Discovery starts with an audit of your current stack. Tools you rely on — Microsoft 365, your ERP, your accounting system, an enterprise CRM your team is committed to — stay in place and integrate through Apex. Tools that overlap with Apex modules (or that your team already dislikes) are migrated and shut off on your timeline. Nothing gets ripped out until the replacement is running.",
  },
  {
    q: "How fast does an organization typically go live?",
    a: "Starter and Growth platforms typically launch in two to five weeks. Professional and Enterprise platforms run five to twelve weeks depending on integrations, migrations, and module count.",
  },
  {
    q: "Do we own our data and our platform?",
    a: "Yes. Every module is documented, observable, and reversible. Your data, identity, and configuration are portable on day one and every day after. You can export your records at any time, and if you ever leave you take everything — including credentials to any third-party accounts we set up on your behalf. No exit fees.",
  },
  {
    q: "How is security handled?",
    a: "Customer data is encrypted in transit and at rest, access is role-based and audit-logged, and every environment runs on managed cloud infrastructure with monitoring, encrypted backups, and documented disaster recovery. We never sell your data, never share it for marketing, and never train public AI models on it. For healthcare, ministry, or municipal deployments, we scope BAAs and additional controls during Discovery.",
  },
  {
    q: "How does Apex scale as we grow?",
    a: "The same platform supports a one-person operation and a multi-location, multi-team organization. Modules, users, integrations, and locations are added on your timeline — you don't migrate to a new product when you outgrow the current one. Discovery models the tier that fits where you are today, not architecture you don't yet need.",
  },
  {
    q: "How is pricing structured?",
    a: "Pricing is organized by organizational maturity — Starter, Growth, Professional, Enterprise, Platform — not by feature gates. Your exact investment is scoped in writing during Discovery, and you grow into the next tier when the architecture, not the price, calls for it.",
  },
];

function Home() {
  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute inset-0 [background:var(--gradient-hero)]" />
        <div aria-hidden className="pointer-events-none absolute inset-0 grid-bg" />
        <div
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-0 h-[600px] w-[600px] -translate-x-1/2 rounded-full bg-primary/20 blur-[120px] animate-pulse-glow"
        />
        <div className="container-page relative pt-20 pb-20 md:pt-28 md:pb-28 lg:pt-32">
          <div className="grid items-center gap-12 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
            <div className="animate-float-up">
              <div className="mb-7 flex items-center gap-4">
                <span className="chip case-platinum inline-flex">
                  <span className="inline-block h-1.5 w-1.5 rounded-full bg-primary animate-pulse-glow" />
                  The operational intelligence platform
                </span>
                <span aria-hidden className="hidden h-px flex-1 seam sm:block" />
              </div>

              <div className="engraved mb-4">Est. Missouri · Operating since 2024</div>

              <h1 className="text-balance text-5xl font-semibold leading-[1.02] tracking-[-0.03em] md:text-6xl lg:text-[4.5rem]">
                <span className="block text-platinum">Run your entire</span>
                <span className="block text-platinum">organization from</span>
                <span className="relative block text-gradient-blue">
                  one intelligent platform.
                  <span
                    aria-hidden
                    className="pointer-events-none absolute -bottom-2 left-0 h-[2px] w-[62%]"
                    style={{
                      background:
                        "linear-gradient(90deg, oklch(0.74 0.20 248 / 0.95), oklch(0.96 0.004 250 / 0.6) 55%, transparent)",
                      boxShadow: "0 0 22px oklch(0.62 0.215 252 / 0.75)",
                    }}
                  />
                </span>
              </h1>

              <p className="mt-8 max-w-xl text-pretty text-base leading-[1.85] text-silver-dim md:text-lg">
                Most organizations run on six vendors that don't fully talk to
                each other — a CRM, a website platform, a scheduler, an email
                tool, a phone system, and a productivity suite. Six logins, six
                invoices, six roadmaps, and a team stitching the data by hand.
                Apex is one connected operating platform underneath all of it:
                replacing what overlaps, integrating what stays, so your team
                runs the work instead of managing tools.
              </p>

              <div className="mt-10 flex flex-wrap items-center gap-3">
                <CTAButton to="/contact">Build Your Platform</CTAButton>
                <CTAButton to="/capabilities" variant="ghost">
                  Explore Capabilities
                </CTAButton>
              </div>

              <div className="mt-12 grid max-w-xl grid-cols-3 gap-3">
                {[
                  { n: "1", l: "Platform · one login" },
                  { n: "10+", l: "Modules · one roadmap" },
                  { n: "24/7", l: "Always answering" },
                ].map((s) => (
                  <div key={s.l} className="plinth">
                    <div className="font-display text-3xl font-semibold leading-none text-platinum">
                      {s.n}
                    </div>
                    <div className="engraved mt-3 leading-relaxed">{s.l}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="relative animate-float-up [animation-delay:120ms]">
              <div aria-hidden className="pointer-events-none absolute -inset-6 rounded-[2rem] bg-primary/10 blur-3xl" />
              <EcosystemDiagram variant="compact" className="relative" />
            </div>
          </div>
        </div>

        {/* Credential rail — a slow, quiet statement of scope */}
        <div className="relative border-y border-white/[0.06] bg-white/[0.012] py-4 backdrop-blur-sm">
          <div aria-hidden className="pointer-events-none absolute inset-y-0 left-0 w-32 bg-gradient-to-r from-background to-transparent z-10" />
          <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 w-32 bg-gradient-to-l from-background to-transparent z-10" />
          <div className="rail-track">
            {[0, 1].map((dup) => (
              <div key={dup} className="flex shrink-0 items-center">
                {[
                  "Owned source code",
                  "Role-based access · audit logged",
                  "Encrypted in transit & at rest",
                  "Quarterly platform improvement",
                  "No exit fees · full data portability",
                  "One accountable engineering team",
                  "Managed cloud infrastructure",
                ].map((t) => (
                  <span key={dup + t} className="flex items-center">
                    <span className="engraved whitespace-nowrap px-8">{t}</span>
                    <span aria-hidden className="h-1 w-1 rounded-full bg-primary/60" />
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* INDUSTRIES */}
      <Section className="border-t border-white/[0.06]">
        <SectionHeader
          eyebrow="Industries we serve"
          title="One platform, calibrated to your sector."
          description="Discovery tailors the modules, language, and workflows to the operational realities of your industry."
        />
        <div className="mt-12 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          {industries.map((i) => (
            <div
              key={i.name}
              className="group flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.015] px-4 py-3.5 transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:bg-primary/[0.04]"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-white/10 bg-white/[0.02] text-primary transition-colors group-hover:border-primary/40 group-hover:bg-primary/10">
                <i.icon className="h-4 w-4" />
              </span>
              <span className="truncate text-sm font-medium text-silver group-hover:text-silver-bright">
                {i.name}
              </span>
            </div>
          ))}
        </div>
      </Section>

      {/* APEX THESIS */}
      <Section className="border-t border-white/[0.06]">
        <SectionHeader
          eyebrow="The Apex thesis"
          title="You don't need another tool. You need the layer that connects the ones you already have."
          description="Every leadership team we meet is paying for a CRM, a website platform, a scheduler, an email tool, a phone system, and a productivity suite — and still stitching data between them by hand. Apex is the operating layer underneath: it replaces the tools that overlap, integrates the ones that stay, and gives your team one place to run the work."
        />
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {[
            { icon: Layers, title: "Replace what overlaps, keep what works", body: "Discovery audits your current stack. We migrate off tools Apex replaces — and integrate the ones (Microsoft 365, your ERP, your accounting system) that stay best-in-class. Nothing gets ripped out until the replacement is running." },
            { icon: ShieldCheck, title: "Engineered as one system, not glued together", body: "Shared identity, shared data, and shared automation across every module. No brittle Zaps between vendors, no duplicate customer records, no finger-pointing when something breaks — one team owns the whole platform." },
            { icon: Sparkles, title: "A partner, not another vendor", body: "One accountable team owns the platform, from Discovery through year three. Quarterly improvement is included — your system gets sharper each cycle instead of drifting between renewal negotiations." },
          ].map((b) => (
            <div key={b.title} className="rounded-2xl surface-card surface-card-hover p-7">
              <div className="mb-5 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-primary/30 bg-primary/10 text-primary">
                <b.icon className="h-5 w-5" />
              </div>
              <h3 className="font-display text-lg font-semibold text-silver-bright">{b.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-silver-dim">{b.body}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* PLATFORM CAPABILITIES */}
      <Section className="border-t border-white/[0.06]">
        <SectionHeader
          eyebrow="Platform capabilities"
          title="Six connected modules. One operating system."
          description="Every Apex product runs on the same architecture, identity, and automation layer."
        />
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { icon: PenTool, name: "Digital Presence", body: "Premium websites, SEO, local discovery, landing pages, brand systems, conversion optimization." },
            { icon: Sparkles, name: "Customer Engagement", body: "AI receptionist, AI phone, SMS, email, live chat, scheduling, review automation." },
            { icon: Building2, name: "Operations Platform", body: "CRM, workflow automation, scheduling, dispatch, customer portal, team portal, invoicing." },
            { icon: Search, name: "Business Intelligence", body: "Executive dashboards, revenue analytics, KPIs, forecasting, AI decision support, reporting." },
            { icon: Cpu, name: "Engineering", body: "Custom software, AI systems, API integrations, internal platforms, mobile apps, automation engines." },
            { icon: ShieldCheck, name: "Infrastructure", body: "Cloud hosting, security, monitoring, identity, backups, disaster recovery, managed infra." },
          ].map((c) => (
            <Link
              key={c.name}
              to="/capabilities"
              className="group relative overflow-hidden rounded-2xl surface-card surface-card-hover p-7"
            >
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-primary/30 bg-primary/10 text-primary">
                <c.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-5 font-display text-xl font-semibold text-silver-bright">{c.name}</h3>
              <p className="mt-2 text-sm leading-relaxed text-silver-dim">{c.body}</p>
              <div className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-primary opacity-80 transition-opacity group-hover:opacity-100">
                Explore <ArrowUpRight className="h-3.5 w-3.5" />
              </div>
            </Link>
          ))}
        </div>
      </Section>

      {/* IMPLEMENTATION TIMELINE */}
      <Section className="border-t border-white/[0.06]">
        <SectionHeader
          eyebrow="Implementation timeline"
          title="From Discovery to launched platform — in weeks, not quarters."
          description="A predictable, instrumented delivery cadence with checkpoints your leadership can see in real time."
        />
        <div className="mt-12 relative">
          <div aria-hidden className="absolute left-4 top-2 bottom-2 w-px bg-gradient-to-b from-primary/40 via-white/10 to-transparent md:left-1/2" />
          <div className="space-y-6">
            {timeline.map((t, i) => (
              <div
                key={t.title}
                className={`relative grid md:grid-cols-2 md:gap-12 ${i % 2 === 1 ? "md:[direction:rtl]" : ""}`}
              >
                <div className={`pl-12 md:pl-0 ${i % 2 === 1 ? "md:pr-12 md:text-right" : "md:pl-0 md:pr-12 md:text-right"} [direction:ltr]`}>
                  <div className="surface-card rounded-2xl p-6">
                    <div className="font-mono text-xs uppercase tracking-[0.16em] text-primary/80">
                      {t.week}
                    </div>
                    <h3 className="mt-2 font-display text-xl font-semibold text-silver-bright">
                      {t.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-silver-dim">{t.body}</p>
                  </div>
                </div>
                <div aria-hidden className="absolute left-4 top-7 -translate-x-1/2 md:left-1/2">
                  <span className="flex h-3 w-3 items-center justify-center rounded-full bg-primary shadow-[0_0_16px_3px_oklch(0.62_0.215_252_/_0.6)]" />
                </div>
                <div className="hidden md:block" />
              </div>
            ))}
          </div>
        </div>
      </Section>

      {/* TRUST PREVIEW */}
      <Section className="border-t border-white/[0.06]">
        <div className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-gradient-to-br from-[oklch(0.13_0.01_252)] via-[oklch(0.10_0.008_252)] to-[oklch(0.10_0.02_252)] p-10 md:p-16">
          <div aria-hidden className="absolute -right-32 -top-32 h-80 w-80 rounded-full bg-primary/15 blur-3xl" />
          <Quote className="h-10 w-10 text-primary/60" />
          <blockquote className="mt-6 max-w-3xl text-balance text-2xl font-medium leading-snug text-silver-bright md:text-3xl">
            Apex is currently onboarding founding organizations. Verified case studies and customer results will appear here as implementations go live.
          </blockquote>
          <div className="mt-8 flex items-center justify-between gap-6 flex-wrap">
            <div className="text-sm text-silver-dim">Founding cohort · 2026</div>
            <Link to="/proof" className="inline-flex items-center gap-2 text-sm font-semibold text-primary">
              See our trust center <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </Section>

      {/* FAQ */}
      <Section className="border-t border-white/[0.06]">
        <SectionHeader
          eyebrow="Frequently asked"
          title="What leaders ask before Discovery."
        />
        <div className="mt-12 mx-auto max-w-3xl divide-y divide-white/[0.07] rounded-2xl border border-white/[0.07] bg-white/[0.015]">
          {faqs.map((f, i) => (
            <FAQItem key={f.q} q={f.q} a={f.a} defaultOpen={i === 0} />
          ))}
        </div>
      </Section>

      {/* FINAL CTA */}
      <ProofStrip />

      <Section className="pb-32">
        <div className="relative overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-br from-[oklch(0.14_0.04_252)] to-[oklch(0.08_0.02_252)] p-10 text-center md:p-20">
          <div aria-hidden className="absolute inset-0 grid-bg opacity-50" />
          <div aria-hidden className="absolute -top-32 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-primary/25 blur-[100px]" />
          <div className="relative">
            <div className="chip-blue mx-auto mb-6 inline-flex">
              <Rocket className="h-3.5 w-3.5" /> Build with Apex
            </div>
            <h2 className="mx-auto max-w-3xl text-balance text-3xl font-semibold tracking-tight text-silver-bright md:text-5xl">
              See what your stack looks like on one platform.
            </h2>
            <p className="mx-auto mt-5 max-w-xl text-pretty text-silver-dim md:text-lg">
              The Discovery Builder maps your current tools, models the right Apex tier, and estimates the ROI of consolidating — in about two minutes, no call required.
            </p>
            <div className="mt-10 flex flex-wrap justify-center gap-3">
              <CTAButton to="/contact">Build Your Platform</CTAButton>
              <CTAButton to="/platform" variant="ghost">See the Ecosystem</CTAButton>
            </div>
          </div>
        </div>
      </Section>
    </>
  );
}

function FAQItem({ q, a, defaultOpen = false }: { q: string; a: string; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-6 px-6 py-5 text-left transition-colors hover:bg-white/[0.02]"
      >
        <span className="text-base font-semibold text-silver-bright md:text-lg">{q}</span>
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/10 text-silver">
          {open ? <Minus className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
        </span>
      </button>
      {open && (
        <div className="px-6 pb-6 -mt-1 animate-fade-in">
          <p className="text-sm leading-relaxed text-silver-dim md:text-base">{a}</p>
        </div>
      )}
    </div>
  );
}
