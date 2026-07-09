import { createFileRoute } from "@tanstack/react-router";
import certAsset from "@/assets/apex-mo-certificate.jpg.asset.json";
import {
  CTAButton,
  PageHero,
  Section,
  SectionHeader,
} from "@/components/site/Section";
import { Compass, Eye, Flag, Heart, Hammer, Sparkles } from "lucide-react";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About Apex Flow Solutions — The Team Behind the Platform" },
      {
        name: "description",
        content:
          "Apex Flow Solutions LLC is a Missouri-registered, founder-led AI-powered operations platform built for organizations of every size — businesses, nonprofits, churches, municipalities, healthcare, education, and manufacturers.",
      },
      { property: "og:title", content: "About — Apex Flow Solutions" },
      {
        property: "og:description",
        content:
          "Founder-led. Missouri-registered. Built to give every organization the operating platform normally reserved for venture-backed enterprises.",
      },
      { property: "og:url", content: "https://www.apexflowsolutions.org/about" },
      { property: "og:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
      { name: "twitter:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
    ],
    links: [{ rel: "canonical", href: "https://www.apexflowsolutions.org/about" }],
  }),
  component: AboutPage,
});

const values = [
  { icon: Heart, t: "Organization-first", b: "We treat the people your organization serves like our own — and judge every system by how they experience it." },
  { icon: Hammer, t: "Craft over speed", b: "We ship fast, but we ship right. Nothing leaves the studio that we wouldn't run ourselves." },
  { icon: Sparkles, t: "Intentional, not assembled", b: "Every page, every prompt, every workflow has a reason. If it doesn't earn its place, it's not there." },
  { icon: Compass, t: "Outcomes over outputs", b: "We measure success by the results your organization can point to — not deliverables shipped." },
];

function AboutPage() {
  return (
    <>
      <PageHero
        eyebrow="About Apex Flow Solutions"
        title={<>We build the technology serious organizations actually deserve.</>}
        description="Apex Flow Solutions was founded to give organizations of every kind — businesses, nonprofits, churches, municipalities, healthcare, education, and manufacturers — the kind of premium technology normally reserved for venture-backed startups. Without the venture-backed price tag, and without the agency runaround."
      >
        <div className="flex flex-wrap gap-3">
          <CTAButton to="/consultation">Start Discovery</CTAButton>
          <CTAButton to="/capabilities" variant="ghost">
            Explore Capabilities
          </CTAButton>
        </div>
      </PageHero>


      {/* Mission / Vision */}
      <Section>
        <div className="grid gap-6 lg:grid-cols-2">
          {[
            {
              icon: Flag,
              eyebrow: "Mission",
              t: "Help organizations communicate faster, automate the repetitive, and grow with confidence.",
              b: "Every system we ship should save time, improve the experience for the people you serve, strengthen operations, or sharpen your digital presence. If it doesn't do at least one, we don't build it.",
            },
            {
              icon: Eye,
              eyebrow: "Vision",
              t: "Become the operating system of the modern organization.",
              b: "We see a future where a lean team — in a business, a nonprofit, a school, a church, a clinic, or any organization — can operate with the polish and reach of a national brand, because their technology does the heavy lifting in the background.",
            },

          ].map((c) => (
            <div key={c.eyebrow} className="rounded-2xl surface-card p-8 md:p-10">
              <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-primary/30 bg-primary/10 text-primary">
                <c.icon className="h-5 w-5" />
              </div>
              <div className="text-xs font-semibold uppercase tracking-[0.18em] text-silver-dim">
                {c.eyebrow}
              </div>
              <h2 className="mt-2 font-display text-2xl font-semibold text-silver-bright md:text-3xl">
                {c.t}
              </h2>
              <p className="mt-4 text-pretty text-silver-dim">{c.b}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* Values */}
      <Section className="border-t border-white/[0.06]">
        <SectionHeader eyebrow="Values" title="Four principles. Non-negotiable." />
        <div className="mt-12 grid gap-5 sm:grid-cols-2">
          {values.map((v) => (
            <div key={v.t} className="rounded-2xl surface-card p-7">
              <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-primary/30 bg-primary/10 text-primary">
                <v.icon className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-semibold text-silver-bright">{v.t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-silver-dim">{v.b}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* Trust: Missouri LLC + Certificate */}
      <Section className="border-t border-white/[0.06]">
        <SectionHeader
          eyebrow="Trust & verification"
          title="A real company. Registered, accountable, owner-operated."
          description="In a market full of anonymous AI agencies and overseas resellers, we think proof of identity matters. Here's ours."
        />
        <div className="mt-12 grid items-start gap-12 lg:grid-cols-[1.05fr_1fr]">
          <div>
            <p className="text-pretty text-silver md:text-lg">
              Apex Flow Solutions LLC is a Limited Liability Company organized
              in the State of Missouri on June 25, 2026, under registration
              number <span className="font-mono text-silver-bright">LC014751477</span>,
              filed and certified by Secretary of State Denny Hoskins. The
              certificate to the right is the official, state-issued document
              of organization — verifiable in the Missouri Secretary of
              State's business registry.
            </p>
            <dl className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3">
              {[
                { k: "LLC", v: "Entity type" },
                { k: "Missouri", v: "State" },
                { k: "2026", v: "Founded" },
                { k: "LC014751477", v: "Registration #" },
                { k: "Branson, MO", v: "Headquarters" },
                { k: "USA", v: "Operated" },
              ].map((c) => (
                <div
                  key={c.v}
                  className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-4"
                >
                  <dt className="font-mono text-xs uppercase tracking-[0.14em] text-silver-dim">
                    {c.v}
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-silver-bright">
                    {c.k}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="mt-8 text-sm text-silver-dim">
              Why this matters: contracts, refunds, support escalations, and
              data-handling obligations all flow through a real U.S. legal
              entity — not a freelancer behind a logo.
            </p>
          </div>

          <div className="relative">
            <div
              aria-hidden
              className="pointer-events-none absolute -inset-6 rounded-3xl bg-primary/15 blur-3xl"
            />
            <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-white shadow-elevated">
              <img
                src={certAsset.url}
                alt="State of Missouri Certificate of Organization for Apex Flow Solutions LLC, LC014751477, signed by Secretary of State Denny Hoskins."
                className="block w-full"
                loading="lazy"
              />
            </div>
            <p className="mt-4 text-center text-xs text-silver-dim">
              Official State of Missouri Certificate of Organization · Issued June 25, 2026
            </p>
          </div>
        </div>
      </Section>


      <Section className="pb-32">
        <div className="rounded-3xl border border-primary/20 bg-gradient-to-br from-[oklch(0.14_0.04_252)] to-[oklch(0.08_0.02_252)] p-10 text-center md:p-16">
          <h2 className="text-3xl font-semibold text-silver-bright md:text-4xl">
            Let's build something durable together.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-silver-dim">
            Whether you need a single system or a full operations rebuild, the
            best place to start is a conversation.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <CTAButton to="/contact">Contact us</CTAButton>
            <CTAButton to="/demo" variant="ghost">
              Book a demo
            </CTAButton>
          </div>
        </div>
      </Section>
    </>
  );
}
