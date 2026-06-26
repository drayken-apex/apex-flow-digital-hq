import { createFileRoute } from "@tanstack/react-router";
import { Check, Gauge, Search, ShieldCheck, Smartphone, Zap } from "lucide-react";
import { CTAButton, PageHero, Section, SectionHeader } from "@/components/site/Section";

export const Route = createFileRoute("/services/website-development")({
  head: () => ({
    meta: [
      { title: "Premium Website Development — Apex Flow Solutions" },
      {
        name: "description",
        content:
          "Hand-crafted, conversion-engineered websites for service businesses. Sub-second load times, real SEO, integrated bookings.",
      },
      {
        property: "og:title",
        content: "Premium Website Development — Apex Flow Solutions",
      },
      {
        property: "og:description",
        content:
          "Hand-crafted, conversion-engineered websites that load fast, rank well, and turn visitors into bookings.",
      },
      { property: "og:url", content: "/services/website-development" },
    ],
    links: [{ rel: "canonical", href: "/services/website-development" }],
  }),
  component: WebDevPage,
});

const process = [
  {
    n: "01",
    title: "Discovery & strategy",
    body: "We map your audience, offers, and competition. You leave the call knowing exactly what we're building and why.",
  },
  {
    n: "02",
    title: "Design direction",
    body: "Three premium directions, your choice. Brand-aligned, conversion-led, never templated.",
  },
  {
    n: "03",
    title: "Engineering & integration",
    body: "Hand-built front-end, wired to your CRM, calendar, payments, and analytics from day one.",
  },
  {
    n: "04",
    title: "Launch & optimization",
    body: "Sub-second performance, real SEO foundations, ongoing measurement and refinement.",
  },
];

const included = [
  "Custom design (no themes, no templates)",
  "Mobile-first, sub-second load times",
  "Technical SEO foundation built in",
  "Booking, lead capture, and CRM integration",
  "Analytics + conversion tracking wired up",
  "Accessibility (WCAG AA)",
  "Privacy, cookie, and consent infrastructure",
  "Hosting, SSL, and uptime monitoring",
  "Quarterly design + performance reviews",
];

const tiers = [
  {
    name: "Launch",
    price: "$2,499",
    sub: "one-time · 5 pages",
    body: "A polished, professional presence built in 2–3 weeks. Perfect for businesses that need to look the part — fast.",
  },
  {
    name: "Growth",
    price: "$4,999",
    sub: "one-time · 8–12 pages",
    body: "A conversion-engineered site with services, industries, and integrated lead capture. Our most-requested package.",
    featured: true,
  },
  {
    name: "Custom",
    price: "Quoted",
    sub: "fully bespoke",
    body: "Marketing platform, member portals, custom integrations. When the standard pages aren't enough.",
  },
];

