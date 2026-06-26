import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowUpRight,
  Compass,
  Workflow,
  Layers,
  Sparkles,
  ShieldCheck,
  BookOpen,
  Quote,
} from "lucide-react";
import logoAsset from "@/assets/apex-logo.png.asset.json";
import { CTAButton, Section, SectionHeader } from "@/components/site/Section";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Apex Flow Solutions — One Platform. Every System Your Business Needs." },
      {
        name: "description",
        content:
          "Apex unifies AI, automation, communications, CRM, analytics, websites, customer experiences, and custom software into one connected business operating platform.",
      },
      { property: "og:title", content: "Apex Flow Solutions — One Operating Platform" },
      {
        property: "og:description",
        content:
          "Replace fragmented subscriptions with one intelligent business operating platform.",
      },
      { property: "og:url", content: "/" },
    ],
    links: [{ rel: "canonical", href: "/" }],
  }),
  component: Home,
});

const quickLinks = [
  { to: "/how-it-works", label: "How It Works", icon: Workflow, body: "The Apex implementation process, end to end." },
  { to: "/capabilities", label: "Capabilities", icon: Layers, body: "Every product inside the platform." },
  { to: "/ecosystem", label: "The Apex Ecosystem", icon: Sparkles, body: "How every capability connects." },
  { to: "/flow-pillars", label: "Flow Pillars", icon: Compass, body: "Where your organization fits today." },
  { to: "/our-approach", label: "Our Approach", icon: ShieldCheck, body: "The principles behind the platform." },
  { to: "/knowledge", label: "Knowledge", icon: BookOpen, body: "Guides, articles, and resources." },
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
        <div className="container-page relative pt-20 pb-24 md:pt-28 md:pb-32 lg:pt-32">
          <div className="mx-auto max-w-3xl text-center animate-float-up">
            <div className="chip mb-6 inline-flex">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-primary animate-pulse-glow" />
              The operational intelligence platform
            </div>
            <h1 className="text-balance text-5xl font-semibold leading-[1.05] tracking-tight text-silver-bright md:text-6xl lg:text-7xl">
              One Platform.{" "}
              <span className="text-gradient-blue">Every system your business needs.</span>
            </h1>
            <p className="mt-6 text-pretty text-lg leading-relaxed text-silver-dim md:text-xl">
              Apex unifies AI, automation, communications, CRM, analytics,
              websites, customer experiences, and custom software into one
              connected business operating platform — replacing the dozens of
              disconnected subscriptions you stitched together to get here.
            </p>
            <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
              <CTAButton to="/build">Build Your Platform</CTAButton>
              <CTAButton to="/capabilities" variant="ghost">
                Explore Capabilities
              </CTAButton>
            </div>
          </div>
        </div>
      </section>

      {/* SHORT COMPANY INTRODUCTION */}
      <Section>
        <div className="grid items-center gap-12 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <div className="chip-blue mb-5">The Apex thesis</div>
            <h2 className="text-balance text-3xl font-semibold tracking-tight text-silver-bright md:text-5xl">
              Businesses shouldn't have to stitch together their own software stack.
            </h2>
            <p className="mt-5 text-pretty text-lg leading-relaxed text-silver-dim">
              The modern business runs on twenty disconnected tools that don't
              talk to each other. Apex replaces that fragmentation with one
              intelligent operating platform — engineered to the standards of
              the software companies you admire, operated like a long-term
              partner.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/our-approach"
                className="inline-flex items-center gap-2 text-sm font-semibold text-primary"
              >
                Read our approach <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
          <div className="relative">
            <div aria-hidden className="pointer-events-none absolute -inset-8 rounded-[2rem] bg-primary/15 blur-3xl" />
            <div className="relative grid place-items-center rounded-3xl border border-white/[0.08] bg-gradient-to-b from-[oklch(0.13_0.01_252)] to-[oklch(0.07_0.006_252)] p-12 shadow-elevated">
              <img src={logoAsset.url} alt="Apex Flow Solutions logo" className="w-48 md:w-56" />
            </div>
          </div>
        </div>
      </Section>

      {/* WHY APEX */}
      <Section className="border-t border-white/[0.06]">
        <SectionHeader
          eyebrow="Why Apex"
          title="One platform. Connected systems. Compounding intelligence."
          description="Every capability Apex ships becomes a permanent part of one connected operating system — engineered, documented, and improved on a single roadmap."
          align="center"
        />
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {[
            { title: "One platform, not ten subscriptions", body: "Website, CRM, AI, automation, analytics, portals — unified under one architecture and one accountable team." },
            { title: "Enterprise-grade engineering", body: "Documented, observable, and reversible by design. Built to the standards Stripe, Linear, and Vercel set." },
            { title: "Long-term partnership", body: "We measure success in years. Quarterly improvement is included — your platform gets sharper, not staler." },
          ].map((b) => (
            <div key={b.title} className="rounded-2xl surface-card p-7">
              <h3 className="font-display text-lg font-semibold text-silver-bright">{b.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-silver-dim">{b.body}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* QUICK LINKS */}
      <Section className="border-t border-white/[0.06]">
        <SectionHeader
          eyebrow="Choose your path"
          title="Learn exactly what you came to learn."
          description="The Apex website is organized so visitors can go straight to the topic that matters to them."
        />
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {quickLinks.map((q) => (
            <Link
              key={q.to}
              to={q.to}
              className="group relative overflow-hidden rounded-2xl surface-card surface-card-hover p-7"
            >
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-primary/30 bg-primary/10 text-primary">
                <q.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-5 font-display text-xl font-semibold text-silver-bright">{q.label}</h3>
              <p className="mt-2 text-sm leading-relaxed text-silver-dim">{q.body}</p>
              <div className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-primary opacity-80 transition-opacity group-hover:opacity-100">
                Open <ArrowUpRight className="h-3.5 w-3.5" />
              </div>
            </Link>
          ))}
        </div>
      </Section>

      {/* TRUST PREVIEW */}
      <Section className="border-t border-white/[0.06]">
        <div className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-gradient-to-br from-[oklch(0.13_0.01_252)] via-[oklch(0.10_0.008_252)] to-[oklch(0.10_0.02_252)] p-10 md:p-16">
          <div aria-hidden className="absolute -right-32 -top-32 h-80 w-80 rounded-full bg-primary/15 blur-3xl" />
          <Quote className="h-10 w-10 text-primary/60" />
          <blockquote className="mt-6 max-w-3xl text-balance text-2xl font-medium leading-snug text-silver-bright md:text-3xl">
            "Apex treats our organization like a long-term partnership — not a ticket queue. Every system they've built keeps working a year later."
          </blockquote>
          <div className="mt-8 flex items-center justify-between gap-6 flex-wrap">
            <div className="text-sm text-silver-dim">Founding partner · early access · 2026</div>
            <Link to="/proof" className="inline-flex items-center gap-2 text-sm font-semibold text-primary">
              See the full Proof center <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </Section>

      {/* FINAL CTA */}
      <Section className="pb-32">
        <div className="relative overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-br from-[oklch(0.14_0.04_252)] to-[oklch(0.08_0.02_252)] p-10 text-center md:p-20">
          <div aria-hidden className="absolute inset-0 grid-bg opacity-50" />
          <div className="relative">
            <h2 className="mx-auto max-w-3xl text-balance text-3xl font-semibold tracking-tight text-silver-bright md:text-5xl">
              Start with Discovery.
            </h2>
            <p className="mx-auto mt-5 max-w-xl text-pretty text-silver-dim md:text-lg">
              Discovery is how every Apex relationship begins. We learn your
              organization, your goals, and where we can help — before anything
              else.
            </p>
            <div className="mt-10 flex flex-wrap justify-center gap-3">
              <CTAButton to="/consultation">Start Discovery</CTAButton>
              <CTAButton to="/how-it-works" variant="ghost">See how it works</CTAButton>
            </div>
          </div>
        </div>
      </Section>
    </>
  );
}
