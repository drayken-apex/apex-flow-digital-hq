import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHero, Section, SectionHeader, CTAButton } from "@/components/site/Section";
import { ArrowUpRight, Layers } from "lucide-react";
import { capabilityAreas } from "@/lib/capabilities-catalog";

export const Route = createFileRoute("/capabilities")({
  head: () => ({
    meta: [
      { title: "Services — Apex Flow Solutions" },
      { name: "description", content: "Explore Apex website development, AI receptionists, automation, custom software, and connected business systems." },
      { property: "og:title", content: "Apex Services — Websites, AI & Software" },
      { property: "og:description", content: "Start with one project or connect your business systems." },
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
        eyebrow="Services"
        title={<>Find the right help for your business.</>}
        description="Start with a website, AI receptionist, or custom software project. If several tools need to work together, Apex can help you connect them."
      >
        <div className="flex flex-wrap gap-3">
          <CTAButton to="/contact">Discuss your project</CTAButton>
          <CTAButton to="/platform" variant="ghost">See how they connect</CTAButton>
        </div>
      </PageHero>

      <Section>
        <SectionHeader title="Start with what you need" />
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <Link to="/services/$slug" params={{ slug: "website-development" }} className="surface-card surface-card-hover rounded-2xl p-6">
            <h3 className="text-lg font-semibold text-silver-bright">Build or improve my website</h3>
            <p className="mt-2 text-sm text-silver-dim">A website or landing page customers can use to find and contact you.</p>
          </Link>
          <Link to="/services/$slug" params={{ slug: "ai-receptionist" }} className="surface-card surface-card-hover rounded-2xl p-6">
            <h3 className="text-lg font-semibold text-silver-bright">Handle calls and follow-ups</h3>
            <p className="mt-2 text-sm text-silver-dim">Capture missed calls, answer common questions, or route requests to your team.</p>
          </Link>
          <Link to="/services/$slug" params={{ slug: "custom-software" }} className="surface-card surface-card-hover rounded-2xl p-6">
            <h3 className="text-lg font-semibold text-silver-bright">Build software for my team</h3>
            <p className="mt-2 text-sm text-silver-dim">Plan an internal tool, customer portal, dashboard, or integration.</p>
          </Link>
        </div>
        <div id="launchflex" className="mt-8 scroll-mt-24 rounded-2xl surface-card p-6 sm:p-8">
          <h2 className="text-2xl font-semibold text-silver-bright">LaunchFlex for startups</h2>
          <p className="mt-3 max-w-xl text-silver-dim">
            Tell us what you already have and what you still need to open. We can scope your website,
            business email, branding, or launch technology as individual services.
          </p>
          <Link to="/contact" search={{ service: "launchflex", from: "/capabilities#launchflex" }} className="mt-5 inline-flex font-semibold text-primary hover:underline">
            Discuss my launch <ArrowUpRight aria-hidden className="ml-1 h-4 w-4" />
          </Link>
        </div>
      </Section>

      {/* Full service catalog */}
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
                Connect the systems your team uses every day.
              </h2>
              <p className="mt-5 text-pretty text-silver-dim md:text-lg">
                Connect your website, phone, scheduling, and CRM so your team can see incoming requests, who owns them, and what happens next.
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
            <CTAButton to="/contact">Discuss your project</CTAButton>
            <CTAButton to="/pricing" variant="ghost">View Pricing</CTAButton>
          </div>
        </div>
      </Section>
    </>
  );
}
