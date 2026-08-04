import { Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, CircleDot, Lock, Play, RotateCcw } from "lucide-react";

/**
 * ApexEngine — the Experience Layer primitives (Phase 2).
 *
 * These are not decorated cards. They are *instruments the visitor operates*.
 * Each one obeys the Apex Design Language (docs/apex-design-language.md):
 * one curve, one accent, engraved indices, instrument wells, a lit spine —
 * and each one teaches a fact that cannot be learned by reading.
 *
 *   SignalRun    — a live operation the visitor triggers and watches propagate.
 *   Continuation — a story that deliberately runs out of room on this page.
 *   Readout      — telemetry that only exists because something actually ran.
 */

const EASE = "cubic-bezier(0.16, 0.84, 0.44, 1)";

function prefersReduced() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/* ══════════════════════════════════════════════════════════ SignalRun ══ */

export type RunStage = {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  /** What this stage *does* — written as an operation, not a benefit. */
  action: string;
  /** The mechanism, shown when the stage is selected. */
  detail: string;
  /** Real-world dwell time for this stage, in milliseconds. */
  ms: number;
};

type LogRow = { at: number; label: string; action: string };

/**
 * SignalRun — the signature Apex moment.
 *
 * The visitor presses ENGAGE and a single operational signal travels the
 * stack. Each stage lights in true order of operations, emits a timestamped
 * telemetry row, and advances the readouts. Clicking any stage re-seeds the
 * run from that point, which teaches dependency direction: upstream stages
 * are skipped, downstream stages always follow.
 */
