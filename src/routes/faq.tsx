import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { CTAButton, PageHero, Section } from "@/components/site/Section";

const faqs = [
  { q: "How fast can we get started?", a: "Most automation systems are live within 7–14 days. Custom website projects run 2–6 weeks depending on scope." },
  { q: "Do you require long-term contracts?", a: "No. Our monthly plans are month-to-month. Annual plans save ~13% but are still cancelable per our terms." },
  { q: "Does the AI sound robotic?", a: "No. We use natural-voice models tuned to your brand. Customers regularly don't realize they're talking to AI — and we always disclose if asked." },
  { q: "What happens to my existing CRM / phone system?", a: "We integrate with what you have. If you're on GoHighLevel, ServiceTitan, Jobber, HubSpot, or similar — we'll plug in without rip-and-replace." },
  { q: "Is my data secure?", a: "Yes. Customer data lives in encrypted systems with role-based access. We never sell, share, or train public models on your data." },
  { q: "What industries do you serve?", a: "Home services is our launch market — plumbing, HVAC, electrical, roofing, restoration. The platform itself is industry-agnostic and serves small and mid-sized businesses across professional services, wellness, retail, and more. If your business runs on calls, scheduling, and follow-up, we fit." },
  { q: "Do you build websites only, or also full platforms?", a: "Both. We do one-off marketing websites starting at $2,499 and full custom builds (member portals, integrations, etc.) on a quoted basis." },
  { q: "Where are you located?", a: "Branson, Missouri. We're a registered Missouri LLC (LC014751477) and operate nationwide." },
];

export const Route = createFileRoute("/faq")({
  head: () => ({
    meta: [
      { title: "FAQ — Apex Flow Solutions" },
      { name: "description", content: "Common questions about Apex Flow Solutions: pricing, setup, AI agents, integrations, contracts, and more." },
      { property: "og:title", content: "FAQ — Apex Flow Solutions" },
      { property: "og:description", content: "Common questions about Apex Flow Solutions." },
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
        eyebrow="FAQ"
        title={<>Answers to the questions we get most.</>}
        description="Still curious? Reach out — we'd rather answer your specific question than make you guess."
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
