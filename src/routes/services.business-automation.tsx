import { createFileRoute } from "@tanstack/react-router";
import { Workflow, FileText, Receipt, Truck } from "lucide-react";
import { CTAButton, PageHero, Section } from "@/components/site/Section";

export const Route = createFileRoute("/services/business-automation")({
  head: () => ({
    meta: [
      { title: "Business Automation — Apex Flow Solutions" },
      { name: "description", content: "Eliminate the repetitive busywork — quotes, intake, dispatch, invoicing — with automations engineered for service businesses." },
      { property: "og:title", content: "Business Automation — Apex Flow Solutions" },
      { property: "og:description", content: "Eliminate the repetitive busywork that drains your team." },
      { property: "og:url", content: "/services/business-automation" },
    ],
    links: [{ rel: "canonical", href: "/services/business-automation" }],
  }),
  component: Page,
});

function Page() {
  return (
    <>
      <PageHero
        eyebrow="Business Automation"
        title={<>Stop paying skilled people to do robot work.</>}
        description="Quotes, intake, dispatch, invoicing, follow-ups — we map your operation and automate the friction out of it."
      >
        <CTAButton to="/consultation">Free automation audit</CTAButton>
      </PageHero>
      <Section className="pb-32">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: FileText, t: "Quote automation", b: "Templated quotes generated and sent in seconds." },
            { icon: Workflow, t: "Intake flows", b: "Customer info captured once, used everywhere." },
            { icon: Truck, t: "Dispatch logic", b: "Right tech, right job, right time — automatically." },
            { icon: Receipt, t: "Invoice & follow-up", b: "Get paid faster with automated reminders." },
          ].map((f) => (
            <div key={f.t} className="rounded-2xl surface-card p-6">
              <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-primary/12 text-primary"><f.icon className="h-5 w-5" /></div>
              <div className="font-semibold text-silver-bright">{f.t}</div>
              <p className="mt-1 text-sm text-silver-dim">{f.b}</p>
            </div>
          ))}
        </div>
      </Section>
    </>
  );
}