export function SignalRun({
  stages,
  eyebrow = "Live run",
  trigger = "Engage signal",
  className = "",
}: {
  stages: RunStage[];
  eyebrow?: string;
  trigger?: string;
  className?: string;
}) {
  const [cursor, setCursor] = useState(-1);
  const [seed, setSeed] = useState(0);
  const [running, setRunning] = useState(false);
  const [selected, setSelected] = useState(0);
  const [log, setLog] = useState<LogRow[]>([]);
  const [elapsed, setElapsed] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clear = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  }, []);

  useEffect(() => clear, [clear]);

  const push = useCallback(
    (index: number, at: number) => {
      const s = stages[index];
      if (!s) return;
      setLog((prev) => [...prev, { at, label: s.label, action: s.action }]);
    },
    [stages],
  );

  const start = useCallback(
    (from: number) => {
      clear();
      setSeed(from);
      setSelected(from);
      setLog([]);
      setElapsed(0);

      if (prefersReduced()) {
        const total = stages.slice(from).reduce((a, s) => a + s.ms, 0);
        let t = 0;
        setLog(
          stages.slice(from).map((s) => {
            t += s.ms;
            return { at: t, label: s.label, action: s.action };
          }),
        );
        setElapsed(total);
        setCursor(stages.length - 1);
        setRunning(false);
        return;
      }

      setRunning(true);
      setCursor(from);
      let at = stages[from]?.ms ?? 0;
      push(from, at);
      setElapsed(at);

      const step = (i: number) => {
        const next = i + 1;
        if (next >= stages.length) {
          setRunning(false);
          return;
        }
        timer.current = setTimeout(() => {
          at += stages[next]!.ms;
          setCursor(next);
          setSelected(next);
          setElapsed(at);
          push(next, at);
          step(next);
        }, 620);
      };
      step(from);
    },
    [clear, push, stages],
  );

  const reset = useCallback(() => {
    clear();
    setRunning(false);
    setCursor(-1);
    setSeed(0);
    setSelected(0);
    setLog([]);
    setElapsed(0);
  }, [clear]);

  const done = cursor >= stages.length - 1;
  const detail = stages[selected];
  const completed = cursor < 0 ? 0 : cursor - seed + 1;
  const integrity = cursor < 0 ? 0 : Math.round((completed / (stages.length - seed)) * 100);

  return (
    <div className={`apex-plate relative overflow-hidden p-6 md:p-9 ${className}`}>
      <span aria-hidden className="apex-plate-sheen" />

      {/* Command bar */}
      <div className="relative z-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="engraved flex items-center gap-2">
            <span
              className={`inline-block h-1.5 w-1.5 rounded-full transition-colors duration-300 ${
                running ? "bg-primary" : done ? "bg-primary/70" : "bg-silver-dim/50"
              }`}
              style={running ? { boxShadow: "0 0 12px 2px oklch(0.62 0.215 252 / 0.7)" } : undefined}
            />
            {eyebrow}
          </div>
          <div className="mt-2 font-mono text-[0.6875rem] uppercase tracking-[0.18em] text-silver-dim">
            {running ? "Signal propagating" : done ? "Run complete" : "Standing by"} ·{" "}
            {String(stages.length).padStart(2, "0")} stages
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => start(seed)}
            disabled={running}
            className="apex-engine-btn"
          >
            <Play className="h-3.5 w-3.5" />
            {running ? "Running" : trigger}
          </button>
          <button
            type="button"
            onClick={reset}
            aria-label="Reset run"
            className="apex-engine-btn apex-engine-btn-quiet"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="sr-only md:not-sr-only">Reset</span>
          </button>
        </div>
      </div>

      <div className="relative z-10 mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        {/* The stack */}
        <ol className="apex-engine-stack">
          {stages.map((s, i) => {
            const passed = cursor >= i && i >= seed;
            const live = cursor === i && running;
            const skipped = i < seed;
            return (
              <li key={s.id} className="apex-engine-stage" data-live={live} data-passed={passed}>
                <span aria-hidden className="apex-engine-spine" />
                <button
                  type="button"
                  onClick={() => start(i)}
                  onFocus={() => setSelected(i)}
                  onMouseEnter={() => !running && setSelected(i)}
                  className="apex-engine-row group"
                  aria-label={`Run from ${s.label}`}
                >
                  <span className="apex-index shrink-0">{String(i + 1).padStart(2, "0")}</span>
                  <span className="apex-well apex-well-sm shrink-0">
                    <s.icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[0.9375rem] font-medium tracking-[-0.01em] text-silver group-hover:text-silver-bright">
                      {s.label}
                    </span>
                    <span className="engraved mt-1 block truncate">
                      {skipped ? "upstream — skipped" : s.action}
                    </span>
                  </span>
                  <span className="apex-engine-tick">
                    {passed ? `${s.ms} ms` : <CircleDot className="h-3.5 w-3.5" />}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>

        {/* Instrumentation */}
        <div className="flex flex-col gap-5">
          <div className="grid grid-cols-2 gap-3">
            <Readout value={`${elapsed}`} unit="ms" label="Elapsed" />
            <Readout value={`${integrity}`} unit="%" label="Path closed" />
          </div>

          <div className="apex-engine-log" role="status" aria-live="polite">
            <div className="engraved mb-3">Telemetry</div>
            {log.length === 0 ? (
              <p className="font-mono text-[0.6875rem] leading-[1.9] text-silver-dim/70">
                No events. Engage the signal, or start from any stage, to watch the
                stack resolve in real order.
              </p>
            ) : (
              <ul className="space-y-1.5">
                {log.map((r, i) => (
                  <li
                    key={`${r.label}-${i}`}
                    className="apex-engine-log-row"
                    style={{ transitionDelay: `${Math.min(i, 6) * 30}ms` }}
                  >
                    <span className="text-primary/80">
                      +{String(r.at).padStart(4, "0")}
                    </span>
                    <span className="text-silver-bright">{r.label}</span>
                    <span className="truncate text-silver-dim">{r.action}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {detail && (
            <div className="apex-engine-detail">
              <div className="engraved">Mechanism · {detail.label}</div>
              <span aria-hidden className="apex-rule mt-3 !w-full" />
              <p className="mt-3 text-[0.9375rem] leading-[1.75] text-silver-dim">
                {detail.detail}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════ Readout ══ */

/** Readout — an oversized tabular numeral over an engraved caption. */
export function Readout({
  value,
  unit,
  label,
}: {
  value: string;
  unit?: string;
  label: string;
}) {
  return (
    <div className="apex-engine-readout">
      <div className="flex items-baseline gap-1">
        <span className="apex-metric-value !text-[2rem] md:!text-[2.35rem]">{value}</span>
        {unit && (
          <span className="font-mono text-[0.6875rem] uppercase tracking-[0.18em] text-primary/80">
            {unit}
          </span>
        )}
      </div>
      <div className="engraved mt-1.5">{label}</div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════ Continuation ══ */

export type Beat = { title: string; body: string };

/**
 * Continuation — the Learn More rule, made structural.
 *
 * A story advances beat by beat under the visitor's own hand. The final beat
 * is present but sealed: it physically cannot resolve on this page. The link
 * is not an invitation to browse, it is the only way to finish what the
 * visitor already started.
 */
export function Continuation({
  label,
  beats,
  sealed,
  to,
  cta,
  className = "",
}: {
  label: string;
  beats: Beat[];
  /** The beat that cannot resolve here. */
  sealed: Beat;
  to: string;
  cta: string;
  className?: string;
}) {
  const [open, setOpen] = useState(1);
  const atEnd = open >= beats.length;

  const progress = useMemo(
    () => Math.round((Math.min(open, beats.length) / (beats.length + 1)) * 100),
    [open, beats.length],
  );

  return (
    <div className={`apex-plate relative overflow-hidden p-6 md:p-9 ${className}`}>
      <span aria-hidden className="apex-plate-sheen" />
      <div className="relative z-10">
        <div className="flex items-center gap-3">
          <span className="numeral">{label}</span>
          <span aria-hidden className="h-px flex-1 rule-ornament" />
          <span className="engraved">{progress}% resolved</span>
        </div>

        <ol className="mt-7 space-y-0">
          {beats.slice(0, open).map((b, i) => (
            <li
              key={b.title}
              className="apex-engine-beat"
              style={{ animation: `apex-beat-in 620ms ${EASE} both` }}
            >
              <span className="apex-index">{String(i + 1).padStart(2, "0")}</span>
              <div className="min-w-0">
                <h3 className="font-display text-lg font-semibold tracking-[-0.015em] text-platinum md:text-xl">
                  {b.title}
                </h3>
                <p className="mt-2 max-w-2xl text-[0.9375rem] leading-[1.75] text-silver-dim">
                  {b.body}
                </p>
              </div>
            </li>
          ))}
        </ol>

        {!atEnd ? (
          <button
            type="button"
            onClick={() => setOpen((v) => v + 1)}
            className="apex-engine-btn mt-7"
          >
            Continue the sequence
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        ) : (
          <div className="apex-engine-sealed mt-7">
            <div className="flex items-start gap-4">
              <span className="apex-well apex-well-sm shrink-0">
                <Lock className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <h3 className="font-display text-lg font-semibold tracking-[-0.015em] text-platinum">
                  {sealed.title}
                </h3>
                <p aria-hidden className="apex-engine-redacted mt-2">{sealed.body}</p>
                <p className="sr-only">{sealed.body}</p>
                <Link to={to} className="apex-action mt-4 inline-flex">
                  {cta}
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
