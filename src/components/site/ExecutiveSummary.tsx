import { Briefcase, Users, Clock, TrendingUp, Sparkles } from "lucide-react";
import { Section } from "./Section";

export function ExecutiveSummary({
  problem,
  beneficiary,
  timeline,
  outcomes,
  edge,
}: {
  problem: string;
  beneficiary: string;
  timeline: string;
  outcomes: string;
  edge: string;
}) {
  const rows = [
    { icon: Briefcase, label: "Business problem", body: problem },
    { icon: Users, label: "Who benefits most", body: beneficiary },
    { icon: Clock, label: "Implementation timeline", body: timeline },
    { icon: TrendingUp, label: "Measurable outcomes", body: outcomes },
    { icon: Sparkles, label: "Why Apex", body: edge },
  ];
  return (
    <Section className="border-t border-white/[0.06]">
      <div className="rounded-3xl border border-white/[0.08] bg-gradient-to-b from-[oklch(0.12_0.01_252)] to-[oklch(0.08_0.006_252)] p-8 md:p-12">
        <div className="mb-8 flex items-center gap-3">
          <div className="chip-blue">Executive summary</div>
          <div className="hairline flex-1" />
        </div>
        <dl className="grid gap-6 md:grid-cols-2 lg:grid-cols-5">
          {rows.map((r) => (
            <div key={r.label} className="flex flex-col gap-3">
              <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-primary/30 bg-primary/10 text-primary">
                <r.icon className="h-4 w-4" />
              </div>
              <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-silver-dim">
                {r.label}
              </dt>
              <dd className="text-sm leading-relaxed text-silver">{r.body}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Section>
  );
}
