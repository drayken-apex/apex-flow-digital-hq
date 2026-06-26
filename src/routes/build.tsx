import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  ArrowLeft,
  Check,
  Sparkles,
  RotateCcw,
} from "lucide-react";
import { CTAButton, PageHero, Section } from "@/components/site/Section";

export const Route = createFileRoute("/build")({
  head: () => ({
    meta: [
      { title: "Build Your Apex Solution — Apex Flow Solutions" },
      {
        name: "description",
        content:
          "Answer four quick questions and get a personalized recommendation of the Apex services, timeline, and next step that fit your business.",
      },
      {
        property: "og:title",
        content: "Build Your Apex Solution — Apex Flow Solutions",
      },
      {
        property: "og:description",
        content:
          "An interactive solution builder that maps your industry, size, and challenges to the right Apex services.",
      },
      { property: "og:url", content: "/build" },
    ],
    links: [{ rel: "canonical", href: "/build" }],
  }),
  component: BuildPage,
});

const industries = [
  "Plumbing",
  "HVAC",
  "Electrical",
  "Roofing",
  "Landscaping",
  "Cleaning",
  "Restaurant",
  "Medical",
  "Law Firm",
  "Auto Repair",
  "Retail",
  "Manufacturing",
  "Other",
];

const sizes = [
  "1–5 Employees",
  "6–20 Employees",
  "21–50 Employees",
  "51–100 Employees",
  "100+ Employees",
];

type Challenge =
  | "missed-calls"
  | "website"
  | "scheduling"
  | "follow-up"
  | "crm"
  | "automation"
  | "ai"
  | "growth"
  | "marketing"
  | "workflows";

const challenges: { id: Challenge; label: string }[] = [
  { id: "missed-calls", label: "Missed Calls" },
  { id: "website", label: "Need a Better Website" },
  { id: "scheduling", label: "Manual Scheduling" },
  { id: "follow-up", label: "Customer Follow-Up" },
  { id: "crm", label: "CRM Organization" },
  { id: "automation", label: "Business Automation" },
  { id: "ai", label: "AI Implementation" },
  { id: "growth", label: "Growth Strategy" },
  { id: "marketing", label: "Marketing" },
  { id: "workflows", label: "Internal Workflows" },
];

const challengeToService: Record<
  Challenge,
  { name: string; href: string; reason: string }
> = {
  "missed-calls": {
    name: "AI Phone Automation",
    href: "/services/ai-phone",
    reason: "Answer every call in under 10 seconds, 24/7.",
  },
  website: {
    name: "Premium Website Development",
    href: "/services/website-development",
    reason: "Hand-built, conversion-engineered site with bookings wired in.",
  },
  scheduling: {
    name: "Scheduling Systems",
    href: "/services/scheduling",
    reason: "Online booking, smart routing, and reminders.",
  },
  "follow-up": {
    name: "AI Customer Communication",
    href: "/services/ai-communication",
    reason: "Two-way SMS, email, and chat that follow up until the lead converts.",
  },
  crm: {
    name: "CRM & Workflow Integration",
    href: "/services/crm-workflows",
    reason: "One source of truth for leads, jobs, and customers.",
  },
  automation: {
    name: "Business Automation",
    href: "/services/business-automation",
    reason: "Quotes, intake, dispatch, invoicing — done automatically.",
  },
  ai: {
    name: "Custom AI Systems",
    href: "/services/ai-automation",
    reason: "Bespoke AI tools tailored to your operation.",
  },
  growth: {
    name: "Digital Growth Solutions",
    href: "/services/digital-growth",
    reason: "Local SEO, review velocity, and paid acquisition.",
  },
  marketing: {
    name: "Digital Growth Solutions",
    href: "/services/digital-growth",
    reason: "Acquisition systems engineered to compound monthly.",
  },
  workflows: {
    name: "Business Automation",
    href: "/services/business-automation",
    reason: "Eliminate repetitive internal busywork.",
  },
};

function timelineFor(size: string, chosen: number): string {
  const base = size.startsWith("1") || size.startsWith("6") ? 2 : 4;
  const add = chosen >= 5 ? 4 : chosen >= 3 ? 2 : 1;
  return `${base}–${base + add} weeks`;
}

