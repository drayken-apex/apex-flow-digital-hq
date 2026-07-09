import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { CTAButton, PageHero, Section } from "@/components/site/Section";

const faqs = [
  { q: "How fast can we get started?", a: "Most automation systems are live within 7–14 days. Full platform builds run 2–6 weeks depending on scope. Discovery starts within one business day of your first call, and you'll see a written roadmap before you're asked to sign anything." },
  { q: "What kinds of organizations do you serve?", a: "Businesses, nonprofits, churches, municipalities, contractors, healthcare organizations, educational institutions, manufacturers, and growing organizations of every size. Home services is where the platform was proven first — the underlying architecture is industry-agnostic and calibrates to your sector during Discovery." },
  { q: "Do you require long-term contracts?", a: "No. Monthly plans are month-to-month with no lock-in. Annual plans save roughly 13% and remain cancellable per our terms. If you decide Apex isn't the right fit, you keep your data, your documentation, and your integrations — there is no exit fee." },
  { q: "Do we own our platform and our data?", a: "Yes. Every module is documented, observable, and reversible. Your data, identity, and configuration are portable on day one and every day after. You can export your records at any time, and if you ever leave, you leave with everything — including credentials to any third-party accounts we set up on your behalf." },
  { q: "How does implementation actually work?", a: "Six stages — Discovery, Roadmap, Agreement, Build, Launch, and Continuous Improvement. Discovery is always first, always free, and always no-obligation. You see the roadmap, timeline, and price in writing before you sign anything, and you can track every milestone live in your portal once the build begins." },
  { q: "Does the AI sound robotic?", a: "No. We use natural-voice models tuned to your brand. Callers regularly do not realize they are talking to AI — and we always disclose if asked. Every interaction is logged, reviewable by your team, coachable, and improves over time. You approve the script and voice before it ever answers a real call." },
  { q: "How do you handle security and sensitive data?", a: "Customer data lives in encrypted systems (in transit and at rest) with role-based access, audit logging, and disaster recovery. We never sell your data, never share it with third parties for marketing, and never train public AI models on it. Access is scoped to the smallest team needed to operate your account. For healthcare, ministry, or municipal deployments, we scope BAAs and additional controls during Discovery." },
  { q: "What happens to my existing CRM, phone, or church/donor system?", a: "We integrate with what you have. GoHighLevel, ServiceTitan, Jobber, HubSpot, Salesforce, Planning Center, Breeze, DonorPerfect, QuickBooks — we plug in without rip-and-replace. Where an Apex module clearly replaces a subscription, we migrate the data first, run both systems in parallel until you're confident, and only then shut the old tool off." },
  { q: "How is pricing structured?", a: "Pricing is organized by organizational maturity — Starter, Growth, Professional, Enterprise, and the full Apex Platform — not by feature gates. Your exact investment is scoped in writing during Discovery based on the modules and integrations you need. You grow into the next tier when the architecture, not the price, calls for it." },
  { q: "Do you build websites only, or full platforms?", a: "Both. Standalone marketing websites start at $2,499. Full platform builds — CRM, AI, automation, portals, dashboards — are quoted based on the modules your organization needs, and every quote is itemized so you can see what each piece costs." },
  { q: "What happens after I submit a form or book a call?", a: "A real person from Apex — usually the founder — replies within one business day to confirm a time. There is no automated sales sequence, no drip campaign, and no obligation. If we're not the right fit, we'll say so and point you somewhere that is." },
  { q: "How reliable is the platform for daily operations?", a: "Apex runs on managed cloud infrastructure with continuous monitoring, encrypted backups, and documented disaster recovery. Customer-facing systems (AI receptionist, scheduling, portals) are engineered so a failure in one module never brings down another. During implementation we define a maintenance-window policy in writing and, at Enterprise tier, a formal SLA with response-time commitments. Every incident is logged and reviewed — no silent failures." },
  { q: "How does Apex scale as we grow?", a: "The same platform supports a single-owner operation and a multi-location, multi-team organization — you don't migrate to a new product when you outgrow the current one. Modules, users, integrations, and locations are added on your timeline. Identity, role-based access, and reporting scale with the org chart, and Discovery models the tier that fits where you are today rather than pushing you into architecture you don't yet need." },
  { q: "How will our team be supported after launch?", a: "You keep a direct line to your implementation lead — the same person who built your platform — not a rotating ticket queue. Response-time commitments are written into the agreement. Quarterly reviews tune AI, workflows, and reporting against the outcomes you told us mattered, and role-based training materials (recorded sessions, written playbooks, a 30-day runbook) stay in the portal so new hires can onboard without a support call." },
  { q: "What results should we realistically expect?", a: "During Discovery we model a specific, honest baseline for your organization based on your call volume, response times, close rate, and market — not a marketing average. Common early wins include capturing missed calls, faster response to new inquiries, and consolidating multiple tool subscriptions. We do not promise specific revenue numbers or ROI figures; we do commit to instrumenting the metrics that matter so you can see the impact for yourself in the executive dashboard." },
  { q: "Where are you located and where do you operate?", a: "Branson, Missouri. We are a Missouri-registered LLC (LC014751477) and operate nationwide. Every engagement is founder-accountable — the person you meet in Discovery stays involved through Launch." },
];


export const Route = createFileRoute("/faq")({
  head: () => ({
    meta: [
      { title: "FAQ — Apex Flow Solutions Operations Platform" },
      { name: "description", content: "Answers about pricing, implementation timelines, data ownership, security, integrations, AI, contracts, and which organizations Apex serves — businesses, nonprofits, churches, municipalities, healthcare, education, and more." },
      { property: "og:title", content: "Apex Flow Solutions — Frequently Asked Questions" },
      { property: "og:description", content: "Everything organizations ask before Discovery — pricing, timelines, data ownership, security, integrations, and AI." },
      { property: "og:url", content: "https://www.apexflowsolutions.org/faq" },
      { property: "og:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
      { name: "twitter:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
    ],
    links: [{ rel: "canonical", href: "https://www.apexflowsolutions.org/faq" }],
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
