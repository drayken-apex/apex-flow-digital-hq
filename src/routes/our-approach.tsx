import { createFileRoute } from "@tanstack/react-router";
import { PageHero, Section, SectionHeader, CTAButton } from "@/components/site/Section";
import { Users, Heart, Wrench, HandHeart, Calendar, ShieldCheck, Crown, Compass } from "lucide-react";

export const Route = createFileRoute("/our-approach")({
  head: () => ({
    meta: [
      { title: "Our Approach — Apex Flow Solutions" },
      { name: "description", content: "The philosophy behind every Apex engagement — organization-first, relationship-first, improve before replacing, long-term partnerships, premium without complexity." },
      { property: "og:title", content: "Our Approach" },
      { property: "og:description", content: "How Apex thinks about technology, organizations, and the relationships in between." },
      { property: "og:url", content: "/our-approach" },
    ],
    links: [{ rel: "canonical", href: "/our-approach" }],
  }),
  component: Page,
});

const principles = [
  { icon: Users, title: "Organization-first", body: "We start with the people, mission, and history of the organization — not the technology. Tools serve the organization, never the reverse." },
  { icon: HandHeart, title: "Relationship-first", body: "We work with partners, not accounts. Real conversations, real names, real follow-through over the long term." },
  { icon: Wrench, title: "Improve before replacing", body: "If something already works, we improve it. We only replace systems when replacement clearly serves the organization better than evolution." },
  { icon: Heart, title: "Technology should support people", body: "Every system we ship reduces friction for staff, members, customers, donors, and partners — never the other way around." },
  { icon: Calendar, title: "Long-term partnerships", body: "Apex is built for organizations that want a partner for years, not a vendor for a project." },
  { icon: ShieldCheck, title: "Legal and ethical organizations only", body: "We only partner with organizations whose work we can stand behind. We reserve the right to decline engagements that don't meet that standard." },
  { icon: Crown, title: "Premium without unnecessary complexity", body: "Premium means quality, durability, and clarity — not bloat, jargon, or feature theatre." },
  { icon: Compass, title: "Founder-led, long-term vision", body: "Apex is founder-led, U.S.-operated, and built to last. The people who design your systems are the people who answer your calls." },
];

function Page() {
  return (
    <>
      <PageHero
        eyebrow="Our Approach"
        title={<>The philosophy behind every build.</>}
        description="Apex is not an agency, a SaaS, or a freelancer's portfolio. It's a long-term technology partner — and these are the principles that guide every decision."
      >
        <CTAButton to="/consultation">Start Discovery</CTAButton>
      </PageHero>

      <Section>
        <SectionHeader eyebrow="Principles" title="Eight commitments. No exceptions." />
        <div className="mt-12 grid gap-5 md:grid-cols-2">
          {principles.map((p) => (
            <div key={p.title} className="rounded-2xl surface-card p-7">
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
            Apex partners with startups, small businesses, growing companies,
            nonprofits, churches, religious organizations, schools, community
            organizations, associations, healthcare organizations, and
            government organizations. The Apex philosophy applies equally to
            all of them.
          </p>
        </div>
      </Section>

      <Section className="border-t border-white/[0.06] pb-32">
        <div className="mx-auto max-w-2xl rounded-3xl border border-primary/20 bg-gradient-to-br from-[oklch(0.14_0.04_252)] to-[oklch(0.08_0.02_252)] p-10 text-center md:p-14">
          <h2 className="text-3xl font-semibold text-silver-bright md:text-4xl">Like how we think?</h2>
          <p className="mx-auto mt-4 max-w-md text-silver-dim">Start Discovery — a low-pressure conversation about your organization.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <CTAButton to="/consultation">Start Discovery</CTAButton>
            <CTAButton to="/proof" variant="ghost">See the proof</CTAButton>
          </div>
        </div>
      </Section>
    </>
  );
}