function BuildPage() {
  const [step, setStep] = useState(0);
  const [industry, setIndustry] = useState<string | null>(null);
  const [size, setSize] = useState<string | null>(null);
  const [selected, setSelected] = useState<Challenge[]>([]);

  const toggle = (c: Challenge) =>
    setSelected((s) => (s.includes(c) ? s.filter((x) => x !== c) : [...s, c]));

  const recommendations = useMemo(() => {
    const seen = new Set<string>();
    const list = selected
      .map((c) => challengeToService[c])
      .filter((s) => {
        if (seen.has(s.href)) return false;
        seen.add(s.href);
        return true;
      });
    return list.length
      ? list
      : [
          {
            name: "Free strategy consultation",
            href: "/consultation",
            reason: "A 20-minute working call to map your fastest path to ROI.",
          },
        ];
  }, [selected]);

  const canNext =
    (step === 0 && industry) ||
    (step === 1 && size) ||
    (step === 2 && selected.length > 0) ||
    step === 3;

  const reset = () => {
    setStep(0);
    setIndustry(null);
    setSize(null);
    setSelected([]);
  };

  return (
    <>
      <PageHero
        eyebrow="Build Your Apex Solution"
        title={<>Tell us about your business. We'll map the right systems.</>}
        description="Four quick questions. A personalized recommendation. No email required to see your result."
      />

      <Section className="pb-32">
        <div className="mx-auto max-w-4xl">
          {/* Progress */}
          <div className="mb-10 flex items-center gap-3">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex flex-1 items-center gap-3">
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
                {i < 3 && (
                  <div
                    className={`h-px flex-1 transition-colors ${
                      i < step ? "bg-primary/50" : "bg-white/10"
                    }`}
                  />
                )}
              </div>
            ))}
          </div>

          <div className="rounded-3xl surface-card p-8 md:p-12">
            {step === 0 && (
              <div>
                <h2 className="font-display text-2xl font-semibold text-silver-bright md:text-3xl">
                  What industry are you in?
                </h2>
                <p className="mt-2 text-silver-dim">
                  We tailor recommendations to the operational realities of your business.
                </p>
                <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {industries.map((i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setIndustry(i)}
                      className={`rounded-xl border p-4 text-left text-sm font-medium transition-all hover:-translate-y-0.5 ${
                        industry === i
                          ? "border-primary/60 bg-primary/10 text-silver-bright glow-blue-soft"
                          : "border-white/10 bg-white/[0.02] text-silver hover:border-primary/30"
                      }`}
                    >
                      {i}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {step === 1 && (
              <div>
                <h2 className="font-display text-2xl font-semibold text-silver-bright md:text-3xl">
                  How big is your team?
                </h2>
                <p className="mt-2 text-silver-dim">
                  This shapes implementation pace and which automations matter most.
                </p>
                <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {sizes.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSize(s)}
                      className={`rounded-xl border p-4 text-left text-sm font-medium transition-all hover:-translate-y-0.5 ${
                        size === s
                          ? "border-primary/60 bg-primary/10 text-silver-bright glow-blue-soft"
                          : "border-white/10 bg-white/[0.02] text-silver hover:border-primary/30"
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {step === 2 && (
              <div>
                <h2 className="font-display text-2xl font-semibold text-silver-bright md:text-3xl">
                  What are you trying to solve?
                </h2>
                <p className="mt-2 text-silver-dim">
                  Choose all that apply. We'll prioritize the highest-leverage systems first.
                </p>
                <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-2">
                  {challenges.map((c) => {
                    const on = selected.includes(c.id);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => toggle(c.id)}
                        className={`flex items-center justify-between gap-3 rounded-xl border p-4 text-left text-sm font-medium transition-all hover:-translate-y-0.5 ${
                          on
                            ? "border-primary/60 bg-primary/10 text-silver-bright glow-blue-soft"
                            : "border-white/10 bg-white/[0.02] text-silver hover:border-primary/30"
                        }`}
                      >
                        <span>{c.label}</span>
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                            on
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-white/20"
                          }`}
                        >
                          {on && <Check className="h-3 w-3" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="animate-float-up">
                <div className="chip-blue mb-5">
                  <Sparkles className="h-3.5 w-3.5" />
                  Your personalized recommendation
                </div>
                <h2 className="font-display text-2xl font-semibold text-silver-bright md:text-3xl">
                  Here's what we'd build for a{" "}
                  <span className="text-gradient-blue">{industry}</span> team of{" "}
                  <span className="text-gradient-blue">{size}</span>.
                </h2>

                <div className="mt-8 grid gap-3">
                  <div className="text-xs font-semibold uppercase tracking-[0.16em] text-silver-dim">
                    Recommended Apex services
                  </div>
                  {recommendations.map((r) => (
                    <a
                      key={r.href}
                      href={r.href}
                      className="group flex items-start gap-4 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5 transition-all hover:border-primary/40 hover:-translate-y-0.5"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
                        <Check className="h-5 w-5" />
                      </div>
                      <div className="flex-1">
                        <div className="font-semibold text-silver-bright">
                          {r.name}
                        </div>
                        <div className="mt-1 text-sm text-silver-dim">
                          {r.reason}
                        </div>
                      </div>
                      <ArrowRight className="mt-2 h-4 w-4 text-silver-dim transition-transform group-hover:translate-x-1 group-hover:text-primary" />
                    </a>
                  ))}
                </div>

                <div className="mt-8 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5">
                    <div className="text-xs font-semibold uppercase tracking-[0.16em] text-silver-dim">
                      Estimated implementation
                    </div>
                    <div className="mt-2 font-display text-2xl font-semibold text-silver-bright">
                      {timelineFor(size ?? "", recommendations.length)}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-primary/30 bg-primary/[0.06] p-5">
                    <div className="text-xs font-semibold uppercase tracking-[0.16em] text-primary/80">
                      Suggested next step
                    </div>
                    <div className="mt-2 font-display text-2xl font-semibold text-silver-bright">
                      Free 20-min consultation
                    </div>
                  </div>
                </div>

                <div className="mt-8 flex flex-wrap gap-3">
                  <CTAButton to="/consultation">Start Discovery</CTAButton>
                  <CTAButton to="/capabilities" variant="ghost">
                    Explore Capabilities
                  </CTAButton>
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

          {/* Nav */}
          {step < 3 && (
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
                onClick={() => setStep((s) => Math.min(3, s + 1))}
                className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-all hover:-translate-y-0.5 disabled:opacity-40 disabled:hover:translate-y-0"
              >
                {step === 2 ? "Generate recommendation" : "Continue"}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </Section>
    </>
  );
}
