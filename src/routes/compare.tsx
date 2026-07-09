import { createFileRoute } from "@tanstack/react-router";
import { Check, X, Globe, Bot, Workflow } from "lucide-react";
import { CTAButton, PageHero, Section, SectionHeader } from "@/components/site/Section";

export const Route = createFileRoute("/compare")({
  head: () => ({
    meta: [
      { title: "Compare — Apex vs Traditional — Apex Flow Solutions" },
      {
        name: "description",
        content:
          "Apex websites vs traditional sites. Apex AI vs manual call handling. Apex automation vs manual processes — side by side, in operational outcomes.",
      },
      { property: "og:title", content: "Compare — Apex vs Traditional" },
      {
        property: "og:description",
        content:
          "See how Apex Website Development, AI, and Automation outperform traditional approaches.",
      },
      { property: "og:url", content: "https://www.apexflowsolutions.org/compare" },
      { property: "og:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
      { name: "twitter:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
    ],
    links: [{ rel: "canonical", href: "https://www.apexflowsolutions.org/compare" }],
  }),
  component: ComparePage,
});

type Row = { outcome: string; apex: string; traditional: string };

const groups: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  apex: string;
  traditional: string;
  rows: Row[];
}[] = [
  {
    icon: Globe,
    title: "Apex Website Development vs Traditional Websites",
    apex: "Apex Website",
    traditional: "Traditional Site",
    rows: [
      { outcome: "Conversion to lead", apex: "Engineered into every page", traditional: "An afterthought" },
      { outcome: "Load time", apex: "Sub-second, edge-deployed", traditional: "3–6 seconds typical" },
      { outcome: "SEO foundation", apex: "Built-in structured data + sitemap", traditional: "Plugin patchwork" },
      { outcome: "Mobile experience", apex: "Designed mobile-first", traditional: "Desktop site that 'still works'" },
      { outcome: "Accessibility", apex: "WCAG AA from day one", traditional: "Rarely tested" },
      { outcome: "Ownership", apex: "Your code, your hosting", traditional: "Locked into the agency's platform" },
      { outcome: "Time to launch", apex: "2–6 weeks, tier-dependent", traditional: "3–6 months, agency-dependent" },
    ],
  },
  {
    icon: Bot,
    title: "Apex AI vs Manual Call Handling",
    apex: "Apex AI",
    traditional: "Manual / Voicemail",
    rows: [
      { outcome: "Answer rate", apex: "100%, 24/7", traditional: "30–60% during business hours" },
      { outcome: "Average response time", apex: "Under 10 seconds", traditional: "Hours — or never" },
      { outcome: "After-hours coverage", apex: "Always on", traditional: "Voicemail" },
      { outcome: "Lead qualification", apex: "Automatic, every call", traditional: "Inconsistent, person-dependent" },
      { outcome: "Appointment booking", apex: "On the call, automatically", traditional: "Manual callback required" },
      { outcome: "CRM update", apex: "Instant, structured", traditional: "Manual entry, often skipped" },
      { outcome: "Cost to scale", apex: "Flat monthly", traditional: "Linear with headcount" },
    ],
  },
  {
    icon: Workflow,
    title: "Apex Automation vs Manual Processes",
    apex: "Apex Automation",
    traditional: "Manual Ops",
    rows: [
      { outcome: "Quote turnaround", apex: "Minutes, automated", traditional: "Hours to days" },
      { outcome: "Customer follow-up", apex: "Always runs", traditional: "Only when someone remembers" },
      { outcome: "Review velocity", apex: "Asked at the right moment", traditional: "Sporadic, inconsistent" },
      { outcome: "Owner involvement", apex: "Reviews dashboards, not inboxes", traditional: "Bottleneck on every task" },
      { outcome: "Reporting", apex: "Live, attributable", traditional: "Manual spreadsheets" },
      { outcome: "Hiring leverage", apex: "Team handles 2–3× the volume", traditional: "Volume = headcount" },
    ],
  },
];

function ComparePage() {
  return (
    <>
      <PageHero
        eyebrow="Compare"
        title={<>Apex vs traditional — measured in real outcomes.</>}
        description="Forget feature checklists. Here's what changes for your organization when you choose Apex over the conventional alternative."
      >
        <div className="flex flex-wrap gap-3">
          <CTAButton to="/consultation">Start Discovery</CTAButton>
          <CTAButton to="/capabilities" variant="ghost">
            Explore Capabilities
          </CTAButton>
        </div>
      </PageHero>

      {groups.map((g, gi) => (
        <Section
          key={g.title}
          className={gi > 0 ? "border-t border-white/[0.06]" : ""}
        >
          <div className="mb-10 flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-primary/30 bg-primary/10 text-primary">
              <g.icon className="h-5 w-5" />
            </div>
            <SectionHeader title={g.title} />
          </div>

          {/* Desktop / tablet: split columns */}
          <div className="hidden gap-5 md:grid md:grid-cols-2">
            <ColumnCard label={g.apex} accent="primary" rows={g.rows.map((r) => ({ outcome: r.outcome, value: r.apex, good: true }))} />
            <ColumnCard label={g.traditional} accent="muted" rows={g.rows.map((r) => ({ outcome: r.outcome, value: r.traditional, good: false }))} />
          </div>

          {/* Mobile: stacked rows */}
          <div className="grid gap-4 md:hidden">
            {g.rows.map((r) => (
              <div key={r.outcome} className="rounded-2xl surface-card p-5">
                <div className="text-xs font-semibold uppercase tracking-[0.14em] text-silver-dim">
                  {r.outcome}
                </div>
                <div className="mt-3 grid gap-3">
                  <div className="rounded-lg border border-primary/30 bg-primary/[0.06] p-3">
                    <div className="text-[11px] uppercase tracking-[0.14em] text-primary/80">
                      {g.apex}
                    </div>
                    <div className="mt-1 flex items-start gap-2 text-sm text-silver-bright">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                      {r.apex}
                    </div>
                  </div>
                  <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-3">
                    <div className="text-[11px] uppercase tracking-[0.14em] text-silver-dim">
                      {g.traditional}
                    </div>
                    <div className="mt-1 flex items-start gap-2 text-sm text-silver-dim">
                      <X className="mt-0.5 h-4 w-4 shrink-0 text-silver-dim/60" />
                      {r.traditional}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Section>
      ))}

      <Section className="pb-32 border-t border-white/[0.06]">
        <div className="rounded-3xl border border-primary/20 bg-gradient-to-br from-[oklch(0.14_0.04_252)] to-[oklch(0.08_0.02_252)] p-10 text-center md:p-16">
          <h2 className="text-3xl font-semibold text-silver-bright md:text-4xl">
            The choice is structural, not cosmetic.
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-silver-dim">
            Apex isn't a better version of the traditional model — it's a different operating model. Start Discovery and we'll show you the difference in your numbers.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <CTAButton to="/consultation">Start Discovery</CTAButton>
            <CTAButton to="/roi-calculator" variant="ghost">
              Run the ROI numbers
            </CTAButton>
          </div>
        </div>
      </Section>
    </>
  );
}

function ColumnCard({
  label,
  rows,
  accent,
}: {
  label: string;
  rows: { outcome: string; value: string; good: boolean }[];
  accent: "primary" | "muted";
}) {
  const isApex = accent === "primary";
  return (
    <div
      className={`rounded-2xl p-7 ${
        isApex
          ? "border border-primary/40 bg-gradient-to-b from-[oklch(0.14_0.04_252)] to-[oklch(0.10_0.02_252)] glow-blue-soft"
          : "surface-card"
      }`}
    >
      <div className="mb-6 flex items-center justify-between">
        <div
          className={`text-sm font-semibold uppercase tracking-[0.16em] ${
            isApex ? "text-primary" : "text-silver-dim"
          }`}
        >
          {label}
        </div>
      </div>
      <dl className="space-y-4">
        {rows.map((r) => (
          <div key={r.outcome} className="border-b border-white/[0.05] pb-4 last:border-b-0 last:pb-0">
            <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-silver-dim">
              {r.outcome}
            </dt>
            <dd
              className={`mt-1.5 flex items-start gap-2 text-sm ${
                r.good ? "text-silver-bright" : "text-silver-dim"
              }`}
            >
              {r.good ? (
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              ) : (
                <X className="mt-0.5 h-4 w-4 shrink-0 text-silver-dim/60" />
              )}
              {r.value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
