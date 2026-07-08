import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { CTAButton, PageHero, Section } from "@/components/site/Section";

const faqs = [
  { q: "How fast can we get started?", a: "Most automation systems are live within 7–14 days. Full platform builds run 2–6 weeks depending on scope. Discovery starts within one business day of your first call." },
  { q: "What kinds of organizations do you serve?", a: "Businesses, nonprofits, churches, municipalities, contractors, healthcare organizations, educational institutions, manufacturers, and growing organizations of every size. Home services is where the platform was proven first — the underlying architecture is industry-agnostic and calibrates to your sector during Discovery." },
  { q: "Do you require long-term contracts?", a: "No. Monthly plans are month-to-month with no lock-in. Annual plans save roughly 13% and remain cancellable per our terms. You are never trapped in a system you have outgrown." },
  { q: "Do we own our platform and our data?", a: "Yes. Every module is documented, observable, and reversible. Your data, identity, and configuration are portable on day one and every day after. If you ever leave, you leave with everything." },
  { q: "How does implementation actually work?", a: "Six stages — Discovery, Roadmap, Agreement, Build, Launch, and Continuous Improvement. Discovery is always first, always free, and always no-obligation. You see the roadmap before you sign anything." },
  { q: "Does the AI sound robotic?", a: "No. We use natural-voice models tuned to your brand. Callers regularly do not realize they are talking to AI — and we always disclose if asked. Every interaction is logged, coachable, and improves over time." },
  { q: "How do you handle security and sensitive data?", a: "Customer data lives in encrypted systems with role-based access, audit logging, and disaster recovery. We never sell data, never share it, and never train public models on it. For healthcare, ministry, or municipal deployments, we scope BAAs and additional controls during Discovery." },
  { q: "What happens to my existing CRM, phone, or church/donor system?", a: "We integrate with what you have. GoHighLevel, ServiceTitan, Jobber, HubSpot, Salesforce, Planning Center, Breeze, DonorPerfect, QuickBooks — we plug in without rip-and-replace. Where an Apex module clearly replaces a subscription, we migrate the data and shut the old tool off." },
  { q: "How is pricing structured?", a: "Pricing is organized by organizational maturity — Starter, Growth, Professional, Enterprise, and the full Apex Platform — not by feature gates. You grow into the next tier when the architecture, not the price, calls for it." },
  { q: "Do you build websites only, or full platforms?", a: "Both. Standalone marketing websites start at $2,499. Full platform builds — CRM, AI, automation, portals, dashboards — are quoted based on the modules your organization needs." },
  { q: "Where are you located and where do you operate?", a: "Branson, Missouri. We are a Missouri-registered LLC (LC014751477) and operate nationwide. Every engagement is founder-accountable." },
];


export const Route = createFileRoute("/faq")({
  head: () => ({
    meta: [
      { title: "FAQ — Apex Flow Solutions Operations Platform" },
      { name: "description", content: "Answers about pricing, implementation timelines, data ownership, security, integrations, AI, contracts, and which organizations Apex serves — businesses, nonprofits, churches, municipalities, healthcare, education, and more." },
      { property: "og:title", content: "Apex Flow Solutions — Frequently Asked Questions" },
      { property: "og:description", content: "Everything organizations ask before Discovery — pricing, timelines, data ownership, security, integrations, and AI." },
      { property: "og:url", content: "/faq" },
    ],
    links: [{ rel: "canonical", href: "/faq" }],
    scripts: [{
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: faqs.map(f => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      }),
    }],
  }),
  component: Page,
});


function Page() {
  return (
    <>
      <PageHero
        eyebrow="Frequently asked"
        title={<>The questions organizations ask before Discovery.</>}
        description="Straight answers on pricing, timelines, data ownership, security, integrations, and how Apex actually gets built. If your question isn't here, we'd rather answer it directly than have you guess."
      />
      <Section>
        <div className="mx-auto max-w-3xl space-y-3">
          {faqs.map((f, i) => <FAQItem key={i} q={f.q} a={f.a} />)}
        </div>
      </Section>
      <Section className="pb-32">
        <div className="rounded-3xl border border-primary/20 bg-gradient-to-br from-[oklch(0.14_0.04_252)] to-[oklch(0.08_0.02_252)] p-10 text-center md:p-16">
          <h2 className="text-3xl font-semibold text-silver-bright md:text-4xl">Still have questions?</h2>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <CTAButton to="/contact">Contact us</CTAButton>
            <CTAButton to="/consultation" variant="ghost">Book a call</CTAButton>
          </div>
        </div>
      </Section>
    </>
  );
}

function FAQItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-2xl surface-card">
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-6 p-6 text-left"
      >
        <span className="font-display text-base font-semibold text-silver-bright md:text-lg">{q}</span>
        <ChevronDown className={`h-5 w-5 shrink-0 text-silver-dim transition-transform ${open ? "rotate-180 text-primary" : ""}`} />
      </button>
      {open && <div className="px-6 pb-6 text-sm leading-relaxed text-silver-dim">{a}</div>}
    </div>
  );
}
