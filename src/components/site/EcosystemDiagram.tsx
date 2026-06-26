import { useState } from "react";
import {
  Globe,
  MousePointerClick,
  Database,
  Bot,
  CalendarCheck2,
  Workflow,
  BarChart3,
  Brain,
  LayoutDashboard,
  Layers,
} from "lucide-react";

type Node = {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  desc: string;
};

const NODES: Node[] = [
  { id: "website", label: "Website", icon: Globe, desc: "Engineered front door, instrumented end-to-end." },
  { id: "lead", label: "Lead Capture", icon: MousePointerClick, desc: "Every visitor, form, and signal — one pipeline." },
  { id: "crm", label: "CRM", icon: Database, desc: "Single source of truth for every relationship." },
  { id: "ai", label: "AI Receptionist", icon: Bot, desc: "Answers every call in under ten seconds." },
  { id: "schedule", label: "Scheduling", icon: CalendarCheck2, desc: "Booking, routing, reminders — automatic." },
  { id: "auto", label: "Automation", icon: Workflow, desc: "Intake, dispatch, follow-up, invoicing." },
  { id: "analytics", label: "Analytics", icon: BarChart3, desc: "Every event modeled and queryable." },
  { id: "ds", label: "Decision Support", icon: Brain, desc: "AI surfaces what matters next." },
  { id: "exec", label: "Executive Dashboard", icon: LayoutDashboard, desc: "Leadership pulse in real time." },
  { id: "platform", label: "The Apex Platform", icon: Layers, desc: "Every capability, one operating system." },
];

/**
 * Premium animated ecosystem diagram. Renders nodes in a vertical "data stream"
 * column with connecting lines and a soft glow. On hover, the active path is
 * illuminated up to and including the hovered node.
 *
 * Variants:
 *  - "compact": fits beside the hero on the homepage.
 *  - "full":    page-sized version used on /ecosystem.
 */
export function EcosystemDiagram({
  variant = "compact",
  className = "",
}: {
  variant?: "compact" | "full";
  className?: string;
}) {
  const [active, setActive] = useState<number | null>(null);

  const isFull = variant === "full";
  const padding = isFull ? "p-8 md:p-12" : "p-6 md:p-8";
  const gap = isFull ? "gap-3" : "gap-2.5";

  return (
    <div
      className={`relative overflow-hidden rounded-3xl border border-white/[0.08] bg-gradient-to-b from-[oklch(0.13_0.012_252)] to-[oklch(0.07_0.006_252)] shadow-elevated ${padding} ${className}`}
      onMouseLeave={() => setActive(null)}
    >
      {/* Background ambience */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-32 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-primary/20 blur-[100px]"
      />
      <div aria-hidden className="pointer-events-none absolute inset-0 grid-bg opacity-40" />

      {/* Header chip */}
      <div className="relative mb-5 flex items-center justify-between">
        <div className="chip">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-primary animate-pulse-glow" />
          Live ecosystem
        </div>
        <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-silver-dim">
          {String(NODES.length).padStart(2, "0")} modules · 1 platform
        </div>
      </div>

      <div className={`relative flex flex-col ${gap}`}>
        {NODES.map((n, i) => {
          const Icon = n.icon;
          const isActive = active !== null && i <= active;
          const isLast = i === NODES.length - 1;
          const isHovered = active === i;

          return (
            <div key={n.id} className="relative">
              <button
                type="button"
                onMouseEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                aria-label={n.label}
                className={`group relative flex w-full items-center gap-3 overflow-hidden rounded-xl border px-3.5 py-3 text-left transition-all duration-300 ${
                  isLast
                    ? "border-primary/40 bg-gradient-to-r from-primary/15 to-primary/[0.04]"
                    : isActive
                      ? "border-primary/50 bg-primary/[0.07]"
                      : "border-white/[0.07] bg-white/[0.015] hover:border-primary/30"
                }`}
              >
                {/* sweeping shimmer on hover */}
                <span
                  aria-hidden
                  className={`pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-primary/15 to-transparent transition-transform duration-700 ${
                    isHovered ? "translate-x-[300%]" : ""
                  }`}
                />
                <span
                  className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                    isActive || isLast
                      ? "border-primary/40 bg-primary/15 text-primary"
                      : "border-white/10 bg-white/[0.02] text-silver"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span className="relative min-w-0 flex-1">
                  <span
                    className={`block truncate text-sm font-semibold transition-colors ${
                      isActive || isLast ? "text-silver-bright" : "text-silver"
                    }`}
                  >
                    {n.label}
                  </span>
                  {(isFull || isHovered) && (
                    <span className="mt-0.5 block truncate text-xs text-silver-dim">
                      {n.desc}
                    </span>
                  )}
                </span>
                <span
                  className={`relative font-mono text-[10px] uppercase tracking-[0.16em] transition-colors ${
                    isActive || isLast ? "text-primary/80" : "text-silver-dim/60"
                  }`}
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
              </button>

              {!isLast && (
                <div className="relative flex h-3 items-center justify-center" aria-hidden>
                  <span
                    className={`block h-3 w-px transition-colors ${
                      isActive ? "bg-primary/60" : "bg-white/10"
                    }`}
                  />
                  {isActive && (
                    <span className="absolute h-1.5 w-1.5 rounded-full bg-primary shadow-[0_0_12px_2px_oklch(0.62_0.215_252_/_0.7)]" />
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