function WebDevPage() {
  return (
    <>
      <PageHero
        eyebrow="Website Development"
        title={<>Websites that pull their weight. Built by humans, engineered for revenue.</>}
        description="Most service-business websites are brochures. Yours should be a salesperson — open 24/7, never tired, measurably converting. That's what we build."
      >
        <div className="flex flex-wrap gap-3">
          <CTAButton to="/consultation">Book a consultation</CTAButton>
          <CTAButton to="/contact" variant="ghost">
            Talk to us
          </CTAButton>
        </div>
      </PageHero>

      {/* Why */}
      <Section>
        <SectionHeader
          eyebrow="What you actually get"
          title="A premium-feeling website, engineered like a product."
        />
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { icon: Gauge, t: "Sub-second performance", b: "Edge-deployed, optimized images, no template bloat. Speed is a feature." },
            { icon: Search, t: "SEO foundation built in", b: "Crawlable routes, structured data, proper metadata, sitemap & robots." },
            { icon: Smartphone, t: "Mobile-first design", b: "Designed for the phone first, polished for the desktop second." },
            { icon: ShieldCheck, t: "Accessibility & privacy", b: "WCAG AA, cookie consent, privacy infrastructure ready for regulators." },
            { icon: Zap, t: "Integrated, not bolted on", b: "Booking, CRM, payments, and analytics wired in from launch — no plugins required." },
            { icon: Check, t: "Real ownership", b: "Your code, your hosting, your data. No vendor lock-in." },
          ].map((f) => (
            <div key={f.t} className="rounded-2xl surface-card surface-card-hover p-7">
              <div className="mb-5 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-primary/30 bg-primary/10 text-primary">
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-semibold text-silver-bright">{f.t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-silver-dim">{f.b}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* Process */}
      <Section className="border-t border-white/[0.06]">
        <SectionHeader eyebrow="Process" title="Four phases. No surprises." />
        <ol className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {process.map((p) => (
            <li key={p.n} className="rounded-2xl surface-card p-7">
              <div className="font-mono text-sm text-primary/70">{p.n}</div>
              <div className="mt-3 font-display text-lg font-semibold text-silver-bright">
                {p.title}
              </div>
              <p className="mt-2 text-sm leading-relaxed text-silver-dim">{p.body}</p>
            </li>
          ))}
        </ol>
      </Section>

      {/* Pricing */}
      <Section className="border-t border-white/[0.06]">
        <SectionHeader eyebrow="Pricing" title="Transparent. Tiered. No retainers required." />
        <div className="mt-12 grid gap-6 lg:grid-cols-3">
          {tiers.map((t) => (
            <div
              key={t.name}
              className={`relative rounded-2xl p-8 ${
                t.featured
                  ? "border border-primary/40 bg-gradient-to-b from-[oklch(0.14_0.04_252)] to-[oklch(0.10_0.02_252)] glow-blue-soft"
                  : "surface-card"
              }`}
            >
              {t.featured && (
                <div className="absolute -top-3 left-8 chip-blue">Most popular</div>
              )}
              <div className="text-sm font-medium uppercase tracking-[0.16em] text-silver-dim">
                {t.name}
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="font-display text-4xl font-semibold text-silver-bright">
                  {t.price}
                </span>
              </div>
              <div className="text-sm text-silver-dim">{t.sub}</div>
              <p className="mt-4 text-sm leading-relaxed text-silver">{t.body}</p>
              <div className="mt-8">
                <CTAButton
                  to="/consultation"
                  variant={t.featured ? "primary" : "ghost"}
                >
                  Start scoping
                </CTAButton>
              </div>
            </div>
          ))}
        </div>
      </Section>

      {/* Included */}
      <Section className="border-t border-white/[0.06]">
        <div className="grid gap-12 lg:grid-cols-2">
          <SectionHeader
            eyebrow="Always included"
            title="Every Apex website ships with these as standard."
            description="No 'enterprise tier' games. The fundamentals are non-negotiable, regardless of project size."
          />
          <ul className="grid gap-3 sm:grid-cols-2">
            {included.map((i) => (
              <li
                key={i}
                className="flex items-start gap-3 rounded-lg border border-white/[0.05] bg-white/[0.02] p-4"
              >
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span className="text-sm text-silver">{i}</span>
              </li>
            ))}
          </ul>
        </div>
      </Section>

      <Section className="pb-32">
        <div className="rounded-3xl border border-primary/20 bg-gradient-to-br from-[oklch(0.14_0.04_252)] to-[oklch(0.08_0.02_252)] p-10 text-center md:p-16">
          <h2 className="text-3xl font-semibold text-silver-bright md:text-4xl">
            Let's scope your website.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-silver-dim">
            Tell us about your business in a 20-minute consultation. You'll
            leave with a clear scope, a clear timeline, and a clear quote.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <CTAButton to="/consultation">Book consultation</CTAButton>
            <CTAButton to="/contact" variant="ghost">
              Send us details
            </CTAButton>
          </div>
        </div>
      </Section>
    </>
  );
}
