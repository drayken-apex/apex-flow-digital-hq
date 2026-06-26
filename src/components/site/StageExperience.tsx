import { useEffect, useRef, useState } from "react";
import { Play, Pause, RotateCcw, ChevronLeft, ChevronRight } from "lucide-react";

export type Stage = {
  id: string;
  label: string;
  eyebrow: string;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  detail?: string[];
  accent?: string;
};

export function StageExperience({
  stages,
  autoMs = 3200,
  orientation = "horizontal",
  renderVisual,
}: {
  stages: Stage[];
  autoMs?: number;
  orientation?: "horizontal" | "vertical";
  renderVisual?: (stage: Stage, index: number) => React.ReactNode;
}) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const stage = stages[index];
  const timer = useRef<number | null>(null);

  useEffect(() => {
    if (!playing) return;
    timer.current = window.setTimeout(() => {
      setIndex((i) => (i + 1 >= stages.length ? 0 : i + 1));
    }, autoMs);
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, [playing, index, autoMs, stages.length]);

  const progress = ((index + 1) / stages.length) * 100;

  return (
    <div className="rounded-3xl border border-white/[0.08] bg-gradient-to-b from-[oklch(0.12_0.01_252)] to-[oklch(0.07_0.006_252)] p-6 md:p-10">
      {/* Controls */}
      <div className="mb-6 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground transition-all hover:-translate-y-0.5"
            aria-label={playing ? "Pause" : "Play"}
          >
            {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {playing ? "Pause" : "Autoplay"}
          </button>
          <button
            type="button"
            onClick={() => {
              setIndex(0);
              setPlaying(false);
            }}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.02] text-silver hover:bg-white/[0.06]"
            aria-label="Reset"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
        <div className="hidden text-xs uppercase tracking-[0.16em] text-silver-dim sm:block">
          Stage {index + 1} of {stages.length}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIndex((i) => Math.max(0, i - 1))}
            disabled={index === 0}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.02] text-silver hover:bg-white/[0.06] disabled:opacity-30"
            aria-label="Previous"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setIndex((i) => Math.min(stages.length - 1, i + 1))}
            disabled={index === stages.length - 1}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.02] text-silver hover:bg-white/[0.06] disabled:opacity-30"
            aria-label="Next"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Progress bar */}
      <div className="mb-8 h-1 overflow-hidden rounded-full bg-white/[0.06]">
        <div
          className="h-full bg-gradient-to-r from-primary to-blue-glow transition-all duration-500"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Stage rail */}
      <div className="mb-8 overflow-x-auto pb-2">
        <ol
          className={`flex gap-2 ${
            orientation === "vertical" ? "md:flex-col md:gap-1" : ""
          }`}
        >
          {stages.map((s, i) => {
            const active = i === index;
            const done = i < index;
            return (
              <li key={s.id} className="shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setIndex(i);
                    setPlaying(false);
                  }}
                  className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-all ${
                    active
                      ? "border-primary/60 bg-primary/15 text-silver-bright glow-blue-soft"
                      : done
                        ? "border-primary/30 bg-primary/[0.06] text-primary/80"
                        : "border-white/10 bg-white/[0.02] text-silver-dim hover:border-primary/30"
                  }`}
                >
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-semibold ${
                      active
                        ? "bg-primary text-primary-foreground"
                        : done
                          ? "bg-primary/20 text-primary"
                          : "bg-white/[0.06] text-silver-dim"
                    }`}
                  >
                    {i + 1}
                  </span>
                  {s.label}
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      {/* Active stage panel */}
      <div className="grid gap-8 lg:grid-cols-[1fr_1.1fr]">
        <div key={stage.id} className="animate-float-up">
          <div className="chip-blue mb-5 inline-flex">
            <stage.icon className="h-3.5 w-3.5" />
            {stage.eyebrow}
          </div>
          <h3 className="font-display text-3xl font-semibold text-silver-bright md:text-4xl">
            {stage.title}
          </h3>
          <p className="mt-4 text-pretty text-silver-dim md:text-lg">
            {stage.description}
          </p>
          {stage.detail && stage.detail.length > 0 && (
            <ul className="mt-6 space-y-2.5">
              {stage.detail.map((d) => (
                <li
                  key={d}
                  className="flex items-start gap-3 text-sm text-silver"
                >
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                  {d}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div key={`v-${stage.id}`} className="animate-float-up">
          {renderVisual ? (
            renderVisual(stage, index)
          ) : (
            <DefaultVisual stage={stage} />
          )}
        </div>
      </div>
    </div>
  );
}

function DefaultVisual({ stage }: { stage: Stage }) {
  return (
    <div className="relative flex h-full min-h-[260px] items-center justify-center overflow-hidden rounded-2xl border border-white/[0.06] bg-gradient-to-br from-[oklch(0.13_0.01_252)] to-[oklch(0.08_0.006_252)] p-8">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-primary/20 blur-3xl animate-pulse-glow"
      />
      <div className="relative flex h-28 w-28 items-center justify-center rounded-3xl border border-primary/30 bg-primary/10 text-primary">
        <stage.icon className="h-12 w-12" />
        <div
          aria-hidden
          className="absolute inset-0 rounded-3xl border border-primary/20 animate-pulse-glow"
        />
      </div>
    </div>
  );
}
