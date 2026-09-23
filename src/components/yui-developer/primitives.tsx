// Small shared pieces for the Yui Developer Console.
// Deliberately plain: this surface is for engineering work, not decoration.

import type { ReactNode } from "react";

export function Panel({
  title,
  subtitle,
  actions,
  children,
  className = "",
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-xl border border-white/10 bg-white/[0.02] ${className}`}>
      <header className="flex flex-wrap items-center gap-3 border-b border-white/10 px-4 py-3">
        <div className="min-w-0">
          <h3 className="font-display text-sm font-semibold uppercase tracking-[0.14em] text-silver-bright">{title}</h3>
          {subtitle ? <p className="mt-0.5 text-xs text-silver-dim">{subtitle}</p> : null}
        </div>
        {actions ? <div className="ml-auto flex flex-wrap items-center gap-2">{actions}</div> : null}
      </header>
      <div className="p-4">{children}</div>
    </section>
  );
}

const TONE: Record<string, string> = {
  good: "border-emerald-400/30 bg-emerald-400/10 text-emerald-200",
  warn: "border-amber-400/30 bg-amber-400/10 text-amber-200",
  bad: "border-rose-400/30 bg-rose-400/10 text-rose-200",
  idle: "border-white/15 bg-white/[0.04] text-silver-dim",
  info: "border-sky-400/30 bg-sky-400/10 text-sky-200",
};

/** Maps a real backend state string to a tone. Unknown states stay neutral. */
export function toneFor(state: string): keyof typeof TONE {
  const s = state.toUpperCase();
  if (["OPERATIONAL", "PASS", "PASSED", "OK", "APPROVED", "NOT REQUIRED", "VERIFIED"].includes(s)) return "good";
  if (["FAILED", "FAIL", "REJECTED", "ERROR", "BLOCKED", "TIMED_OUT", "STILL REQUIRED"].includes(s)) return "bad";
  if (["DEGRADED", "MIGRATION", "PENDING", "REQUESTED", "AWAITING APPROVAL", "TESTING", "EDITING"].includes(s))
    return "warn";
  if (["UNCONFIGURED", "NOT CONFIGURED", "NOT RUN", "NOT IMPLEMENTED", "DISCARDED", "IDLE"].includes(s)) return "idle";
  return "info";
}

export function StatusPill({ state, label }: { state: string; label?: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] ${
        TONE[toneFor(state)]
      }`}
    >
      {label ?? state}
    </span>
  );
}

export function Field({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="min-w-0">
      <div className="text-[10px] uppercase tracking-[0.16em] text-silver-dim">{label}</div>
      <div className="mt-0.5 break-words text-sm text-silver-bright">{value}</div>
    </div>
  );
}

export function Mono({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <code className={`font-mono text-xs text-silver-bright ${className}`}>{children}</code>;
}

export function Output({ text, empty = "no output" }: { text?: string | null; empty?: string }) {
  return (
    <pre className="max-h-72 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-white/10 bg-black/40 p-3 font-mono text-[11px] leading-relaxed text-silver-dim">
      {text && text.trim() ? text : empty}
    </pre>
  );
}

export function Button({
  children,
  onClick,
  disabled,
  tone = "default",
  type = "button",
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  tone?: "default" | "primary" | "danger";
  type?: "button" | "submit";
}) {
  const tones = {
    default: "border-white/15 bg-white/[0.04] text-silver-bright hover:bg-white/[0.08]",
    primary: "border-primary/40 bg-primary/20 text-primary hover:bg-primary/30",
    danger: "border-rose-400/30 bg-rose-400/10 text-rose-200 hover:bg-rose-400/20",
  } as const;
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${tones[tone]}`}
    >
      {children}
    </button>
  );
}

export function ErrorNote({ title, detail }: { title: string; detail?: string }) {
  return (
    <div className="rounded-lg border border-rose-400/30 bg-rose-400/10 p-3 text-xs text-rose-100">
      <div className="font-semibold">{title}</div>
      {detail ? <div className="mt-1 break-words text-rose-200/80">{detail}</div> : null}
    </div>
  );
}
