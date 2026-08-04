import { Link } from "@tanstack/react-router";
import { useCallback, useRef, type ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";

/**
 * ApexSystem — the signature component set for Apex Flow Solutions.
 *
 * These are deliberately NOT generic cards, stat blocks, feature grids or
 * timelines. Every primitive here reads like instrumentation from a control
 * system: engraved indices, machined plates, hairline rails, and physics-based
 * hover response. One radius language (14/18/24px), one shadow system, one
 * motion curve — all sourced from the Atelier layer in src/styles.css.
 */

const EASE = "cubic-bezier(0.16, 0.84, 0.44, 1)";

/* ------------------------------------------------------------------ magnet */

/**
 * useMagnet — pointer-attracted translation with spring-like decay.
 * Applied to the whole surface, so the plate leans toward the cursor rather
 * than snapping. Respects reduced-motion by simply never binding.
 */
export function useMagnet<T extends HTMLElement>(strength = 8) {
  const ref = useRef<T | null>(null);

  const onMove = useCallback(
    (e: React.PointerEvent) => {
      const el = ref.current;
      if (!el) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const r = el.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
      const dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
      el.style.transition = `transform 220ms ${EASE}`;
      el.style.transform = `translate3d(${dx * strength}px, ${dy * strength - 2}px, 0)`;
      el.style.setProperty("--mx", `${((e.clientX - r.left) / r.width) * 100}%`);
      el.style.setProperty("--my", `${((e.clientY - r.top) / r.height) * 100}%`);
    },
    [strength],
  );

  const onLeave = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    el.style.transition = `transform 620ms ${EASE}`;
    el.style.transform = "translate3d(0,0,0)";
  }, []);

  return { ref, onPointerMove: onMove, onPointerLeave: onLeave };
}

/* --------------------------------------------------------------- SpecPlate */

/**
 * SpecPlate — the house card. A machined plate with an engraved index, a
 * lit instrument well for the glyph, a rule that extends on approach, and a
 * cursor-tracked specular sheen. Optionally a link.
 */
export function SpecPlate({
  index,
  icon: Icon,
  title,
  body,
  to,
  action = "Explore",
  meta,
}: {
  index: number;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  body: string;
  to?: string;
  action?: string;
  meta?: string;
}) {
  const magnet = useMagnet<HTMLDivElement>(6);

  const inner = (
    <>
      <span aria-hidden className="apex-plate-sheen" />
      <div className="relative z-10 flex h-full flex-col">
        <div className="flex items-start justify-between gap-6">
          <span className="apex-well">
            <Icon className="h-[1.15rem] w-[1.15rem]" />
          </span>
          <span className="apex-index">{String(index).padStart(2, "0")}</span>
        </div>

        <h3 className="mt-7 font-display text-[1.3rem] font-semibold leading-[1.2] tracking-[-0.015em] text-platinum">
          {title}
        </h3>
        <span aria-hidden className="apex-rule mt-4" />
        <p className="mt-4 text-[0.9375rem] leading-[1.75] text-silver-dim">{body}</p>

        <div className="mt-auto flex items-end justify-between gap-4 pt-7">
          {meta ? <span className="engraved">{meta}</span> : <span />}
          {to && (
            <span className="apex-action">
              {action}
              <ArrowUpRight className="h-3.5 w-3.5" />
            </span>
          )}
        </div>
      </div>
    </>
  );

  const cls = "apex-plate group relative flex h-full flex-col p-8 md:p-9";

  return (
    <div
      ref={magnet.ref}
      onPointerMove={magnet.onPointerMove}
      onPointerLeave={magnet.onPointerLeave}
      className="h-full [transform-style:preserve-3d]"
    >
      {to ? (
        <Link to={to} className={cls}>
          {inner}
        </Link>
      ) : (
        <div className={cls}>{inner}</div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------- SectorIndex */

/**
 * SectorIndex — replaces the generic industry icon grid with a typeset index:
 * numbered rows, hairline dividers, a glyph that lights on approach. Reads like
 * the contents page of a specification document, not a chip cloud.
 */
export function SectorIndex({
  items,
  to,
}: {
  items: { name: string; icon: React.ComponentType<{ className?: string }>; note?: string }[];
  to?: string;
}) {
  return (
    <ul className="apex-index-grid">
      {items.map((it, i) => {
        const row = (
          <>
            <span className="apex-index shrink-0">{String(i + 1).padStart(2, "0")}</span>
            <span className="apex-well apex-well-sm shrink-0">
              <it.icon className="h-4 w-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[0.9375rem] font-medium tracking-[-0.01em] text-silver group-hover:text-silver-bright">
                {it.name}
              </span>
              {it.note && <span className="engraved mt-1 block truncate">{it.note}</span>}
            </span>
            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-primary opacity-0 transition-all duration-500 group-hover:translate-x-0.5 group-hover:opacity-100" />
          </>
        );
        return (
          <li key={it.name} className="apex-index-row group">
            {to ? (
              <Link to={to} className="flex w-full items-center gap-4">
                {row}
              </Link>
            ) : (
              <span className="flex w-full items-center gap-4">{row}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/* ------------------------------------------------------------------ Ledger */

/**
 * Ledger — the delivery cadence as a spec ledger instead of a zig-zag
 * timeline: a single lit spine, monospaced phase columns, and rows that
 * brighten as they enter the viewport. Legible at every breakpoint.
 */
export function Ledger({
  rows,
}: {
  rows: { week: string; title: string; body: string }[];
}) {
  return (
    <ol className="apex-ledger">
      {rows.map((r, i) => (
        <li key={r.title} className="apex-ledger-row group">
          <span aria-hidden className="apex-ledger-node" />
          <div className="apex-ledger-phase">
            <span className="numeral">{String(i + 1).padStart(2, "0")}</span>
            <span className="mt-2 block font-mono text-[0.6875rem] uppercase tracking-[0.18em] text-primary/85">
              {r.week}
            </span>
          </div>
          <div className="min-w-0">
            <h3 className="font-display text-lg font-semibold tracking-[-0.015em] text-platinum md:text-xl">
              {r.title}
            </h3>
            <p className="mt-2 max-w-2xl text-[0.9375rem] leading-[1.75] text-silver-dim">
              {r.body}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}

/* --------------------------------------------------------------- MetricRow */

/**
 * MetricRow — statistics as instrument readouts: oversized optically-tuned
 * numerals over an engraved caption, separated by faded hairlines instead of
 * boxes.
 */
export function MetricRow({
  items,
  className = "",
}: {
  items: { value: string; label: string; note?: string }[];
  className?: string;
}) {
  return (
    <div className={`apex-metrics ${className}`}>
      {items.map((m, i) => (
        <div key={`${m.label}-${i}`} className="apex-metric group">
          <div className="apex-metric-value">{m.value}</div>
          <div className="mt-3 text-[0.9375rem] font-medium tracking-[-0.01em] text-silver-bright">
            {m.label}
          </div>
          {m.note && <div className="engraved mt-1.5">{m.note}</div>}
        </div>
      ))}
    </div>
  );
}

/* ----------------------------------------------------------------- Dossier */

/** Dossier — a framed editorial block for quotes, statements, and closers. */
export function Dossier({
  label,
  children,
  className = "",
}: {
  label?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`apex-dossier ${className}`}>
      {label && (
        <div className="mb-8 flex items-center gap-3">
          <span className="numeral">{label}</span>
          <span aria-hidden className="h-px flex-1 rule-ornament" />
        </div>
      )}
      {children}
    </div>
  );
}
