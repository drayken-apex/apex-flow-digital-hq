import { createFileRoute } from "@tanstack/react-router";
import { PageHero, Section, SectionHeader, CTAButton } from "@/components/site/Section";
import { Layers, Zap, Brain, Network, Building2, ShieldCheck, HandshakeIcon } from "lucide-react";

export const Route = createFileRoute("/our-approach")({
  head: () => ({
    meta: [
      { title: "Our Approach — Apex Flow Solutions" },
      { name: "description", content: "The principles behind the Apex operating platform — one platform, automation first, AI where it creates real value, connected systems, scalable architecture, enterprise reliability, and long-term partnership." },
      { property: "og:title", content: "Our Approach — Apex Flow Solutions" },
      { property: "og:description", content: "Seven principles that govern every system Apex ships." },
      { property: "og:url", content: "https://www.apexflowsolutions.org/our-approach" },
      { property: "og:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
      { name: "twitter:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
    ],
    links: [{ rel: "canonical", href: "https://www.apexflowsolutions.org/our-approach" }],
  }),
  component: Page,
});

const principles = [
  { icon: Layers, title: "One Platform", body: "Replace fragmented subscriptions with one operating platform. Every Apex module shares the same identity, data model, and automation layer — by design." },
  { icon: Zap, title: "Automation First", body: "If a process can be reliably automated, it should be. We instrument workflows so your team spends time on judgment, not on copy-paste." },
  { icon: Brain, title: "AI Where It Creates Real Value", body: "We deploy AI where it measurably improves outcomes — answered calls, qualified leads, faster decisions — never as a demo or a trend." },
  { icon: Network, title: "Connected Systems", body: "Every capability is wired into the same graph. A new lead, a closed deal, a scheduled job, and an executive metric are all the same event, just at different layers." },
  { icon: Building2, title: "Scalable Architecture", body: "Engineered from day one to scale from one operator to enterprise. No re-platforming when you outgrow the starter tier." },
  { icon: ShieldCheck, title: "Enterprise Reliability", body: "Observability, RLS, audit logging, disaster recovery, and security review on every build. Default-secure, default-observable." },
  { icon: HandshakeIcon, title: "Long-Term Partnership", body: "Apex is built for organizations that want a technology partner for years, not a vendor for a project. Continuous improvement is included." },
];

function Page() {
  return (
    <>
      <PageHero
        eyebrow="Our Approach"
        title={<>The principles behind the platform.</>}
        description="Seven commitments that govern every system Apex ships — engineering, design, operations, and the partnership itself."
      >
        <div className="flex flex-wrap gap-3">
          <CTAButton to="/contact">Build Your Platform</CTAButton>
          <CTAButton to="/platform" variant="ghost">See the Ecosystem</CTAButton>
        </div>
      </PageHero>

      <Section>
        <SectionHeader eyebrow="Principles" title="Seven commitments. No exceptions." />
        <div className="mt-12 grid gap-5 md:grid-cols-2">
          {principles.map((p) => (
            <div key={p.title} className="rounded-2xl surface-card surface-card-hover p-7">
              <div className="mb-5 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-primary/30 bg-primary/10 text-primary">
                <p.icon className="h-5 w-5" />
              </div>
              <h3 className="font-display text-xl font-semibold text-silver-bright">{p.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-silver-dim">{p.body}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section className="border-t border-white/[0.06]">
        <div className="rounded-3xl surface-card p-10 md:p-14">
          <div className="chip-blue mb-5">Who we serve</div>
          <h2 className="text-balance text-3xl font-semibold text-silver-bright md:text-4xl">Organizations of every kind.</h2>
          <p className="mt-5 text-pretty text-silver-dim md:text-lg">
            Apex partners with businesses, nonprofits, churches,
            municipalities, healthcare organizations, educational institutions,
            and manufacturers. The platform — and the principles — apply
            equally to all of them.
          </p>
        </div>
      </Section>

      <Section className="border-t border-white/[0.06] pb-32">
        <div className="mx-auto max-w-2xl rounded-3xl border border-primary/20 bg-gradient-to-br from-[oklch(0.14_0.04_252)] to-[oklch(0.08_0.02_252)] p-10 text-center md:p-14">
          <h2 className="text-3xl font-semibold text-silver-bright md:text-4xl">Like how we think?</h2>
          <p className="mx-auto mt-4 max-w-md text-silver-dim">Build the platform that fits your organization — in under two minutes.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <CTAButton to="/contact">Build Your Platform</CTAButton>
            <CTAButton to="/proof" variant="ghost">See the proof</CTAButton>
          </div>
        </div>
      </Section>
    </>
  );
}
