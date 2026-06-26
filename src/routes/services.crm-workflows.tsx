import { createFileRoute } from "@tanstack/react-router";
import { Database, Users, GitBranch, Zap } from "lucide-react";
import { CTAButton, PageHero, Section } from "@/components/site/Section";

export const Route = createFileRoute("/services/crm-workflows")({
  head: () => ({
    meta: [
      { title: "CRM & Workflow Integration — Apex Flow Solutions" },
      { name: "description", content: "One source of truth for leads, jobs and customers — wired into the tools your team already uses." },
      { property: "og:title", content: "CRM & Workflow Integration — Apex Flow Solutions" },
      { property: "og:description", content: "One source of truth for leads, jobs and customers." },
      { property: "og:url", content: "/services/crm-workflows" },
    ],
    links: [{ rel: "canonical", href: "/services/crm-workflows" }],
  }),
  component: Page,
});

function Page() {
  return (
    <>
      <PageHero
        eyebrow="CRM & Workflows"
        title={<>One source of truth. Every lead, job, and customer.</>}
        description="We set up, migrate, and operate your CRM so it actually gets used — and connect it to every other tool you depend on."
      >
        <CTAButton to="/consultation">Talk through your stack</CTAButton>
      </PageHero>
      <Section className="pb-32">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Database, t: "Clean pipeline", b: "Stages your team will actually use." },
            { icon: Users, t: "Customer 360", b: "Every touchpoint, every job, in one record." },
            { icon: GitBranch, t: "Integrations", b: "Connected to phones, calendars, payments, accounting." },
            { icon: Zap, t: "Trigger-based workflows", b: "The right action fires the moment something changes." },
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
