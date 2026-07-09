import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  ArrowRight, ArrowLeft, Check, Sparkles, RotateCcw, TrendingUp, Layers, Clock,
} from "lucide-react";
import { CTAButton, PageHero, Section } from "@/components/site/Section";

export const Route = createFileRoute("/build")({
  head: () => ({
    meta: [
      { title: "Build Your Platform — Apex Flow Solutions" },
      {
        name: "description",
        content:
          "Onboard into the Apex platform in two minutes. Answer six questions and we'll model your recommended platform tier, Apex stack, and estimated ROI.",
      },
      { property: "og:title", content: "Build Your Platform — Apex Flow Solutions" },
      {
        property: "og:description",
        content:
          "An interactive platform onboarding flow that maps your industry, size, software, and goals to the right Apex stack.",
      },
      { property: "og:url", content: "https://www.apexflowsolutions.org/build" },
      { property: "og:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
      { name: "twitter:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
    ],
    links: [{ rel: "canonical", href: "https://www.apexflowsolutions.org/build" }],
  }),
  component: BuildPage,
});

const industries = [
  "Home Services", "Healthcare", "Professional Services", "Legal", "Real Estate",
  "Construction", "Restaurant & Hospitality", "Retail & E-commerce", "Nonprofit",
  "Religious Organization", "Education", "Manufacturing", "Other",
];

const sizes = [
  "1–5 People", "6–20 People", "21–50 People", "51–100 People", "101–500 People", "500+ People",
];

const currentSoftware = [
  "GoHighLevel", "HubSpot", "Salesforce", "Zoho", "Jobber / Housecall Pro",
  "ServiceTitan", "Spreadsheets & Email", "A patchwork of tools", "Nothing in place yet",
];

type Bottleneck =
  | "missed-calls" | "fragmented-tools" | "manual-ops" | "no-visibility"
  | "slow-followup" | "website-conversion" | "scheduling" | "data-silos";

const bottlenecks: { id: Bottleneck; label: string; desc: string }[] = [
  { id: "missed-calls", label: "Missed calls & slow response", desc: "Leads cooling off before anyone follows up." },
  { id: "fragmented-tools", label: "Too many disconnected tools", desc: "Subscriptions stacked on subscriptions." },
  { id: "manual-ops", label: "Manual back-office work", desc: "Copy-paste, double entry, repetitive admin." },
  { id: "no-visibility", label: "No executive visibility", desc: "Leadership can't see what's actually happening." },
  { id: "slow-followup", label: "Inconsistent customer follow-up", desc: "Threads dropped, opportunities lost." },
  { id: "website-conversion", label: "Website doesn't convert", desc: "Traffic without leads." },
  { id: "scheduling", label: "Scheduling chaos", desc: "Phone tag, double-bookings, no-shows." },
  { id: "data-silos", label: "Data trapped in silos", desc: "Reporting requires exports and spreadsheets." },
];

type Goal = "grow" | "automate" | "modernize" | "ai" | "consolidate" | "scale";
const goals: { id: Goal; label: string }[] = [
  { id: "grow", label: "Grow revenue" },
  { id: "automate", label: "Automate operations" },
  { id: "modernize", label: "Modernize systems" },
  { id: "ai", label: "Deploy AI where it matters" },
  { id: "consolidate", label: "Consolidate vendors" },
  { id: "scale", label: "Scale without adding headcount" },
];

const bottleneckToModule: Record<Bottleneck, { name: string; reason: string }> = {
  "missed-calls": { name: "AI Receptionist + AI Phone", reason: "Answer every call in under 10 seconds, 24/7." },
  "fragmented-tools": { name: "Apex CRM + Operations Platform", reason: "One source of truth replacing five subscriptions." },
  "manual-ops": { name: "Workflow Automation Engine", reason: "Intake, dispatch, invoicing, follow-up — automated." },
  "no-visibility": { name: "Executive Dashboards + Analytics", reason: "Real-time leadership view across every module." },
  "slow-followup": { name: "SMS + Email Automation", reason: "Multi-channel journeys that follow up until conversion." },
  "website-conversion": { name: "Premium Website + Conversion Optimization", reason: "Engineered site wired to CRM and analytics." },
  "scheduling": { name: "Appointment Scheduling + Dispatch", reason: "Booking, routing, reminders — automatic." },
  "data-silos": { name: "Unified Data Layer + API Integrations", reason: "Every system writing into one connected graph." },
};

function tierFor(size: string, bottleneckCount: number, goalsCount: number): {
  tier: string; description: string;
} {
  const sizeScore = sizes.indexOf(size as never);
  const total = sizeScore + Math.min(bottleneckCount, 4) + Math.min(goalsCount, 3);
  if (total <= 2) return { tier: "Starter", description: "Foundational systems to get out of spreadsheets and missed calls." };
  if (total <= 5) return { tier: "Growth", description: "Core platform modules wired together to compound revenue." };
  if (total <= 8) return { tier: "Professional", description: "Full operations platform with analytics and AI decision support." };
  if (total <= 11) return { tier: "Enterprise", description: "Multi-location, multi-team architecture with enterprise reliability." };
  return { tier: "Platform", description: "Custom platform engagement with bespoke modules and dedicated engineering." };
}

function roiFor(size: string, bottleneckCount: number): { hours: string; recovered: string } {
  const sizeMultiplier = (sizes.indexOf(size as never) + 1) || 1;
  const hours = sizeMultiplier * 8 * Math.max(1, bottleneckCount);
  const recovered = sizeMultiplier * 4500 * Math.max(1, Math.min(bottleneckCount, 5));
  return {
    hours: `${hours}–${Math.round(hours * 1.6)} hours / month`,
    recovered: `$${recovered.toLocaleString()}–$${Math.round(recovered * 1.8).toLocaleString()} / month`,
  };
}

function timelineFor(tier: string): string {
  if (tier === "Starter") return "2–3 weeks";
  if (tier === "Growth") return "3–5 weeks";
  if (tier === "Professional") return "5–8 weeks";
  if (tier === "Enterprise") return "8–12 weeks";
  return "Scoped during Discovery";
}

const steps = [
  "Industry", "Company size", "Current software", "Biggest bottleneck", "Goals", "Your platform",
];

function BuildPage() {
  const [step, setStep] = useState(0);
  const [industry, setIndustry] = useState<string | null>(null);
  const [size, setSize] = useState<string | null>(null);
  const [software, setSoftware] = useState<string | null>(null);
  const [selected, setSelected] = useState<Bottleneck[]>([]);
  const [selectedGoals, setSelectedGoals] = useState<Goal[]>([]);

  const toggle = (c: Bottleneck) =>
    setSelected((s) => (s.includes(c) ? s.filter((x) => x !== c) : [...s, c]));
  const toggleGoal = (g: Goal) =>
    setSelectedGoals((s) => (s.includes(g) ? s.filter((x) => x !== g) : [...s, g]));

  const stack = useMemo(() => {
    const seen = new Set<string>();
    return selected.map((b) => bottleneckToModule[b]).filter((s) => {
      if (seen.has(s.name)) return false;
      seen.add(s.name); return true;
    });
  }, [selected]);

  const tier = useMemo(() => tierFor(size ?? "", selected.length, selectedGoals.length), [size, selected, selectedGoals]);
  const roi = useMemo(() => roiFor(size ?? "", selected.length), [size, selected]);

  const canNext =
    (step === 0 && industry) ||
    (step === 1 && size) ||
    (step === 2 && software) ||
    (step === 3 && selected.length > 0) ||
    (step === 4 && selectedGoals.length > 0) ||
    step === 5;

  const reset = () => {
    setStep(0); setIndustry(null); setSize(null); setSoftware(null); setSelected([]); setSelectedGoals([]);
  };

  return (
    <>
      <PageHero
        eyebrow="Build Your Platform"
        title={<>Onboard into Apex in two minutes.</>}
        description="Six questions. A modeled platform tier, recommended Apex stack, and estimated ROI — instantly. No email required to see your result."
      />

      <Section className="pb-32">
        <div className="mx-auto max-w-4xl">
          {/* Progress */}
          <div className="mb-10">
            <div className="flex items-center gap-2">
              {steps.map((_, i) => (
                <div key={i} className="flex flex-1 items-center gap-2">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-sm font-semibold transition-all ${
                      i < step
                        ? "border-primary/50 bg-primary/15 text-primary"
                        : i === step
                          ? "border-primary bg-primary text-primary-foreground glow-blue-soft"
                          : "border-white/10 bg-white/[0.02] text-silver-dim"
                    }`}
                  >
                    {i < step ? <Check className="h-4 w-4" /> : i + 1}
                  </div>
                  {i < steps.length - 1 && (
                    <div className={`h-px flex-1 transition-colors ${i < step ? "bg-primary/50" : "bg-white/10"}`} />
                  )}
                </div>
              ))}
            </div>
            <div className="mt-3 text-xs font-medium uppercase tracking-[0.16em] text-silver-dim">
              Step {step + 1} of {steps.length} · {steps[step]}
            </div>
          </div>

          <div className="rounded-3xl surface-card p-8 md:p-12">
            {step === 0 && (
              <StepGrid
                title="What industry does your organization operate in?"
                subtitle="We tailor the recommended platform to the operational realities of your sector."
                options={industries}
                value={industry}
                onPick={setIndustry}
              />
            )}
            {step === 1 && (
              <StepGrid
                title="How large is your team?"
                subtitle="Team size shapes which modules belong in your platform today — and which ones come next."
                options={sizes}
                value={size}
                onPick={setSize}
              />
            )}
            {step === 2 && (
              <StepGrid
                title="What software runs your organization today?"
                subtitle="We design migrations that preserve your data and your workflows — never rip-and-replace."
                options={currentSoftware}
                value={software}
                onPick={setSoftware}
              />
            )}
            {step === 3 && (
              <div>
                <h2 className="font-display text-2xl font-semibold text-silver-bright md:text-3xl">
                  What's the biggest bottleneck right now?
                </h2>
                <p className="mt-2 text-silver-dim">
                  Choose all that apply. We'll prioritize the modules that unblock the highest leverage first.
                </p>
                <div className="mt-8 grid gap-3 md:grid-cols-2">
                  {bottlenecks.map((c) => {
                    const on = selected.includes(c.id);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => toggle(c.id)}
                        className={`flex items-start gap-3 rounded-xl border p-4 text-left transition-all hover:-translate-y-0.5 ${
                          on
                            ? "border-primary/60 bg-primary/10 glow-blue-soft"
                            : "border-white/10 bg-white/[0.02] hover:border-primary/30"
                        }`}
                      >
                        <span
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                            on ? "border-primary bg-primary text-primary-foreground" : "border-white/20"
                          }`}
                        >
                          {on && <Check className="h-3 w-3" />}
                        </span>
                        <span className="flex-1">
                          <span className="block text-sm font-semibold text-silver-bright">{c.label}</span>
                          <span className="mt-1 block text-xs text-silver-dim">{c.desc}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            {step === 4 && (
              <div>
                <h2 className="font-display text-2xl font-semibold text-silver-bright md:text-3xl">
                  What outcomes matter most over the next 12 months?
                </h2>
                <p className="mt-2 text-silver-dim">
                  We model your platform tier against the goals you commit to.
                </p>
                <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {goals.map((g) => {
                    const on = selectedGoals.includes(g.id);
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => toggleGoal(g.id)}
                        className={`rounded-xl border p-4 text-left text-sm font-medium transition-all hover:-translate-y-0.5 ${
                          on
                            ? "border-primary/60 bg-primary/10 text-silver-bright glow-blue-soft"
                            : "border-white/10 bg-white/[0.02] text-silver hover:border-primary/30"
                        }`}
                      >
                        {g.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {step === 5 && (
              <div className="animate-float-up">
                <div className="chip-blue mb-5"><Sparkles className="h-3.5 w-3.5" /> Your modeled platform</div>
                <h2 className="font-display text-2xl font-semibold text-silver-bright md:text-3xl">
                  Here's the Apex platform we'd build for a{" "}
                  <span className="text-gradient-blue">{industry}</span> organization of{" "}
                  <span className="text-gradient-blue">{size}</span>.
                </h2>

                {/* Tier + ROI */}
                <div className="mt-8 grid gap-4 md:grid-cols-3">
                  <div className="rounded-2xl border border-primary/30 bg-primary/[0.06] p-5">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary/80">
                      <Layers className="h-3.5 w-3.5" /> Recommended platform
                    </div>
                    <div className="mt-2 font-display text-2xl font-semibold text-silver-bright">{tier.tier}</div>
                    <div className="mt-1 text-sm text-silver-dim">{tier.description}</div>
                  </div>
                  <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-silver-dim">
                      <TrendingUp className="h-3.5 w-3.5" /> Estimated ROI
                    </div>
                    <div className="mt-2 font-display text-lg font-semibold text-silver-bright">{roi.recovered}</div>
                    <div className="mt-1 text-xs text-silver-dim">+ {roi.hours} reclaimed</div>
                  </div>
                  <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-silver-dim">
                      <Clock className="h-3.5 w-3.5" /> Implementation
                    </div>
                    <div className="mt-2 font-display text-2xl font-semibold text-silver-bright">{timelineFor(tier.tier)}</div>
                  </div>
                </div>

                {/* Stack */}
                <div className="mt-8">
                  <div className="text-xs font-semibold uppercase tracking-[0.16em] text-silver-dim">
                    Your suggested Apex stack
                  </div>
                  <div className="mt-3 grid gap-3">
                    {stack.length > 0 ? stack.map((r) => (
                      <div key={r.name} className="flex items-start gap-4 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
                          <Check className="h-5 w-5" />
                        </div>
                        <div className="flex-1">
                          <div className="font-semibold text-silver-bright">{r.name}</div>
                          <div className="mt-1 text-sm text-silver-dim">{r.reason}</div>
                        </div>
                      </div>
                    )) : (
                      <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5 text-sm text-silver-dim">
                        We'll scope your stack during Discovery.
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-8 flex flex-wrap gap-3">
                  <CTAButton to="/consultation">Continue to Discovery</CTAButton>
                  <CTAButton to="/platform" variant="ghost">See the Ecosystem</CTAButton>
                  <button
                    type="button"
                    onClick={reset}
                    className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.02] px-5 py-3 text-sm font-semibold text-silver hover:bg-white/[0.06]"
                  >
                    <RotateCcw className="h-4 w-4" /> Start over
                  </button>
                </div>
              </div>
            )}
          </div>

          {step < 5 && (
            <div className="mt-6 flex items-center justify-between">
              <button
                type="button"
                disabled={step === 0}
                onClick={() => setStep((s) => Math.max(0, s - 1))}
                className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.02] px-5 py-3 text-sm font-semibold text-silver hover:bg-white/[0.06] disabled:opacity-40"
              >
                <ArrowLeft className="h-4 w-4" /> Back
              </button>
              <button
                type="button"
                disabled={!canNext}
                onClick={() => setStep((s) => Math.min(5, s + 1))}
                className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-all hover:-translate-y-0.5 disabled:opacity-40 disabled:hover:translate-y-0"
              >
                {step === 4 ? "Model my platform" : "Continue"}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </Section>
    </>
  );
}

function StepGrid({
  title, subtitle, options, value, onPick,
}: {
  title: string; subtitle: string; options: string[]; value: string | null; onPick: (v: string) => void;
}) {
  return (
    <div>
      <h2 className="font-display text-2xl font-semibold text-silver-bright md:text-3xl">{title}</h2>
      <p className="mt-2 text-silver-dim">{subtitle}</p>
      <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {options.map((o) => (
          <button
            key={o}
            type="button"
            onClick={() => onPick(o)}
            className={`rounded-xl border p-4 text-left text-sm font-medium transition-all hover:-translate-y-0.5 ${
              value === o
                ? "border-primary/60 bg-primary/10 text-silver-bright glow-blue-soft"
                : "border-white/10 bg-white/[0.02] text-silver hover:border-primary/30"
            }`}
          >
            {o}
          </button>
        ))}
      </div>
    </div>
  );
}
