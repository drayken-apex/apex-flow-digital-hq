// Owner-only AI panel: summarizes each open demand request, matches it to the
// best Apex offering, and drafts the outreach message.
import { useCallback, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Brain, Copy, Check, Loader2, RefreshCw, Save, Target } from "lucide-react";
import { briefDemandSignals } from "@/lib/admin-signal-brief.functions";
import type { SignalBrief } from "@/lib/signal-brief.server";
import { likelihoodTone } from "@/lib/prospect-likelihood";

type Props = {
  /** Limit the brief to specific signals; omit to brief the newest open requests. */
  signalIds?: string[];
  /** Persist the AI summary onto the signal row. */
  onSaveSummary?: (signalId: string, summary: string) => Promise<void> | void;
  onError?: (message: string) => void;
};

const fieldClass =
  "w-full rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm leading-relaxed text-silver-bright placeholder:text-silver-dim focus:border-primary/40 focus:outline-none";

export function SignalBriefPanel({ signalIds, onSaveSummary, onError }: Props) {
  const run = useServerFn(briefDemandSignals);
  const [loading, setLoading] = useState(false);
  const [briefs, setBriefs] = useState<SignalBrief[] | null>(null);
  const [skipped, setSkipped] = useState(0);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [copied, setCopied] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await run({ data: { signalIds: signalIds ?? [], limit: signalIds?.length || 6 } });
      setBriefs(result.briefs);
      setSkipped(result.skipped);
      setDrafts(Object.fromEntries(result.briefs.map((b) => [b.signal_id, b.message])));
    } catch (e) {
      onError?.(e instanceof Error ? e.message : "Could not build the brief");
    } finally {
      setLoading(false);
    }
  }, [run, signalIds, onError]);

  const copy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
      window.setTimeout(() => setCopied((c) => (c === key ? null : c)), 1600);
    } catch {
      onError?.("Your browser blocked the copy — select the text manually.");
    }
  };

  return (
    <section className="lux-panel rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-silver-dim">
            <Brain className="h-3.5 w-3.5 text-primary" /> Request brief
          </div>
          <h2 className="mt-1 font-display text-lg font-semibold text-silver-bright">
            What each open request is really asking for
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-silver-dim">
            Apex reads every open request, matches it to the offering that fits best, and drafts the message you
            can send — edit it, copy it, or save the summary back onto the request.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="lux-control inline-flex items-center gap-2 rounded-full border border-primary/40 bg-primary/10 px-4 py-2 text-sm font-medium text-primary transition hover:bg-primary/15 disabled:opacity-60"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : briefs ? <RefreshCw className="h-4 w-4" /> : <Brain className="h-4 w-4" />}
          {loading ? "Reading requests…" : briefs ? "Re-brief" : "Brief open requests"}
        </button>
      </div>

      {briefs && briefs.length === 0 && (
        <p className="mt-4 rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-3 text-sm text-silver-dim">
          No open requests to brief yet. Log what a company is asking for, or run “Scan for open requests”.
        </p>
      )}

      {briefs && briefs.length > 0 && (
        <div className="mt-5 space-y-4">
          {skipped > 0 && (
            <p className="text-xs text-silver-dim">{skipped} request(s) came back without a usable brief.</p>
          )}
          {briefs.map((b) => (
            <article key={b.signal_id} className="rounded-xl border border-white/[0.07] bg-white/[0.015] p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-base font-semibold text-silver-bright">{b.company}</h3>
                  <p className="text-xs text-silver-dim">
                    {b.service_label} · {b.headline}
                  </p>
                </div>
                {b.likelihood != null && (
                  <span className={`rounded-full border px-2.5 py-1 text-[11px] ${likelihoodTone(b.likelihood)}`}>
                    {b.likelihood}% likely to say yes
                  </span>
                )}
              </div>

              {b.summary && <p className="mt-3 text-sm leading-relaxed text-silver">{b.summary}</p>}

              {b.match_capability && (
                <div className="mt-3 rounded-lg border border-primary/25 bg-primary/[0.06] px-3 py-2">
                  <div className="flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-primary">
                    <Target className="h-3.5 w-3.5" /> Best match — {b.match_capability}
                  </div>
                  {b.match_reason && <p className="mt-1 text-sm text-silver">{b.match_reason}</p>}
                </div>
              )}

              {b.talking_points.length > 0 && (
                <ul className="mt-3 space-y-1 text-sm text-silver-dim">
                  {b.talking_points.map((t, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-primary" />
                      <span>{t}</span>
                    </li>
                  ))}
                </ul>
              )}

              <div className="mt-4 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs uppercase tracking-[0.14em] text-silver-dim">Subject</span>
                  <button
                    type="button"
                    onClick={() => void copy(`${b.signal_id}-subject`, b.subject)}
                    className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-white/10 px-2.5 py-1 text-[11px] text-silver-dim hover:text-silver-bright"
                  >
                    {copied === `${b.signal_id}-subject` ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    Copy subject
                  </button>
                </div>
                <p className="rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2 text-sm text-silver-bright">
                  {b.subject || "—"}
                </p>

                <label className="block text-xs uppercase tracking-[0.14em] text-silver-dim" htmlFor={`msg-${b.signal_id}`}>
                  Recommended outreach
                </label>
                <textarea
                  id={`msg-${b.signal_id}`}
                  value={drafts[b.signal_id] ?? b.message}
                  onChange={(e) => setDrafts((prev) => ({ ...prev, [b.signal_id]: e.target.value }))}
                  rows={8}
                  className={fieldClass}
                />
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      void copy(
                        `${b.signal_id}-msg`,
                        `${b.subject ? `${b.subject}\n\n` : ""}${drafts[b.signal_id] ?? b.message}`,
                      )
                    }
                    className="lux-control inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-silver-bright hover:border-primary/40"
                  >
                    {copied === `${b.signal_id}-msg` ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    Copy message
                  </button>
                  {onSaveSummary && (
                    <button
                      type="button"
                      onClick={async () => {
                        await onSaveSummary(b.signal_id, b.summary || b.headline);
                        setSaved(b.signal_id);
                        window.setTimeout(() => setSaved((s) => (s === b.signal_id ? null : s)), 1600);
                      }}
                      className="lux-control inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-silver-bright hover:border-primary/40"
                    >
                      {saved === b.signal_id ? <Check className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}
                      Save summary to request
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
