import { AnimatedCounter } from "./AnimatedCounter";
import { Section, SectionHeader } from "./Section";

const stats = [
  { value: 1, suffix: "+", label: "Businesses served", note: "Founding cohort" },
  { value: 100, suffix: "%", label: "U.S. operated", note: "Missouri LLC" },
  { value: 9, suffix: "s", label: "Avg. response time", note: "AI replies" },
  { value: 24, suffix: "/7", label: "Always answering", note: "No downtime" },
];

export function TrustStats({
  eyebrow = "Built for trust",
  title = "Real numbers. Real systems. Updated as we grow.",
  description = "We won't fabricate metrics. These are the figures we can verify today — replaced and expanded as our founding cohort scales.",
}: {
  eyebrow?: string;
  title?: string;
  description?: string;
}) {
  return (
    <Section className="border-t border-white/[0.06]">
      <SectionHeader eyebrow={eyebrow} title={title} description={description} />
      <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <div
            key={s.label}
            className="relative overflow-hidden rounded-2xl surface-card surface-card-hover p-7"
          >
            <div className="font-display text-5xl font-semibold text-silver-bright">
              <AnimatedCounter value={s.value} suffix={s.suffix} />
            </div>
            <div className="mt-3 text-sm font-medium text-silver">{s.label}</div>
            <div className="mt-1 text-xs uppercase tracking-[0.14em] text-silver-dim">
              {s.note}
            </div>
            <div
              aria-hidden
              className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-primary/10 blur-2xl"
            />
          </div>
        ))}
      </div>
    </Section>
  );
}
