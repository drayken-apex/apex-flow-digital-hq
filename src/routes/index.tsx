import { createFileRoute, Link } from "@tanstack/react-router";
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
} from "lucide-react";
import { CTAButton, Section, SectionHeader } from "@/components/site/Section";
import { EcosystemDiagram } from "@/components/site/EcosystemDiagram";
import { ProofStrip } from "@/components/site/ProofStrip";
import { SpecPlate, SectorIndex, Ledger, MetricRow, Dossier } from "@/components/site/ApexSystem";
import {
  HeroField,
  JourneyFlow,
  Disclosure,
  SplitCompare,
  ClosingInvitation,
  Reveal,
} from "@/components/site/ApexNarrative";
import { PersonalHome } from "@/components/site/PersonalHome";
import { usePersonalLens } from "@/lib/personal-lens";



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

const journey = [
  {
    stage: "Stage 01 · The situation",
    title: "The business is growing faster than the systems under it.",
    body: "Leads arrive in five places. Scheduling lives in a calendar nobody trusts. The phone rings while the crew is on a roof. Growth stops being a revenue problem and becomes an operations problem.",
  },
  {
    stage: "Stage 02 · The bottleneck",
    title: "Six vendors, six roadmaps, one team stitching data by hand.",
    body: "Every tool is individually fine and collectively expensive. Nobody owns the seams between them, so the seams are where work — and revenue — quietly leaks out.",
  },
  {
    stage: "Stage 03 · The strategy",
    title: "Discovery maps the stack before a line of code is written.",
    body: "We audit what you pay for, what your team actually uses, and what the overlap costs. You leave Discovery with an architecture, a tier, and a written scope — not a proposal full of adjectives.",
  },
  {
    stage: "Stage 04 · Implementation",
    title: "One connected platform, stood up in weeks.",
    body: "Website, CRM, AI reception, scheduling, automation, and analytics on shared identity and shared data. Legacy tools are migrated on your timeline; nothing is cut over until the replacement is running.",
  },
  {
    stage: "Stage 05 · Optimization",
    title: "Instrumented from day one, sharpened every quarter.",
    body: "Every event is measured, so improvement is a decision rather than an opinion. Quarterly platform work is included in the engagement, not sold back to you as a change order.",
  },
  {
    stage: "Stage 06 · Compounding",
    title: "The platform gets more valuable the longer you run it.",
    body: "New modules, new automations, and AI decision support extend the same architecture. You add capability without adding vendors, logins, or migrations.",
  },
];

function Seam() {
  return (
    <div aria-hidden className="relative h-px w-full">
      <span className="apex-seam-top" />
    </div>
  );
}

