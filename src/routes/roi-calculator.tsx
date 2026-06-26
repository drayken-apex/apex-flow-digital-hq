import { createFileRoute } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { Calculator, TrendingUp, AlertTriangle, Sparkles } from "lucide-react";
import { CTAButton, PageHero, Section } from "@/components/site/Section";
import { AnimatedCounter } from "@/components/site/AnimatedCounter";

export const Route = createFileRoute("/roi-calculator")({
  head: () => ({
    meta: [
      { title: "ROI Calculator — Apex Flow Solutions" },
      {
        name: "description",
        content:
          "Estimate how much revenue poor customer communication is costing you — and what Apex can recover.",
      },
      { property: "og:title", content: "ROI Calculator — Apex Flow Solutions" },
      {
        property: "og:description",
        content:
          "Calculate missed-call revenue loss and projected recovery with Apex Flow.",
      },
      { property: "og:url", content: "/roi-calculator" },
    ],
    links: [{ rel: "canonical", href: "/roi-calculator" }],
  }),
  component: ROIPage,
});

const businessTypes = [
  "Plumbing",
  "HVAC",
  "Electrical",
  "Roofing",
  "Landscaping",
  "Cleaning",
  "Auto Repair",
  "Medical",
  "Restaurant",
  "Other",
];

function ROIPage() {
  const [missed, setMissed] = useState(15);
  const [value, setValue] = useState(450);
  const [closeRate, setCloseRate] = useState(35);
  const [type, setType] = useState("HVAC");

  const { monthly, annual, recovery, suggestion } = useMemo(() => {
    const weeklyOpp = missed * value * (closeRate / 100);
    const monthlyOpp = weeklyOpp * 4.33;
    const annualOpp = monthlyOpp * 12;
    const rec = monthlyOpp * 0.65; // assume Apex recovers ~65%
    let s = "AI Receptionist + Customer Engagement";
    if (monthlyOpp > 25000)
      s = "Operations Platform + Workflow Automation";
    else if (monthlyOpp < 4000) s = "Growth tier (Starter modules)";
    return {
      monthly: monthlyOpp,
      annual: annualOpp,
      recovery: rec,
      suggestion: s,
    };
  }, [missed, value, closeRate]);

  return (
    <>
      <PageHero
        eyebrow="ROI Calculator"
        title={<>What are missed calls actually costing you?</>}
        description="Adjust the inputs to your real numbers. We'll estimate the revenue you're leaving on the table — and what Apex can realistically recover."
      />

      <Section className="pb-32">
        <div className="grid gap-8 lg:grid-cols-[1fr_1.1fr]">
          {/* Inputs */}
          <div className="rounded-3xl surface-card p-8 md:p-10">
            <div className="mb-6 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
                <Calculator className="h-5 w-5" />
              </div>
              <div className="font-display text-xl font-semibold text-silver-bright">
                Your organization
              </div>
            </div>

            <div className="space-y-7">
              <Field
                label="Missed calls per week"
                value={missed}
                min={0}
                max={100}
                step={1}
                onChange={setMissed}
                suffix="calls"
              />
              <Field
                label="Average job value"
                value={value}
                min={50}
                max={5000}
                step={25}
                onChange={setValue}
                prefix="$"
              />
              <Field
                label="Average close rate"
                value={closeRate}
                min={5}
                max={90}
                step={5}
                onChange={setCloseRate}
                suffix="%"
              />
              <div>
                <label className="mb-3 block text-xs font-semibold uppercase tracking-[0.14em] text-silver-dim">
                  Organization type
                </label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-silver-bright focus:border-primary/60 focus:outline-none"
                >
                  {businessTypes.map((b) => (
                    <option key={b} value={b} className="bg-background">
                      {b}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Results */}
          <div className="rounded-3xl border border-primary/20 bg-gradient-to-br from-[oklch(0.14_0.04_252)] to-[oklch(0.08_0.02_252)] p-8 md:p-10">
            <div className="mb-8">
              <div className="chip-blue inline-flex">
                <Sparkles className="h-3.5 w-3.5" /> Estimated impact
              </div>
            </div>

            <div className="space-y-6">
              <ResultRow
                icon={<AlertTriangle className="h-5 w-5" />}
                label="Estimated monthly opportunity loss"
                value={monthly}
                accent="warning"
              />
              <ResultRow
                icon={<AlertTriangle className="h-5 w-5" />}
                label="Estimated annual opportunity loss"
                value={annual}
                accent="warning"
              />
              <ResultRow
                icon={<TrendingUp className="h-5 w-5" />}
                label="Projected monthly recovery with Apex"
                value={recovery}
                accent="success"
              />
            </div>

            <div className="mt-8 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-5">
              <div className="text-xs font-semibold uppercase tracking-[0.16em] text-silver-dim">
                Suggested solution for{" "}
                <span className="text-primary">{type}</span>
              </div>
              <div className="mt-2 font-display text-xl font-semibold text-silver-bright">
                {suggestion}
              </div>
              <p className="mt-2 text-sm text-silver-dim">
                Recovery estimate assumes ~65% capture of currently-missed opportunities — typical for teams that deploy AI phone + automated follow-up.
              </p>
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <CTAButton to="/consultation">Start Discovery</CTAButton>
              <CTAButton to="/capabilities" variant="ghost">
                Explore Capabilities
              </CTAButton>
            </div>
          </div>
        </div>
      </Section>
    </>
  );
}

function Field({
  label,
  value,
  min,
  max,
  step,
  onChange,
  prefix = "",
  suffix = "",
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  prefix?: string;
  suffix?: string;
}) {
  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <label className="text-xs font-semibold uppercase tracking-[0.14em] text-silver-dim">
          {label}
        </label>
        <div className="font-display text-lg font-semibold text-silver-bright">
          {prefix}
          {value.toLocaleString()}
          {suffix && <span className="ml-1 text-silver-dim">{suffix}</span>}
        </div>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="apex-range w-full"
        aria-label={label}
      />
    </div>
  );
}

function ResultRow({
  icon,
  label,
  value,
  accent,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  accent: "warning" | "success";
}) {
  const accentCls =
    accent === "warning"
      ? "border-amber-400/30 bg-amber-400/[0.05] text-amber-300"
      : "border-emerald-400/30 bg-emerald-400/[0.05] text-emerald-300";
  return (
    <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5">
      <div className="flex items-center gap-3">
        <div
          className={`flex h-9 w-9 items-center justify-center rounded-lg border ${accentCls}`}
        >
          {icon}
        </div>
        <div className="text-xs font-semibold uppercase tracking-[0.14em] text-silver-dim">
          {label}
        </div>
      </div>
      <div className="mt-3 font-display text-3xl font-semibold text-silver-bright md:text-4xl">
        <AnimatedCounter value={Math.round(value)} prefix="$" duration={900} />
      </div>
    </div>
  );
}
