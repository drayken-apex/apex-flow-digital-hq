import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHero, Section, SectionHeader, CTAButton } from "@/components/site/Section";
import {
  Globe, Search, Image as ImageIcon,
  PhoneCall, MessageSquare, Mail,
  Workflow, Database, CalendarCheck2,
  Compass, BarChart3, Bot, Code2, Sparkles, ArrowUpRight,
} from "lucide-react";

export const Route = createFileRoute("/capabilities")({
  head: () => ({
    meta: [
      { title: "Capabilities — Apex Flow Solutions" },
      { name: "description", content: "Every capability Apex offers, organized by area of improvement — presence, communications, operations, strategy, intelligence, custom development, and future platform services." },
      { property: "og:title", content: "Apex Capabilities" },
      { property: "og:description", content: "Areas of improvement Apex delivers for organizations of every size." },
      { property: "og:url", content: "/capabilities" },
    ],
    links: [{ rel: "canonical", href: "/capabilities" }],
  }),
  component: Page,
});

type Capability = {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  what: string;
  why: string;
  solves: string;
  related: string[];
  href?: string;
};

const areas: { id: string; name: string; description: string; items: Capability[] }[] = [
  {
    id: "presence",
    name: "Business Presence",
    description: "How your organization shows up online — the first impression, the lasting impression.",
    items: [
      { icon: Globe, title: "Premium Website Development", what: "Hand-crafted, conversion-engineered websites built to software-company standards.", why: "Your website is the front door. It should reflect the quality of the organization behind it.", solves: "Outdated, slow, generic, or template-driven sites that fail to build trust or convert visitors.", related: ["SEO & Local Discovery", "Brand & Visual Identity"], href: "/services/website-development" },
      { icon: Search, title: "SEO & Local Discovery", what: "Technical SEO, local presence, and content systems that earn rankings over time.", why: "Discoverability is the cheapest acquisition channel an organization can build.", solves: "Invisible search presence, weak local listings, and unranked content.", related: ["Premium Website Development", "Analytics & Intelligence"], href: "/services/digital-growth" },
      { icon: ImageIcon, title: "Brand & Visual Identity", what: "Logos, type systems, color systems, and visual guidelines for organizations that want consistency.", why: "Cohesive identity signals seriousness — to members, customers, donors, and partners.", solves: "Inconsistent visuals across web, print, social, and internal materials.", related: ["Premium Website Development"], href: "/services/website-development" },
    ],
  },
  {
    id: "communications",
    name: "Business Communications",
    description: "How your organization talks with the people it serves.",
    items: [
      { icon: PhoneCall, title: "AI Phone Systems", what: "Natural-sounding AI that answers, qualifies, schedules, and routes calls — 24/7.", why: "Every unanswered call is a relationship lost. AI prevents that without replacing your team.", solves: "Missed calls, voicemail-only after-hours, slow callback windows.", related: ["AI Customer Communication", "Scheduling Systems"], href: "/services/ai-phone" },
      { icon: MessageSquare, title: "AI Customer Communication", what: "Two-way SMS, chat, and conversational AI that responds instantly and follows up automatically.", why: "Modern audiences expect responsive, conversational service — at any hour.", solves: "Slow follow-up, dropped threads, inconsistent messaging.", related: ["AI Phone Systems", "CRM & Workflow Integration"], href: "/services/ai-communication" },
      { icon: Mail, title: "Email & Outreach Systems", what: "Lifecycle emails, newsletters, and outreach automations that run on their own.", why: "Email still delivers the highest ROI of any channel — when it's done with care.", solves: "Inconsistent sending, unsegmented lists, broken deliverability.", related: ["AI Customer Communication", "Analytics & Intelligence"] },
    ],
  },
  {
    id: "operations",
    name: "Business Operations",
    description: "The internal systems that keep your organization running.",
    items: [
      { icon: Workflow, title: "Business Automation", what: "Custom automations that eliminate repetitive work — intake, dispatch, reminders, invoicing.", why: "Your people should spend time on people, not on copy-paste.", solves: "Manual handoffs, errors from repetition, hours wasted on admin.", related: ["CRM & Workflow Integration", "Scheduling Systems"], href: "/services/business-automation" },
      { icon: Database, title: "CRM & Workflow Integration", what: "A single source of truth for contacts, organizations, projects, and revenue — wired into existing tools.", why: "One trustworthy record beats five conflicting spreadsheets.", solves: "Scattered data, duplicated entries, missing context.", related: ["Business Automation", "Analytics & Intelligence"], href: "/services/crm-workflows" },
      { icon: CalendarCheck2, title: "Scheduling Systems", what: "Online booking, smart routing, reminders, and calendar sync.", why: "The fewer steps between interest and booking, the higher the conversion.", solves: "Phone tag, double-bookings, no-shows.", related: ["AI Phone Systems", "Business Automation"], href: "/services/scheduling" },
    ],
  },
  {
    id: "strategy",
    name: "Business Strategy",
    description: "Outside perspective from a team that's seen what works.",
    items: [
      { icon: Compass, title: "Discovery & Roadmap Consulting", what: "Structured discovery sessions and prioritized roadmaps for organizations evaluating where to invest next.", why: "Strategy without sequencing is just a wish list. We sequence by impact.", solves: "Uncertainty about what to build first or what to fix next.", related: ["Custom Development"] },
      { icon: Sparkles, title: "Digital Transformation Advising", what: "Long-form advisory engagements for organizations modernizing from legacy systems.", why: "Transformation is risky when done blind — and reversible when planned.", solves: "Costly missteps from rip-and-replace migrations.", related: ["Discovery & Roadmap Consulting"] },
    ],
  },
  {
    id: "intelligence",
    name: "Business Intelligence",
    description: "Making the numbers visible — and useful.",
    items: [
      { icon: BarChart3, title: "Analytics & Intelligence", what: "Dashboards, executive reporting, and health scoring across leads, revenue, projects, and operations.", why: "If leadership can't see it, leadership can't improve it.", solves: "Decisions made by gut rather than data.", related: ["CRM & Workflow Integration"] },
      { icon: Bot, title: "AI Decision Support", what: "Custom AI assistants and decision-support tools trained on your organization's data.", why: "AI is most valuable when it knows your context — not the public internet's.", solves: "Knowledge trapped in documents, inboxes, and people's heads.", related: ["Analytics & Intelligence", "Custom Development"] },
    ],
  },
  {
    id: "custom",
    name: "Custom Development",
    description: "Bespoke software for organizations with needs the catalog doesn't cover.",
    items: [
      { icon: Code2, title: "Custom Applications", what: "Internal tools, member portals, donor systems, scheduling engines, and full custom platforms.", why: "Some workflows are too specific for off-the-shelf software.", solves: "Forcing your organization to fit someone else's product.", related: ["CRM & Workflow Integration", "AI Decision Support"] },
      { icon: Sparkles, title: "Custom AI Systems", what: "Specialized AI agents and assistants tailored to your operation.", why: "Generic AI is interesting. AI built for your organization is useful.", solves: "Mismatched off-the-shelf AI tools that don't understand your context.", related: ["AI Decision Support", "Custom Applications"] },
    ],
  },
  {
    id: "future",
    name: "Future Platform Services",
    description: "What we're building next, available to long-term Apex partners first.",
    items: [
      { icon: Sparkles, title: "Apex Platform Services", what: "Hosted Apex-native capabilities — billing, agreements, portals, automation, intelligence — delivered as a unified platform.", why: "Long-term partners benefit from compounding platform improvements at no extra cost.", solves: "The cost and fragility of stitching disconnected SaaS tools together.", related: ["Custom Applications", "Analytics & Intelligence"] },
    ],
  },
];

