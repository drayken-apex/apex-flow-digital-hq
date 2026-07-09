import { createFileRoute, Link } from "@tanstack/react-router";
import {
  BookOpen,
  Bot,
  TrendingUp,
  Search,
  Database,
  Heart,
  Workflow,
  ClipboardList,
  Globe,
  FileText,
  Video,
  Download,
  GraduationCap,
  Wrench,
} from "lucide-react";
import { CTAButton, PageHero, Section, SectionHeader } from "@/components/site/Section";

export const Route = createFileRoute("/resources")({
  head: () => ({
    meta: [
      { title: "Knowledge Center — Apex Flow Solutions" },
      {
        name: "description",
        content:
          "The Apex Knowledge Center — playbooks, calculators, videos, templates, and guides across website development, AI automation, growth, and operations.",
      },
      { property: "og:title", content: "Knowledge Center — Apex Flow Solutions" },
      {
        property: "og:description",
        content:
          "A growing library of playbooks, calculators, videos, and templates for organizations of every size — businesses, nonprofits, churches, municipalities, healthcare, education, and manufacturers.",
      },
      { property: "og:url", content: "https://www.apexflowsolutions.org/resources" },
      { property: "og:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
      { name: "twitter:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
    ],
    links: [{ rel: "canonical", href: "https://www.apexflowsolutions.org/resources" }],
  }),
  component: KnowledgeCenter,
});

const categories = [
  { icon: Globe, t: "Website Development", c: "Design, build, launch, optimize." },
  { icon: Bot, t: "AI Automation", c: "Voice agents, communication, intelligence." },
  { icon: TrendingUp, t: "Business Growth", c: "Acquisition, retention, expansion." },
  { icon: Search, t: "SEO", c: "Local search, technical SEO, content." },
  { icon: Database, t: "CRM", c: "Pipelines, segmentation, reporting." },
  { icon: Heart, t: "Customer Experience", c: "Speed-to-lead, follow-up, reviews." },
  { icon: Workflow, t: "Automation", c: "Workflows, integrations, ops." },
  { icon: ClipboardList, t: "Planning", c: "Roadmaps, scoping, prioritization." },
];

const formats = [
  {
    icon: FileText,
    t: "Articles & Playbooks",
    b: "Deep-dive guides on the specific systems we deploy for customers.",
    soon: false,
  },
  {
    icon: Wrench,
    t: "Calculators",
    b: "ROI estimators, missed-call math, and other interactive tools.",
    soon: false,
    href: "/roi-calculator",
    cta: "Try the ROI Calculator",
  },
  {
    icon: GraduationCap,
    t: "Mini-courses",
    b: "Short, focused walkthroughs — under 20 minutes each.",
    soon: true,
  },
  {
    icon: Video,
    t: "Videos",
    b: "Live walkthroughs of real Apex deployments and customer journeys.",
    soon: true,
  },
  {
    icon: Download,
    t: "Templates",
    b: "Plug-and-play SMS scripts, intake forms, and CRM pipeline stages.",
    soon: true,
  },
  {
    icon: BookOpen,
    t: "Downloadable Guides",
    b: "Print-ready PDFs to share internally with your team.",
    soon: true,
  },
];

const featured = [
  {
    cat: "Customer Experience",
    title: "Why speed-to-lead is the #1 revenue lever for any organization that answers inquiries",
    sub: "How sub-10-second response time changes your conversion and constituent-experience math.",
    href: "/experience/ai-call",
    cta: "Watch the experience",
  },
  {
    cat: "Website Development",
    title: "From blank canvas to launched website — the 11-stage journey",
    sub: "An interactive walkthrough of Apex's website build process.",
    href: "/experience/website-build",
    cta: "Explore the build",
  },
  {
    cat: "Automation",
    title: "The 8-stage automation flow that runs your operations while you sleep",
    sub: "Lead → CRM → AI → scheduling → notification → follow-up → reviews → analytics.",
    href: "/experience/automation-flow",
    cta: "See the workflow",
  },
];

function KnowledgeCenter() {
  return (
    <>
      <PageHero
        eyebrow="Knowledge Center"
        title={<>Learn the systems before you buy the systems.</>}
        description="A growing library of playbooks, calculators, videos, and templates — organized by the things that actually move revenue."
      >
        <div className="flex flex-wrap gap-3">
          <CTAButton to="/contact">Build your solution</CTAButton>
          <CTAButton to="/contact" variant="ghost">
            Get notified
          </CTAButton>
        </div>
      </PageHero>

      {/* FEATURED */}
      <Section>
        <SectionHeader
          eyebrow="Featured experiences"
          title="Start with the interactive walkthroughs."
          description="The fastest way to understand what Apex actually does, without a sales call."
        />
        <div className="mt-12 grid gap-5 lg:grid-cols-3">
          {featured.map((f) => (
            <Link
              key={f.href}
              to={f.href}
              className="group relative overflow-hidden rounded-3xl surface-card surface-card-hover p-8"
            >
              <div
                aria-hidden
                className="pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full bg-primary/10 blur-3xl"
              />
              <div className="relative">
                <div className="chip-blue inline-flex">{f.cat}</div>
                <h3 className="mt-5 font-display text-xl font-semibold text-silver-bright">
                  {f.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-silver-dim">
                  {f.sub}
                </p>
                <div className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-primary">
                  {f.cta} →
                </div>
              </div>
            </Link>
          ))}
        </div>
      </Section>

      {/* CATEGORIES */}
      <Section className="border-t border-white/[0.06]">
        <SectionHeader
          eyebrow="Browse by topic"
          title="Organized by what moves the needle."
          description="Eight learning tracks. New content drops every few weeks."
        />
        <div className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((c) => (
            <div
              key={c.t}
              className="rounded-2xl surface-card surface-card-hover p-5"
            >
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-primary/12 text-primary">
                <c.icon className="h-5 w-5" />
              </div>
              <div className="mt-4 font-semibold text-silver-bright">{c.t}</div>
              <div className="mt-1 text-xs text-silver-dim">{c.c}</div>
              <div className="mt-3 text-[11px] uppercase tracking-[0.14em] text-primary/70">
                Coming soon
              </div>
            </div>
          ))}
        </div>
      </Section>

      {/* FORMATS */}
      <Section className="border-t border-white/[0.06]">
        <SectionHeader
          eyebrow="What you'll find"
          title="Formats for every learning style."
          description="Read, watch, calculate, or download — whatever helps you decide and deploy."
        />
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {formats.map((f) => {
            const inner = (
              <>
                <div className="flex items-center justify-between">
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-primary/12 text-primary">
                    <f.icon className="h-5 w-5" />
                  </div>
                  {f.soon ? (
                    <span className="text-[11px] uppercase tracking-[0.14em] text-silver-dim">
                      Coming soon
                    </span>
                  ) : (
                    <span className="chip-blue text-[11px]">Available now</span>
                  )}
                </div>
                <div className="mt-5 font-display text-lg font-semibold text-silver-bright">
                  {f.t}
                </div>
                <p className="mt-2 text-sm leading-relaxed text-silver-dim">{f.b}</p>
                {f.cta && (
                  <div className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary">
                    {f.cta} →
                  </div>
                )}
              </>
            );
            return f.href ? (
              <Link
                key={f.t}
                to={f.href}
                className="group rounded-2xl surface-card surface-card-hover p-7"
              >
                {inner}
              </Link>
            ) : (
              <div key={f.t} className="rounded-2xl surface-card p-7">
                {inner}
              </div>
            );
          })}
        </div>
      </Section>

      <Section className="pb-32 border-t border-white/[0.06]">
        <div className="rounded-3xl border border-primary/20 bg-gradient-to-br from-[oklch(0.14_0.04_252)] to-[oklch(0.08_0.02_252)] p-10 text-center md:p-16">
          <h2 className="text-3xl font-semibold text-silver-bright md:text-4xl">
            Want first access to new drops?
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-silver-dim">
            Tell us where to send the next playbook, calculator, or template.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <CTAButton to="/contact">Get notified</CTAButton>
            <CTAButton to="/contact" variant="ghost">
              Build your solution
            </CTAButton>
          </div>
        </div>
      </Section>
    </>
  );
}
