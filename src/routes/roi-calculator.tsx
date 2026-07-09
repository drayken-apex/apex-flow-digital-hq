import { createFileRoute } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { Calculator, TrendingUp, AlertTriangle, Sparkles, Clock, Users } from "lucide-react";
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
      { property: "og:url", content: "https://www.apexflowsolutions.org/roi-calculator" },
      { property: "og:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
      { name: "twitter:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
    ],
    links: [{ rel: "canonical", href: "https://www.apexflowsolutions.org/roi-calculator" }],
  }),
  component: ROIPage,
});

/**
 * Per-industry tuning:
 *  - jobHint: sensible starting avg job value
 *  - captureRate: realistic share of currently-missed opportunities Apex recovers
 *      (drives the "recovery with Apex" number so it varies by industry)
 *  - repeatMultiplier: LTV lift from repeat + referral once the customer is captured
 *  - urgencyFactor: how much of a missed call is lost forever vs. recoverable later
 *      (higher = more urgent trade → more $$ lost per missed call)
 *  - marginPct: typical gross margin used for "true profit impact"
 *  - suggestion: default recommended stack for this vertical
 */
const industry: Record<
  string,
  {
    jobHint: number;
    captureRate: number;
    repeatMultiplier: number;
    urgencyFactor: number;
    marginPct: number;
    suggestion: string;
  }
> = {
  Plumbing:    { jobHint: 480,  captureRate: 0.72, repeatMultiplier: 1.9, urgencyFactor: 0.95, marginPct: 0.42, suggestion: "AI Receptionist + Emergency Dispatch Automation" },
  HVAC:        { jobHint: 620,  captureRate: 0.68, repeatMultiplier: 2.4, urgencyFactor: 0.90, marginPct: 0.38, suggestion: "AI Receptionist + Maintenance Plan Automation" },
  Electrical:  { jobHint: 540,  captureRate: 0.66, repeatMultiplier: 1.8, urgencyFactor: 0.85, marginPct: 0.40, suggestion: "AI Receptionist + Quote-to-Schedule Workflow" },
  Roofing:     { jobHint: 6200, captureRate: 0.55, repeatMultiplier: 1.2, urgencyFactor: 0.70, marginPct: 0.28, suggestion: "Lead Response Automation + Inspection Booking" },
  Landscaping: { jobHint: 320,  captureRate: 0.60, repeatMultiplier: 2.8, urgencyFactor: 0.55, marginPct: 0.35, suggestion: "Recurring Service Automation + Route CRM" },
  Cleaning:    { jobHint: 220,  captureRate: 0.62, repeatMultiplier: 3.4, urgencyFactor: 0.50, marginPct: 0.45, suggestion: "Recurring Booking + SMS Reminders" },
  "Auto Repair": { jobHint: 520, captureRate: 0.64, repeatMultiplier: 2.1, urgencyFactor: 0.75, marginPct: 0.36, suggestion: "AI Intake + Digital Inspection Follow-Up" },
  Medical:     { jobHint: 280,  captureRate: 0.70, repeatMultiplier: 3.2, urgencyFactor: 0.65, marginPct: 0.55, suggestion: "AI Scheduling + Patient Reactivation" },
  Restaurant:  { jobHint: 60,   captureRate: 0.58, repeatMultiplier: 4.5, urgencyFactor: 0.40, marginPct: 0.18, suggestion: "Reservation Bot + Reactivation Campaigns" },
  Other:       { jobHint: 400,  captureRate: 0.62, repeatMultiplier: 2.0, urgencyFactor: 0.75, marginPct: 0.35, suggestion: "AI Receptionist + Customer Engagement" },
};

const businessTypes = Object.keys(industry);

