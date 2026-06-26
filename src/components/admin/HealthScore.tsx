import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { HEALTH_TONE, type HealthLabel } from "@/lib/analytics-constants";

type Factor = { key: string; impact: number; note?: string };

export function HealthScore({
  kind,
  id,
}: {
  kind: "organization" | "project";
  id: string;
}) {
  const [data, setData] = useState<{ score: number; label: HealthLabel; factors: Factor[] } | null>(null);

  useEffect(() => {
    let cancel = false;
    (async () => {
      const sb = supabase as any;
      const view = kind === "organization" ? "organization_health_v" : "project_health_v";
      const col = kind === "organization" ? "organization_id" : "project_id";
      const { data: row } = await sb.from(view).select("score, label, factors").eq(col, id).maybeSingle();
      if (cancel || !row) return;
      setData({
        score: Number(row.score ?? 0),
        label: (row.label as HealthLabel) ?? "Critical",
        factors: (row.factors as Factor[]) ?? [],
      });
    })();
    return () => {
      cancel = true;
    };
  }, [kind, id]);

  if (!data) return null;
  const tone = HEALTH_TONE[data.label] ?? "bg-white/10 text-silver-dim border-white/10";

  return (
    <div className="rounded-2xl surface-card p-5">
      <div className="flex items-center justify-between">
        <div className="text-xs uppercase tracking-[0.14em] text-silver-dim">
          {kind === "organization" ? "Organization health" : "Project health"}
        </div>
        <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wider ${tone}`}>
          {data.label}
        </span>
      </div>
      <div className="mt-2 flex items-baseline gap-2">
        <div className="font-display text-4xl font-semibold tabular-nums text-silver-bright">{data.score}</div>
        <div className="text-xs text-silver-dim">/ 100</div>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
        <div
          className={`h-full rounded-full ${
            data.score >= 80 ? "bg-emerald-400" : data.score >= 60 ? "bg-amber-400" : data.score >= 40 ? "bg-orange-400" : "bg-rose-400"
          }`}
          style={{ width: `${Math.max(0, Math.min(100, data.score))}%` }}
        />
      </div>
      {data.factors.length > 0 && (
        <ul className="mt-4 space-y-1.5">
          {data.factors.map((f, i) => (
            <li key={i} className="flex items-center justify-between text-xs">
              <span className="text-silver capitalize">{f.key?.replace(/_/g, " ")}</span>
              <span className={`tabular-nums ${f.impact < 0 ? "text-rose-300" : "text-emerald-300"}`}>
                {f.impact > 0 ? "+" : ""}
                {f.impact}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