function Home() {
  const lens = usePersonalLens();
  return (
    <>
      {/* ══ ACT I — WHO ARE THEY (signed in: who YOU are) ══ */}
      <PersonalHome />
      <section className={`relative overflow-hidden ${lens ? "hidden" : ""}`}>

        <div aria-hidden className="pointer-events-none absolute inset-0 [background:var(--gradient-hero)]" />
        <div aria-hidden className="apex-mesh" />
        <div aria-hidden className="apex-aurora" />
        <div
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-0 h-[620px] w-[620px] -translate-x-1/2 rounded-full bg-primary/15 blur-[130px]"
        />
        <div className="container-page relative pt-20 pb-20 md:pt-28 md:pb-28 lg:pt-32">
          <div className="grid items-center gap-14 lg:grid-cols-[1.12fr_1fr] lg:gap-16">
            <div className="animate-float-up">
              <div className="mb-7 flex items-center gap-4">
                <span className="chip case-platinum inline-flex">
                  <span className="inline-block h-1.5 w-1.5 rounded-full bg-primary animate-pulse-glow" />
                  The operational intelligence platform
                </span>
                <span aria-hidden className="hidden h-px flex-1 seam sm:block" />
              </div>

              <div className="engraved mb-4">Est. Missouri · Operating since 2026</div>

              <h1 className="text-platinum text-balance text-[2.35rem] font-semibold leading-[1.05] tracking-[-0.03em] sm:text-5xl sm:leading-[1.02] md:text-6xl lg:text-[4.5rem]">
                <span className="block">Run your entire</span>
                <span className="block">organization from</span>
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
                Apex replaces the six disconnected vendors most organizations run
                on — CRM, website, scheduler, email, phone, productivity — with
                one engineered operating layer. What overlaps gets replaced. What
                works gets integrated. Your team runs the work instead of
                managing tools.
              </p>

              <div className="mt-10 flex flex-wrap items-center gap-3">
                <CTAButton to="/contact">Book a Discovery Consultation</CTAButton>
                <CTAButton to="/platform" variant="ghost">
                  See how the platform works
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

            {/* Interactive centerpiece — a live lattice of connected operations */}
            <div className="relative animate-float-up [animation-delay:120ms]">
              <div
                aria-hidden
                className="pointer-events-none absolute -inset-8 rounded-[2.5rem] bg-primary/10 blur-3xl"
              />
              <div className="relative overflow-hidden rounded-[1.75rem] border border-white/[0.07] bg-[oklch(0.09_0.015_252_/_0.55)] backdrop-blur-xl shadow-[0_50px_120px_-60px_oklch(0_0_0_/_1)]">
                <div className="absolute inset-0">
                  <HeroField />
                </div>
                <div className="relative p-6 md:p-7">
                  <div className="flex items-center justify-between gap-4">
                    <div className="engraved">Live operating layer</div>
                    <div className="engraved">Shared identity · shared data</div>
                  </div>
                  <div className="mt-5">
                    <EcosystemDiagram variant="compact" className="relative" />
                  </div>
                </div>
              </div>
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


      <Seam />

      {/* ══ ACT II — THEY UNDERSTAND MY BUSINESS ══ */}
      <Section>
        <SectionHeader
          index={1}
          eyebrow="Industries we serve"
          title="One platform, calibrated to your sector."
          description="Discovery tailors the modules, language, and workflows to the operational realities of your industry."
        />
        <div className="mt-14">
          <SectorIndex items={industries} to="/industries" />
        </div>
      </Section>

      <Seam />

      {/* ══ THE STORY — challenge → bottleneck → strategy → growth ══ */}
      <section className="relative overflow-hidden py-20 md:py-28">
        <div aria-hidden className="apex-wash top-0" />
        <div
          aria-hidden
          className="pointer-events-none absolute right-[-10%] top-1/3 h-[420px] w-[420px] rounded-full bg-primary/[0.07] blur-[130px]"
        />
        <div className="container-page relative">
          <SectionHeader
            index={2}
            eyebrow="How this actually goes"
            title="Six stages between where you are and a platform that compounds."
            description="Not a sales process. An engineering sequence — the same one every Apex engagement follows, drawn end to end so you can see exactly where your organization enters it."
          />
          <div className="mt-16">
            <JourneyFlow stops={journey} />
          </div>
        </div>
      </section>
      <Seam />

      {/* ══ ACT III — THEY'RE DIFFERENT ══ */}
      <Section>
        <SectionHeader
          index={3}
          eyebrow="The Apex thesis"
          title="You don't need another tool. You need the layer that connects the ones you already have."
          description="Every leadership team we meet is paying for a CRM, a website platform, a scheduler, an email tool, a phone system, and a productivity suite — and still stitching data between them by hand. Apex is the operating layer underneath: it replaces the tools that overlap, integrates the ones that stay, and gives your team one place to run the work."
        />
        <div className="mt-14 grid gap-5 md:grid-cols-3">
          {[
            { icon: Layers, title: "Replace what overlaps, keep what works", meta: "Stack audit", body: "Discovery audits your current stack. We migrate off tools Apex replaces — and integrate the ones (Microsoft 365, your ERP, your accounting system) that stay best-in-class. Nothing gets ripped out until the replacement is running." },
            { icon: ShieldCheck, title: "Engineered as one system, not glued together", meta: "Shared architecture", body: "Shared identity, shared data, and shared automation across every module. No brittle Zaps between vendors, no duplicate customer records, no finger-pointing when something breaks — one team owns the whole platform." },
            { icon: Sparkles, title: "A partner, not another vendor", meta: "Quarterly cadence", body: "One accountable team owns the platform, from Discovery through year three. Quarterly improvement is included — your system gets sharper each cycle instead of drifting between renewal negotiations." },
          ].map((b, i) => (
            <SpecPlate
              key={b.title}
              index={i + 1}
              icon={b.icon}
              title={b.title}
              body={b.body}
              meta={b.meta}
            />
          ))}
        </div>

        {/* Before / after — the difference made legible */}
        <div className="mt-20">
          <div className="engraved mb-8">Operating reality · before Apex / after Apex</div>
          <SplitCompare
            beforeLabel="Six vendors"
            afterLabel="One platform"
            before={[
              "Leads land in a form, an inbox, a voicemail, and two DMs — nobody knows the real number.",
              "Customer records duplicated across CRM, scheduler, and invoicing.",
              "Missed calls after hours become tomorrow's competitor's job.",
              "Reporting means exporting spreadsheets from four dashboards.",
              "Every renewal is a separate negotiation with a separate roadmap.",
            ]}
            after={[
              "Every lead enters one pipeline, attributed to its source, routed automatically.",
              "One customer record, shared by every module and every team.",
              "AI reception answers, qualifies, and books — around the clock.",
              "One executive dashboard, instrumented at the event level.",
              "One accountable engineering team and one quarterly improvement cadence.",
            ]}
          />
        </div>
      </Section>

      <Seam />

      {/* ══ ACT IV — THEY CAN HELP ME ══ */}
      <Section>
        <SectionHeader
          index={4}
          eyebrow="Platform capabilities"
          title="Six connected modules. One operating system."
          description="Every Apex product runs on the same architecture, identity, and automation layer."
        />
        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { icon: PenTool, name: "Digital Presence", meta: "Module 01", body: "Premium websites, SEO, local discovery, landing pages, brand systems, conversion optimization." },
            { icon: Sparkles, name: "Customer Engagement", meta: "Module 02", body: "AI receptionist, AI phone, SMS, email, live chat, scheduling, review automation." },
            { icon: Building2, name: "Operations Platform", meta: "Module 03", body: "CRM, workflow automation, scheduling, dispatch, customer portal, team portal, invoicing." },
            { icon: Search, name: "Business Intelligence", meta: "Module 04", body: "Executive dashboards, revenue analytics, KPIs, forecasting, AI decision support, reporting." },
            { icon: Cpu, name: "Engineering", meta: "Module 05", body: "Custom software, AI systems, API integrations, internal platforms, mobile apps, automation engines." },
            { icon: ShieldCheck, name: "Infrastructure", meta: "Module 06", body: "Cloud hosting, security, monitoring, identity, backups, disaster recovery, managed infra." },
          ].map((c, i) => (
            <SpecPlate
              key={c.name}
              index={i + 1}
              icon={c.icon}
              title={c.name}
              body={c.body}
              meta={c.meta}
              to="/capabilities"
            />
          ))}
        </div>
      </Section>
      <Seam />

      {/* ══ ACT V — I TRUST THEM ══ */}
      <Section>
        <SectionHeader
          index={5}
          eyebrow="Implementation timeline"
          title="From Discovery to launched platform — in weeks, not quarters."
          description="A predictable, instrumented delivery cadence with checkpoints your leadership can see in real time."
        />
        <div className="mt-14">
          <Ledger rows={timeline} />
          <MetricRow
            className="mt-16"
            items={[
              { value: "2–5", label: "Weeks · Starter & Growth", note: "Core platform live" },
              { value: "5–12", label: "Weeks · Professional & Enterprise", note: "Full operating layer live" },

              { value: "10+", label: "Modules available", note: "One roadmap, one login" },
              { value: "0", label: "Exit fees", note: "Full data portability" },
            ]}
          />
        </div>
      </Section>

      <Seam />

      {/* TRUST PREVIEW */}
      <Section>
        <Dossier label="06 / Standing">
          <Quote className="h-9 w-9 text-primary/60" />
          <blockquote className="mt-7 max-w-3xl text-balance font-display text-2xl font-medium leading-[1.28] tracking-[-0.02em] text-platinum md:text-[2.125rem]">
            Apex is currently onboarding founding organizations. Verified case
            studies and customer results will appear here as implementations go
            live.
          </blockquote>
          <div className="mt-10 flex flex-wrap items-center justify-between gap-6">
            <div className="engraved">Founding cohort · 2026</div>
            <Link
              to="/proof"
              className="group inline-flex items-center gap-2 text-sm font-semibold text-primary"
            >
              See our trust center
              <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          </div>
        </Dossier>
      </Section>

      <Seam />

      {/* FAQ */}
      <Section>
        <SectionHeader
          index={7}
          eyebrow="Frequently asked"
          title="What leaders ask before Discovery."
        />
        <Reveal className="mt-14 mx-auto max-w-3xl overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.012] shadow-[0_24px_60px_-32px_oklch(0_0_0_/_0.9)] divide-y divide-white/[0.06]">
          {faqs.map((f, i) => (
            <Disclosure key={f.q} q={f.q} a={f.a} defaultOpen={i === 0} />
          ))}
        </Reveal>
      </Section>

      {/* ══ ACT VI — I WANT TO TALK TO THEM ══ */}
      <ProofStrip />

      <Section className="pb-32">
        <ClosingInvitation
          eyebrow="Build with Apex"
          title="See what your stack looks like on one platform."
          body="Discovery maps your current tools, models the right Apex tier, and puts the architecture and investment in writing — before anything is built."
          primary={{ to: "/contact", label: "Book a Discovery Consultation" }}
          secondary={{ to: "/platform", label: "See the ecosystem" }}
        />
      </Section>
    </>
  );

}
