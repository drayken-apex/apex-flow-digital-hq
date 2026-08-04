import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Minus, Plus } from "lucide-react";
import { useReveal } from "@/hooks/use-reveal";

/* ------------------------------------------------------------------ *
 * Reveal — cinematic entrance for any block. Nothing snaps into view. *
 * ------------------------------------------------------------------ */
export function Reveal({
  children,
  delay = 0,
  className = "",
  as: As = "div",
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
  as?: "div" | "li" | "section";
}) {
  const { ref, shown } = useReveal<HTMLDivElement>(0.12);
  const Tag = As as "div";
  return (
    <Tag
      ref={ref}
      className={`reveal-base ${shown ? "reveal-in" : ""} ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </Tag>
  );
}

/* ------------------------------------------------------------------ *
 * HeroField — the interactive centerpiece. A pointer-reactive lattice *
 * of nodes with signal pulses travelling the links: an organization   *
 * running on one connected layer, drawn rather than described.        *
 * ------------------------------------------------------------------ */
type Node = { x: number; y: number; vx: number; vy: number; r: number; hub: boolean };

export function HeroField({ className = "" }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0;
    let h = 0;
    let dpr = 1;
    let raf = 0;
    let t = 0;
    const pointer = { x: -9999, y: -9999, active: false };
    let nodes: Node[] = [];

    const seed = () => {
      const count = Math.min(64, Math.max(26, Math.round((w * h) / 16000)));
      nodes = Array.from({ length: count }, (_, i) => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.075,
        vy: (Math.random() - 0.5) * 0.075,
        r: i % 7 === 0 ? 2.3 : 1.25,
        hub: i % 7 === 0,
      }));
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = rect.width;
      h = rect.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
    };

    const draw = () => {
      t += 1;
      ctx.clearRect(0, 0, w, h);

      // soft volumetric core so the lattice sits in light, not on black
      const core = ctx.createRadialGradient(w * 0.5, h * 0.46, 0, w * 0.5, h * 0.46, Math.max(w, h) * 0.62);
      core.addColorStop(0, "rgba(86,132,255,0.16)");
      core.addColorStop(0.45, "rgba(74,102,220,0.05)");
      core.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = core;
      ctx.fillRect(0, 0, w, h);

      for (const n of nodes) {
        if (!reduced) {
          n.x += n.vx;
          n.y += n.vy;
        }
        if (n.x < 0 || n.x > w) n.vx *= -1;
        if (n.y < 0 || n.y > h) n.vy *= -1;
        if (pointer.active) {
          const dx = n.x - pointer.x;
          const dy = n.y - pointer.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 26000 && d2 > 1) {
            const f = (1 - d2 / 26000) * 0.55;
            n.x += (dx / Math.sqrt(d2)) * f;
            n.y += (dy / Math.sqrt(d2)) * f;
          }
        }
      }

      const LINK = 132;
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i];
          const b = nodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const d = Math.hypot(dx, dy);
          if (d > LINK) continue;
          const fade = 1 - d / LINK;
          ctx.strokeStyle = `rgba(150,180,255,${fade * 0.2})`;
          ctx.lineWidth = fade * 0.85;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();

          // travelling signal on the strongest links
          if (fade > 0.72) {
            const p = ((t * 0.006 + (i * 13 + j * 7) * 0.011) % 1);
            const sx = a.x + (b.x - a.x) * p;
            const sy = a.y + (b.y - a.y) * p;
            ctx.fillStyle = `rgba(200,222,255,${0.55 * fade})`;
            ctx.beginPath();
            ctx.arc(sx, sy, 1.35, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      for (const n of nodes) {
        const pulse = n.hub ? 0.7 + Math.sin(t * 0.02 + n.x * 0.02) * 0.3 : 0.55;
        if (n.hub) {
          const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, 16);
          g.addColorStop(0, `rgba(130,175,255,${0.34 * pulse})`);
          g.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(n.x, n.y, 16, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = n.hub
          ? `rgba(226,238,255,${0.86 * pulse})`
          : "rgba(196,214,255,0.5)";
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fill();
      }

      raf = requestAnimationFrame(draw);
    };

    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
      pointer.active = true;
    };
    const onLeave = () => {
      pointer.active = false;
      pointer.x = -9999;
      pointer.y = -9999;
    };

    resize();
    raf = requestAnimationFrame(draw);
    window.addEventListener("resize", resize);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className={`h-full w-full ${className}`}
    />
  );
}

/* ------------------------------------------------------------------ *
 * JourneyFlow — the story told visually: challenge → bottleneck →     *
 * strategy → implementation → optimization → growth. A single spine   *
 * draws itself as you scroll; each station lights in sequence.        *
 * ------------------------------------------------------------------ */
export type JourneyStop = {
  stage: string;
  title: string;
  body: string;
  glyph?: ReactNode;
};

export function JourneyFlow({ stops }: { stops: JourneyStop[] }) {
  const { ref, shown } = useReveal<HTMLDivElement>(0.06);
  return (
    <div ref={ref} className="relative">
      {/* spine */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-[1.05rem] top-2 bottom-2 w-px md:left-1/2 md:-translate-x-1/2"
        style={{
          background:
            "linear-gradient(180deg, transparent, oklch(0.62 0.215 252 / 0.55) 8%, oklch(0.96 0.004 250 / 0.28) 55%, transparent)",
          transformOrigin: "top",
          transform: shown ? "scaleY(1)" : "scaleY(0)",
          transition: "transform 1900ms cubic-bezier(0.16,0.84,0.44,1)",
        }}
      />
      <ol className="relative space-y-6 md:space-y-0">
        {stops.map((s, i) => {
          const right = i % 2 === 1;
          return (
            <li
              key={s.title}
              className={`relative pl-12 md:grid md:grid-cols-2 md:gap-14 md:pl-0 ${
                i > 0 ? "md:-mt-4" : ""
              }`}
            >
              {/* station marker */}
              <span
                aria-hidden
                className="absolute left-0 top-1.5 grid h-[2.1rem] w-[2.1rem] place-items-center rounded-full md:left-1/2 md:-translate-x-1/2"
                style={{
                  background:
                    "radial-gradient(circle at 34% 26%, oklch(0.30 0.09 254), oklch(0.11 0.03 254))",
                  border: "1px solid oklch(0.62 0.215 252 / 0.42)",
                  boxShadow: shown
                    ? "0 0 24px -4px oklch(0.62 0.215 252 / 0.7), inset 0 1px 0 0 oklch(1 0 0 / 0.24)"
                    : "none",
                  transition: `box-shadow 900ms ease ${240 + i * 180}ms, transform 900ms cubic-bezier(0.16,0.84,0.44,1) ${180 + i * 180}ms`,
                  transform: shown ? "scale(1)" : "scale(0.6)",
                }}
              >
                <span className="numeral !text-[0.55rem] !tracking-[0.18em] text-silver">
                  {String(i + 1).padStart(2, "0")}
                </span>
              </span>

              <div
                className={`${right ? "md:col-start-2 md:pl-4" : "md:col-start-1 md:pr-4 md:text-right"} py-4`}
                style={{
                  opacity: shown ? 1 : 0,
                  transform: shown ? "none" : "translateY(22px)",
                  transition: `opacity 900ms ease ${200 + i * 180}ms, transform 1000ms cubic-bezier(0.16,0.84,0.44,1) ${200 + i * 180}ms`,
                }}
              >
                <div className={`engraved ${right ? "" : "md:justify-end"}`}>{s.stage}</div>
                <h3 className="mt-3 font-display text-xl font-semibold tracking-[-0.02em] text-platinum md:text-2xl">
                  {s.title}
                </h3>
                <p className="mt-3 max-w-md text-sm leading-[1.85] text-silver-dim md:text-[0.95rem] md:inline-block">
                  {s.body}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Disclosure — premium accordion. Height animates, nothing jumps.     *
 * ------------------------------------------------------------------ */
export function Disclosure({
  q,
  a,
  defaultOpen = false,
}: {
  q: string;
  a: ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="group/dl">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-6 px-6 py-5 text-left transition-colors duration-500 hover:bg-white/[0.025]"
      >
        <span className="text-base font-semibold text-silver-bright md:text-lg">{q}</span>
        <span
          className="grid h-8 w-8 shrink-0 place-items-center rounded-full border text-silver transition-all duration-500"
          style={{
            borderColor: open
              ? "oklch(0.62 0.215 252 / 0.5)"
              : "oklch(1 0 0 / 0.1)",
            background: open
              ? "linear-gradient(180deg, oklch(0.62 0.215 252 / 0.22), oklch(0.62 0.215 252 / 0.05))"
              : "transparent",
            boxShadow: open ? "0 0 22px -8px oklch(0.62 0.215 252 / 0.9)" : "none",
            transform: open ? "rotate(180deg)" : "rotate(0deg)",
          }}
        >
          {open ? <Minus className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
        </span>
      </button>
      <div className="disclosure-shell" data-open={open ? "true" : "false"}>
        <div className="overflow-hidden">
          <div className="px-6 pb-6 -mt-1">
            <p className="text-sm leading-[1.85] text-silver-dim md:text-base">{a}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * SplitCompare — before / after, drawn as two instrument columns.     *
 * ------------------------------------------------------------------ */
export function SplitCompare({
  beforeLabel,
  afterLabel,
  before,
  after,
}: {
  beforeLabel: string;
  afterLabel: string;
  before: string[];
  after: string[];
}) {
  return (
    <div className="grid gap-5 md:grid-cols-[1fr_auto_1fr] md:items-stretch">
      <Reveal className="apex-plate p-7">
        <div className="engraved">{beforeLabel}</div>
        <ul className="mt-6 space-y-4">
          {before.map((b) => (
            <li key={b} className="flex gap-3 text-sm leading-relaxed text-silver-dim">
              <span
                aria-hidden
                className="mt-[0.45rem] h-1.5 w-1.5 shrink-0 rotate-45 bg-white/25"
              />
              <span>{b}</span>
            </li>
          ))}
        </ul>
      </Reveal>

      <div aria-hidden className="hidden items-center justify-center md:flex">
        <div className="flex h-full flex-col items-center justify-center gap-3">
          <span className="h-full w-px bg-[linear-gradient(180deg,transparent,oklch(1_0_0_/_0.12),transparent)]" />
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-primary/40 bg-[linear-gradient(180deg,oklch(0.62_0.215_252_/_0.24),oklch(0.62_0.215_252_/_0.05))] text-primary shadow-[0_0_26px_-8px_oklch(0.62_0.215_252_/_0.95)]">
            <ArrowUpRight className="h-4 w-4" />
          </span>
          <span className="h-full w-px bg-[linear-gradient(180deg,transparent,oklch(1_0_0_/_0.12),transparent)]" />
        </div>
      </div>

      <Reveal delay={140} className="apex-plate apex-plate-lit p-7">
        <div className="engraved text-primary">{afterLabel}</div>
        <ul className="mt-6 space-y-4">
          {after.map((b) => (
            <li key={b} className="flex gap-3 text-sm leading-relaxed text-silver">
              <span
                aria-hidden
                className="mt-[0.45rem] h-1.5 w-1.5 shrink-0 rotate-45 bg-primary shadow-[0_0_10px_1px_oklch(0.62_0.215_252_/_0.9)]"
              />
              <span>{b}</span>
            </li>
          ))}
        </ul>
      </Reveal>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * ClosingInvitation — the conversion moment, engineered not shouted.  *
 * ------------------------------------------------------------------ */
export function ClosingInvitation({
  eyebrow,
  title,
  body,
  primary,
  secondary,
}: {
  eyebrow: string;
  title: string;
  body: string;
  primary: { to: string; label: string };
  secondary?: { to: string; label: string };
}) {
  return (
    <Reveal className="relative overflow-hidden rounded-[1.75rem] border border-primary/20 p-10 text-center md:p-20">
      <div aria-hidden className="absolute inset-0 apex-aurora" />
      <div aria-hidden className="absolute inset-0 grid-bg opacity-40" />
      <div
        aria-hidden
        className="absolute -top-40 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-primary/25 blur-[110px]"
      />
      <div className="relative">
        <div className="chip-blue mx-auto mb-6 inline-flex">{eyebrow}</div>
        <h2 className="mx-auto max-w-3xl text-balance font-display text-3xl font-semibold tracking-[-0.025em] text-platinum md:text-5xl">
          {title}
        </h2>
        <p className="mx-auto mt-5 max-w-xl text-pretty leading-[1.85] text-silver-dim md:text-lg">
          {body}
        </p>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <Link
            to={primary.to}
            className="group relative isolate inline-flex items-center gap-2 overflow-hidden rounded-full px-6 py-3 text-sm font-semibold text-primary-foreground [background:linear-gradient(135deg,oklch(0.74_0.19_242),oklch(0.60_0.215_254)_55%,oklch(0.50_0.20_262))] shadow-[0_10px_30px_-12px_oklch(0_0_0_/_0.9),0_0_30px_-8px_oklch(0.62_0.215_252_/_0.7),inset_0_1px_0_0_oklch(1_0_0_/_0.45)] transition-all duration-500 hover:-translate-y-0.5"
          >
            {primary.label}
            <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
          {secondary && (
            <Link
              to={secondary.to}
              className="group inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-6 py-3 text-sm font-medium text-silver-bright backdrop-blur-md transition-all duration-500 hover:-translate-y-0.5 hover:border-primary/40 hover:bg-white/[0.07]"
            >
              {secondary.label}
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          )}
        </div>
      </div>
    </Reveal>
  );
}