function Page() {
  return (
    <>
      <PageHero
        eyebrow="Capabilities"
        title={<>Every area Apex can improve.</>}
        description="Organized by area of improvement. Pick what your organization needs today — stack what you'll need tomorrow."
      >
        <div className="flex flex-wrap gap-3">
          <CTAButton to="/consultation">Start Discovery</CTAButton>
          <CTAButton to="/flow-pillars" variant="ghost">See Flow Pillars</CTAButton>
        </div>
      </PageHero>

      {/* TOC */}
      <Section className="!pb-0">
        <div className="flex flex-wrap gap-2">
          {areas.map((a) => (
            <a key={a.id} href={`#${a.id}`} className="chip hover:border-primary/40 hover:text-silver-bright">
              {a.name}
            </a>
          ))}
        </div>
      </Section>

      {areas.map((area) => (
        <Section key={area.id} className="border-t border-white/[0.06]">
          <div id={area.id} className="scroll-mt-24">
            <SectionHeader eyebrow={area.name} title={area.name} description={area.description} />
            <div className="mt-12 grid gap-5 md:grid-cols-2">
              {area.items.map((c) => (
                <article key={c.title} className="rounded-2xl surface-card p-7 h-full flex flex-col">
                  <div className="mb-5 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-primary/30 bg-primary/10 text-primary">
                    <c.icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-display text-xl font-semibold text-silver-bright">{c.title}</h3>
                  <dl className="mt-4 space-y-3 text-sm leading-relaxed text-silver-dim flex-1">
                    <div><dt className="text-xs uppercase tracking-[0.14em] text-silver/60">What it is</dt><dd className="mt-1">{c.what}</dd></div>
                    <div><dt className="text-xs uppercase tracking-[0.14em] text-silver/60">Why choose it</dt><dd className="mt-1">{c.why}</dd></div>
                    <div><dt className="text-xs uppercase tracking-[0.14em] text-silver/60">Problems it solves</dt><dd className="mt-1">{c.solves}</dd></div>
                  </dl>
                  <div className="mt-5 border-t border-white/[0.06] pt-4 text-xs text-silver-dim">
                    <span className="uppercase tracking-[0.14em] text-silver/60">Related:</span>{" "}
                    {c.related.join(" · ")}
                  </div>
                  {c.href && (
                    <Link to={c.href} className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
                      Learn more <ArrowUpRight className="h-4 w-4" />
                    </Link>
                  )}
                </article>
              ))}
            </div>
          </div>
        </Section>
      ))}

      <Section className="border-t border-white/[0.06] pb-32">
        <div className="mx-auto max-w-2xl rounded-3xl border border-primary/20 bg-gradient-to-br from-[oklch(0.14_0.04_252)] to-[oklch(0.08_0.02_252)] p-10 text-center md:p-14">
          <h2 className="text-3xl font-semibold text-silver-bright md:text-4xl">Not sure where to start?</h2>
          <p className="mx-auto mt-4 max-w-md text-silver-dim">Discovery surfaces the right capabilities for your organization — without a sales pitch.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <CTAButton to="/consultation">Start Discovery</CTAButton>
            <CTAButton to="/build" variant="ghost">Try the Solution Builder</CTAButton>
          </div>
        </div>
      </Section>
    </>
  );
}
