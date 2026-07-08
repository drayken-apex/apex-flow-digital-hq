import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Compass, Map, Lightbulb } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import {
  DISCOVERY_STATUS_LABEL, DISCOVERY_STATUS_TONE,
  ROADMAP_STATUS_LABEL, ROADMAP_STATUS_TONE,
  ROADMAP_ITEM_STATUS_LABEL, ROADMAP_ITEM_STATUS_TONE,
  RECOMMENDATION_STATUS_LABEL, RECOMMENDATION_STATUS_TONE,
} from "@/lib/discovery-constants";
import { PROJECT_PRIORITY_LABEL, PROJECT_TYPE_LABEL, formatDateTime } from "@/lib/project-constants";

export const Route = createFileRoute("/_authenticated/portal/discovery")({
  component: PortalDiscovery,
});

type Discovery = Database["public"]["Tables"]["discoveries"]["Row"];
type Roadmap = Database["public"]["Tables"]["roadmaps"]["Row"] & {
  roadmap_items: Database["public"]["Tables"]["roadmap_items"]["Row"][];
};
type Rec = Database["public"]["Tables"]["recommendations"]["Row"];

function PortalDiscovery() {
  const [discoveries, setDiscoveries] = useState<Discovery[]>([]);
  const [roadmaps, setRoadmaps] = useState<Roadmap[]>([]);
  const [recs, setRecs] = useState<Rec[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      // Portal-safe queries — RLS filters out admin-only fields by row,
      // but we exclude internal_notes from selects too for clarity.
      const [{ data: d }, { data: r }, { data: rc }] = await Promise.all([
        supabase.from("discoveries").select("id, organization_id, status, scheduled_at, completed_at, flow_pillar, summary, created_at, updated_at, goals, challenges, current_technology, areas_of_improvement, budget_range, timeline_preference, relationship_preference, assigned_employee_id, created_by") .order("created_at", { ascending: false }),
        supabase.from("roadmaps").select("*, roadmap_items(*)").order("created_at", { ascending: false }),
        supabase.from("recommendations").select("id, organization_id, discovery_id, roadmap_id, area_of_improvement, title, summary, reason, priority, status, converted_project_id, created_at, updated_at, created_by").order("created_at", { ascending: false }),
      ]);
      setDiscoveries((d ?? []) as Discovery[]);
      setRoadmaps((r ?? []) as Roadmap[]);
      setRecs((rc ?? []) as Rec[]);
      setLoading(false);
    })();
  }, []);

  if (loading) return <div className="container-page py-10 text-silver-dim">Loading…</div>;

  return (
    <div className="container-page py-10 space-y-10">
      <header>
        <div className="text-xs uppercase tracking-[0.18em] text-silver-dim">Your Apex Journey</div>
        <h1 className="font-display text-3xl font-semibold text-silver-bright">Discovery, roadmap & recommendations</h1>
        <p className="mt-2 max-w-2xl text-sm text-silver-dim">A transparent view of where we are in your discovery, the roadmap we've shaped together, and our recommended next steps.</p>
      </header>

      <Section icon={<Compass className="h-5 w-5" />} title="Discovery">
        {discoveries.length === 0 ? (
          <Empty text="No Discovery session on file yet. Your Apex strategist will reach out shortly to schedule one." />
        ) : (
          <ul className="space-y-3">
            {discoveries.map((d) => (
              <li key={d.id} className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-silver-bright">Discovery session</div>
                    <div className="mt-1 flex flex-wrap gap-3 text-xs text-silver-dim">
                      {d.scheduled_at && <span>Scheduled {formatDateTime(d.scheduled_at)}</span>}
                      {d.completed_at && <span>Completed {formatDateTime(d.completed_at)}</span>}
                    </div>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs ${DISCOVERY_STATUS_TONE[d.status]}`}>{DISCOVERY_STATUS_LABEL[d.status]}</span>
                </div>
                {d.summary && (
                  <div className="mt-4 rounded-xl border border-white/[0.06] bg-black/20 p-4 text-sm text-silver-bright/90 whitespace-pre-wrap">
                    {d.summary}
                  </div>
                )}
                <div className="mt-3 grid gap-3 text-xs text-silver-dim md:grid-cols-2">
                  {d.goals && <Field label="Goals" value={d.goals} />}
                  {d.challenges && <Field label="Challenges" value={d.challenges} />}
                  {d.current_technology && <Field label="Current technology" value={d.current_technology} />}
                  {d.areas_of_improvement && <Field label="Areas of improvement" value={d.areas_of_improvement} />}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section icon={<Map className="h-5 w-5" />} title="Your roadmap">
        {roadmaps.length === 0 ? (
          <Empty text="Your roadmap will appear here once Discovery is complete and your Apex team has published it." />
        ) : (
          <ul className="space-y-4">
            {roadmaps.map((r) => (
              <li key={r.id} className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="font-display text-lg text-silver-bright">{r.title}</div>
                    <div className="text-xs text-silver-dim">Created {formatDateTime(r.created_at)}</div>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs ${ROADMAP_STATUS_TONE[r.status]}`}>{ROADMAP_STATUS_LABEL[r.status]}</span>
                </div>
                {r.summary && <p className="mt-3 text-sm text-silver-bright/85 whitespace-pre-wrap">{r.summary}</p>}
                {r.roadmap_items && r.roadmap_items.length > 0 && (
                  <ol className="mt-4 space-y-2">
                    {r.roadmap_items
                      .sort((a, b) => a.position - b.position)
                      .map((it) => (
                        <li key={it.id} className="rounded-xl border border-white/[0.06] bg-black/20 p-4">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-silver-bright">{it.title}</div>
                              {it.description && <div className="mt-1 text-xs text-silver-dim">{it.description}</div>}
                              <div className="mt-2 flex flex-wrap gap-3 text-xs text-silver-dim">
                                {it.recommended_project_type && <span>Type: {PROJECT_TYPE_LABEL[it.recommended_project_type]}</span>}
                                {it.estimated_timeline && <span>Timeline: {it.estimated_timeline}</span>}
                                {it.estimated_investment && <span>Investment: {it.estimated_investment}</span>}
                                <span>Priority: {PROJECT_PRIORITY_LABEL[it.priority]}</span>
                              </div>
                            </div>
                            <span className={`rounded-full px-2.5 py-1 text-xs ${ROADMAP_ITEM_STATUS_TONE[it.status]}`}>{ROADMAP_ITEM_STATUS_LABEL[it.status]}</span>
                          </div>
                        </li>
                      ))}
                  </ol>
                )}
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section icon={<Lightbulb className="h-5 w-5" />} title="Recommendations">
        {recs.length === 0 ? (
          <Empty text="Strategic recommendations from your Apex team will surface here as they're published." />
        ) : (
          <ul className="space-y-2">
            {recs.map((r) => (
              <li key={r.id} className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-silver-bright">{r.title}</div>
                    {r.summary && <div className="mt-1 text-xs text-silver-dim">{r.summary}</div>}
                    {r.reason && <div className="mt-1 text-xs text-silver-dim italic">Why: {r.reason}</div>}
                  </div>
                  <span className={`rounded-full px-2.5 py-1 text-xs ${RECOMMENDATION_STATUS_TONE[r.status]}`}>{RECOMMENDATION_STATUS_LABEL[r.status]}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}

function Section({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <section>
      <div className="mb-3 flex items-center gap-2 text-silver-bright">
        {icon}
        <h2 className="font-display text-xl">{title}</h2>
      </div>
      {children}
    </section>
  );
}
function Empty({ text }: { text: string }) {
  return <div className="rounded-2xl border border-dashed border-white/10 p-6 text-center text-sm text-silver-dim">{text}</div>;
}
function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wider text-silver-dim">{label}</div>
      <div className="mt-1 whitespace-pre-wrap text-silver-bright/80">{value}</div>
    </div>
  );
}
