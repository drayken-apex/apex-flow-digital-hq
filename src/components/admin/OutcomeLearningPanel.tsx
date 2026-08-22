import { RefreshCw, TrendingUp, TrendingDown, Sparkles } from "lucide-react";
import {
  baselineRate,
  learningGuidance,
  type OutcomeLearning,
  type SegmentStat,
} from "@/lib/prospect-outcomes";
import { DEMAND_SERVICE_LABEL } from "@/lib/demand-signals";

/**
 * Shows what the labeled outcomes have taught the system: which segments answer,
 * which go quiet, and how that is already shifting who gets contacted next.
 */
export function OutcomeLearningPanel({
  learning,
  onRefresh,
  refreshing,
}: {
  learning: OutcomeLearning;
  onRefresh: () => void;
  refreshing?: boolean;
}) {
  const t = learning.totals;
  const base = baselineRate(learning);
  const guidance = learningGuidance(learning);

  const Row = ({ s, label }: { s: SegmentStat; label?: string }) => (
    <div className="flex items-center justify-between gap-3 border-b border-white/[0.04] py-1.5 last:border-0">
      <span className="truncate text-xs text-silver-bright">{label ?? s.key}</span>
      <span className="shrink-0 text-xs text-silver-dim">
        <span className="text-silver-bright">{s.rate}%</span> of {s.labeled}
      </span>
    </div>
  );

  return (
    <section className="rounded-2xl surface-card p-5" aria-label="Outreach learning">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.14em] text-silver-bright">
            <Sparkles className="h-4 w-4 text-primary" /> What your results are teaching
          </h2>
          <p className="mt-1 text-xs text-silver-dim">
            Label what happened after each send. Those labels re-rank who gets contacted next and brief the email
            writer on the wording that earns answers.
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          className="inline-flex items-center gap-2 rounded-full border border-white/10 px-3 py-1.5 text-xs text-silver-dim hover:border-primary/30 hover:text-primary"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} /> Recalculate
        </button>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-4">
        {[
          { label: "Labeled sends", value: t.labeled },
          { label: "Answered", value: t.replied },
          { label: "Ignored", value: t.ignored },
          { label: "Bounced", value: t.bounced },
        ].map((k) => (
          <div key={k.label} className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
            <div className="text-lg font-semibold text-silver-bright">{k.value}</div>
            <div className="text-[11px] uppercase tracking-[0.12em] text-silver-dim">{k.label}</div>
          </div>
        ))}
      </div>

      {base == null ? (
        <p className="mt-4 text-xs text-silver-dim">
          Label at least three sends and the response rates below start steering selection automatically.
        </p>
      ) : (
        <>
          <p className="mt-4 text-xs text-silver-dim">
            Baseline answer rate: <span className="text-silver-bright">{base}%</span>. Segments above it get a boost in
            the odds column and are contacted first by autopilot; segments below it are pushed down.
          </p>
          <div className="mt-3 grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/[0.04] p-3">
              <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-emerald-200">
                <TrendingUp className="h-3.5 w-3.5" /> Leaning into
              </div>
              {guidance && guidance.strong.length ? (
                guidance.strong.map((s) => <Row key={`s-${s.key}`} s={s} />)
              ) : (
                <p className="text-xs text-silver-dim">Nothing clearly ahead of baseline yet.</p>
              )}
            </div>
            <div className="rounded-xl border border-rose-400/20 bg-rose-400/[0.04] p-3">
              <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-rose-200">
                <TrendingDown className="h-3.5 w-3.5" /> Backing off
              </div>
              {guidance && guidance.weak.length ? (
                guidance.weak.map((s) => <Row key={`w-${s.key}`} s={s} />)
              ) : (
                <p className="text-xs text-silver-dim">Nothing clearly behind baseline yet.</p>
              )}
            </div>
          </div>
        </>
      )}

      <div className="mt-4 grid gap-4 md:grid-cols-3">
        {[
          { title: "By niche", list: learning.by_niche },
          { title: "By industry", list: learning.by_industry },
          { title: "By request type", list: learning.by_service, service: true },
        ].map((block) => (
          <div key={block.title}>
            <div className="mb-1 text-[11px] uppercase tracking-[0.14em] text-silver-dim">{block.title}</div>
            {block.list.length === 0 ? (
              <p className="text-xs text-silver-dim">No labels yet.</p>
            ) : (
              block.list
                .slice(0, 6)
                .map((s) => (
                  <Row
                    key={`${block.title}-${s.key}`}
                    s={s}
                    label={block.service ? (DEMAND_SERVICE_LABEL[s.key] ?? s.key) : s.key}
                  />
                ))
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