function ROIPage() {
  const [type, setType] = useState("HVAC");
  const [missed, setMissed] = useState(15);
  const [value, setValue] = useState(industry["HVAC"].jobHint);
  const [closeRate, setCloseRate] = useState(35);
  const [responseMin, setResponseMin] = useState(45); // current avg response time
  const [teamSize, setTeamSize] = useState(4);
  const [monthlyLeads, setMonthlyLeads] = useState(120);

  const cfg = industry[type];

  // Update the average job hint whenever the industry changes (only if user hasn't
  // moved far from the previous hint — otherwise respect their input).
  const handleType = (t: string) => {
    setType(t);
    const prevHint = industry[type].jobHint;
    if (Math.abs(value - prevHint) < prevHint * 0.15) {
      setValue(industry[t].jobHint);
    }
  };

  const results = useMemo(() => {
    // Response-time penalty: leads decay ~logarithmically with response time.
    // <5 min ≈ 1.0, 30 min ≈ 0.65, 60 min ≈ 0.45, 4h+ ≈ 0.25.
    const responsePenalty =
      responseMin <= 5 ? 1 : Math.max(0.2, 1 - 0.18 * Math.log2(responseMin / 5 + 1));

    // Currently-captured revenue (from leads that DO get answered).
    const currentMonthlyRevenue =
      monthlyLeads * (closeRate / 100) * responsePenalty * value;

    // Opportunity loss — from missed calls specifically.
    const weeklyMissedOpp = missed * value * (closeRate / 100) * cfg.urgencyFactor;
    const monthlyMissedOpp = weeklyMissedOpp * 4.33;
    const annualMissedOpp = monthlyMissedOpp * 12;

    // Slow-response leakage — leads answered too late convert worse.
    const responseLeak = monthlyLeads * (closeRate / 100) * (1 - responsePenalty) * value;

    // Total addressable monthly loss.
    const totalMonthlyLoss = monthlyMissedOpp + responseLeak;

    // Apex recovery = capture rate × missed-call loss + 80% of response leak
    // (response leak is easier to fix than fundamentally missed calls).
    const recovery = monthlyMissedOpp * cfg.captureRate + responseLeak * 0.8;

    // Repeat & referral lift on newly-captured customers over 12 months.
    const ltvLift = recovery * cfg.repeatMultiplier;

    // True profit impact (gross margin applied).
    const profitImpact = recovery * cfg.marginPct;

    // Time saved per week — dispatcher labor no longer chasing missed calls +
    // manual follow-up. Rough: 4 min per missed call + 2 min per slow-response lead.
    const hoursSavedPerWeek =
      (missed * 4 + monthlyLeads * (1 - responsePenalty) * 2 * (7 / 30)) / 60;

    // Suggested tier — driven by monthly recovery AND team size.
    let tier = cfg.suggestion;
    if (recovery > 30000 || teamSize > 15) {
      tier = "Operations Platform + Custom Workflow Suite";
    } else if (recovery < 2500 && teamSize <= 3) {
      tier = "Starter — AI Receptionist + SMS Follow-Up";
    }

    // Payback: assume mid-tier retainer ~ $1,800/mo baseline scaled by team size.
    const monthlyInvestment = Math.min(6500, 1200 + teamSize * 180);
    const paybackDays =
      profitImpact > 0
        ? Math.max(1, Math.round((monthlyInvestment / profitImpact) * 30))
        : 999;
    const roiMultiple = profitImpact / monthlyInvestment;

    return {
      currentMonthlyRevenue,
      monthlyMissedOpp,
      responseLeak,
      totalMonthlyLoss,
      annualMissedOpp,
      recovery,
      ltvLift,
      profitImpact,
      hoursSavedPerWeek,
      tier,
      paybackDays,
      roiMultiple,
      monthlyInvestment,
    };
  }, [missed, value, closeRate, responseMin, teamSize, monthlyLeads, cfg]);

  return (
    <>
      <PageHero
        eyebrow="ROI Calculator"
        title={<>What is your communication gap actually costing you?</>}
        description="Dial in your real numbers. Every input reshapes the estimate — industry, missed calls, response time, close rate, and team size all matter."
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
              <div>
                <label className="mb-3 block text-xs font-semibold uppercase tracking-[0.14em] text-silver-dim">
                  Organization type
                </label>
                <select
                  value={type}
                  onChange={(e) => handleType(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-silver-bright focus:border-primary/60 focus:outline-none"
                >
                  {businessTypes.map((b) => (
                    <option key={b} value={b} className="bg-background">
                      {b}
                    </option>
                  ))}
                </select>
              </div>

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
                min={40}
                max={15000}
                step={20}
                onChange={setValue}
                prefix="$"
              />
              <Field
                label="Average close rate"
                value={closeRate}
                min={5}
                max={90}
                step={1}
                onChange={setCloseRate}
                suffix="%"
              />
              <Field
                label="Avg response time to new leads"
                value={responseMin}
                min={1}
                max={480}
                step={1}
                onChange={setResponseMin}
                suffix="min"
              />
              <Field
                label="Monthly inbound leads"
                value={monthlyLeads}
                min={5}
                max={2000}
                step={5}
                onChange={setMonthlyLeads}
              />
              <Field
                label="Team size"
                value={teamSize}
                min={1}
                max={100}
                step={1}
                onChange={setTeamSize}
                suffix="people"
              />
            </div>
          </div>

          {/* Results */}
          <div className="rounded-3xl border border-primary/20 bg-gradient-to-br from-[oklch(0.14_0.04_252)] to-[oklch(0.08_0.02_252)] p-8 md:p-10">
            <div className="mb-8 flex items-center justify-between">
              <div className="chip-blue inline-flex">
                <Sparkles className="h-3.5 w-3.5" /> Estimated impact
              </div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-silver-dim">
                Tuned for <span className="text-primary">{type}</span>
              </div>
            </div>

            <div className="space-y-4">
              <ResultRow
                icon={<AlertTriangle className="h-5 w-5" />}
                label="Monthly loss — missed calls"
                value={results.monthlyMissedOpp}
                accent="warning"
              />
              <ResultRow
                icon={<Clock className="h-5 w-5" />}
                label="Monthly loss — slow response leakage"
                value={results.responseLeak}
                accent="warning"
              />
              <ResultRow
                icon={<AlertTriangle className="h-5 w-5" />}
                label="Estimated annual missed opportunity"
                value={results.annualMissedOpp}
                accent="warning"
              />
              <ResultRow
                icon={<TrendingUp className="h-5 w-5" />}
                label="Projected monthly revenue recovery with Apex"
                value={results.recovery}
                accent="success"
              />
              <ResultRow
                icon={<TrendingUp className="h-5 w-5" />}
                label="12-month LTV lift (repeat + referral)"
                value={results.ltvLift}
                accent="success"
              />
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3">
              <MiniStat
                label="Payback period"
                value={
                  results.paybackDays >= 999
                    ? "—"
                    : `${results.paybackDays} days`
                }
              />
              <MiniStat
                label="Est. ROI multiple"
                value={
                  isFinite(results.roiMultiple) && results.roiMultiple > 0
                    ? `${results.roiMultiple.toFixed(1)}×`
                    : "—"
                }
              />
              <MiniStat
                label="Team hours saved / week"
                value={`${results.hoursSavedPerWeek.toFixed(1)} hrs`}
                icon={<Users className="h-3.5 w-3.5" />}
              />
              <MiniStat
                label="Est. monthly investment"
                value={`$${results.monthlyInvestment.toLocaleString()}`}
              />
            </div>

            <div className="mt-8 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-5">
              <div className="text-xs font-semibold uppercase tracking-[0.16em] text-silver-dim">
                Recommended stack for{" "}
                <span className="text-primary">{type}</span>
              </div>
              <div className="mt-2 font-display text-xl font-semibold text-silver-bright">
                {results.tier}
              </div>
              <p className="mt-2 text-sm text-silver-dim">
                Recovery uses a{" "}
                <span className="text-silver-bright">
                  {Math.round(cfg.captureRate * 100)}%
                </span>{" "}
                capture rate typical for {type.toLowerCase()} operators, weighted by
                your response time and close rate. Profit impact applies a{" "}
                {Math.round(cfg.marginPct * 100)}% gross margin.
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
      <div className="mt-3 font-display text-2xl font-semibold text-silver-bright md:text-3xl">
        <AnimatedCounter value={Math.round(value)} prefix="$" duration={700} />
      </div>
    </div>
  );
}

function MiniStat({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon?: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-3">
      <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-silver-dim">
        {icon}
        {label}
      </div>
      <div className="mt-1 font-display text-lg font-semibold text-silver-bright">
        {value}
      </div>
    </div>
  );
}
