import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHero, Section, SectionHeader, CTAButton } from "@/components/site/Section";
import { ArrowUpRight, Layers } from "lucide-react";
import { capabilityAreas } from "@/lib/capabilities-catalog";

export const Route = createFileRoute("/capabilities")({
  head: () => ({
    meta: [
      { title: "Capabilities — Apex Flow Solutions" },
      { name: "description", content: "Every product inside the Apex operating platform — Digital Presence, Customer Engagement, Operations, Business Intelligence, Engineering, and Infrastructure." },
      { property: "og:title", content: "Apex Capabilities — One Connected Platform" },
      { property: "og:description", content: "Every Apex product is a module inside one connected operating platform." },
      { property: "og:url", content: "https://www.apexflowsolutions.org/capabilities" },
      { property: "og:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
      { name: "twitter:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
    ],
    links: [{ rel: "canonical", href: "https://www.apexflowsolutions.org/capabilities" }],
  }),
  component: Page,
});

function Page() {
  return (
    <>
      <PageHero
        eyebrow="Capabilities"
        title={<>Every product inside one connected platform.</>}
        description="Apex isn't a menu of services — it's an operating system. Every capability below is a module on the same architecture, sharing the same data, identity, and automation layer."
      >
        <div className="flex flex-wrap gap-3">
          <CTAButton to="/contact">Build Your Platform</CTAButton>
          <CTAButton to="/platform" variant="ghost">See how they connect</CTAButton>
        </div>
      </PageHero>

      {/* TOC */}
      <Section className="!pb-0">
        <div className="flex flex-wrap gap-2">
          {capabilityAreas.map((a) => (
            <a key={a.id} href={`#${a.id}`} className="chip hover:border-primary/40 hover:text-silver-bright">
              <a.icon className="h-3.5 w-3.5" /> {a.name}
            </a>
          ))}
          <a href="#apex-platform" className="chip border-primary/40 text-primary hover:text-silver-bright">
            <Layers className="h-3.5 w-3.5" /> The Apex Platform
          </a>
        </div>
      </Section>

      {capabilityAreas.map((area) => (
        <Section key={area.id} className="border-t border-white/[0.06]">
          <div id={area.id} className="scroll-mt-24">
            <SectionHeader eyebrow={area.name} title={area.name} description={area.tagline} />
            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {area.items.map((c) => (
                <Link
                  key={c.slug}
                  to="/services/$slug"
                  params={{ slug: c.slug }}
                  className="group rounded-2xl surface-card surface-card-hover p-6 h-full flex flex-col"
                >
                  <div className="mb-5 inline-flex h-10 w-10 items-center justify-center rounded-lg border border-primary/30 bg-primary/10 text-primary">
                    <c.icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-display text-lg font-semibold text-silver-bright">{c.title}</h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-silver-dim">{c.body}</p>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary opacity-80 transition-opacity group-hover:opacity-100">
                    Learn more <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </Section>
      ))}

      {/* The Apex Platform */}
      <Section className="border-t border-white/[0.06]">
        <div id="apex-platform" className="scroll-mt-24">
          <div className="relative overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-br from-[oklch(0.14_0.04_252)] to-[oklch(0.08_0.02_252)] p-10 md:p-16">
            <div aria-hidden className="absolute -right-32 -top-32 h-80 w-80 rounded-full bg-primary/20 blur-3xl" />
            <div className="relative max-w-3xl">
              <div className="chip-blue mb-5"><Layers className="h-3.5 w-3.5" /> The Apex Platform</div>
              <h2 className="text-balance text-3xl font-semibold tracking-tight text-silver-bright md:text-5xl">
                Every capability Apex builds becomes part of one connected organization operating system.
              </h2>
              <p className="mt-5 text-pretty text-silver-dim md:text-lg">
                The Apex Platform is the long-term vision your investment compounds into. Every module you adopt — presence, engagement, operations, intelligence — shares one identity layer, one data model, one automation engine, and one executive view. The longer you partner with Apex, the more leverage the platform creates.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <CTAButton to="/platform">See the Ecosystem</CTAButton>
                <CTAButton to="/flow-pillars" variant="ghost">View Flow Pillars</CTAButton>
              </div>
            </div>
          </div>
        </div>
      </Section>

      <Section className="border-t border-white/[0.06] pb-32">
        <div className="mx-auto max-w-2xl rounded-3xl border border-primary/20 bg-gradient-to-br from-[oklch(0.14_0.04_252)] to-[oklch(0.08_0.02_252)] p-10 text-center md:p-14">
          <h2 className="text-3xl font-semibold text-silver-bright md:text-4xl">Not sure where to start?</h2>
          <p className="mx-auto mt-4 max-w-md text-silver-dim">The Discovery Builder maps the right Apex modules to your industry, size, and goals — in under two minutes.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <CTAButton to="/contact">Build Your Platform</CTAButton>
            <CTAButton to="/pricing" variant="ghost">View Pricing</CTAButton>
          </div>
        </div>
      </Section>
    </>
  );
}
