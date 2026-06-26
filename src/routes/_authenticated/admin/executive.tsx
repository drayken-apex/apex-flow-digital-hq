import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Building2,
  Compass,
  DollarSign,
  FileSignature,
  FolderKanban,
  Inbox,
  MessageSquare,
  Plug,
  Receipt,
  Zap,
} from "lucide-react";
import { HEALTH_TONE, formatMoney, formatNum, type HealthLabel } from "@/lib/analytics-constants";

export const Route = createFileRoute("/_authenticated/admin/executive")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Executive Dashboard — Apex Flow Solutions" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: ExecutiveDashboard,
});

type Bucket = { label: string; count: number };
type OrgHealth = { organization_id: string; name: string; score: number; label: HealthLabel };
type ProjHealth = { project_id: string; name: string; organization_id: string; score: number; label: HealthLabel };

function ExecutiveDashboard() {
  const [loading, setLoading] = useState(true);
  const [leads, setLeads] = useState<any>(null);
  const [leadStatus, setLeadStatus] = useState<Bucket[]>([]);
  const [leadSource, setLeadSource] = useState<Bucket[]>([]);
  const [orgs, setOrgs] = useState<any>(null);
  const [orgPillar, setOrgPillar] = useState<Bucket[]>([]);
  const [orgRel, setOrgRel] = useState<Bucket[]>([]);
  const [discovery, setDiscovery] = useState<any>(null);
  const [projects, setProjects] = useState<any>(null);
  const [projStatus, setProjStatus] = useState<Bucket[]>([]);
  const [pricing, setPricing] = useState<any>(null);
  const [agreements, setAgreements] = useState<any>(null);
  const [revenue, setRevenue] = useState<any>(null);
  const [revByOrg, setRevByOrg] = useState<any[]>([]);
  const [revByMonth, setRevByMonth] = useState<any[]>([]);
  const [messages, setMessages] = useState<any>(null);
  const [automation, setAutomation] = useState<any>(null);
  const [integration, setIntegration] = useState<any>(null);
  const [orgHealth, setOrgHealth] = useState<OrgHealth[]>([]);
  const [projHealth, setProjHealth] = useState<ProjHealth[]>([]);

  useEffect(() => {
    (async () => {
      const sb = supabase as any;
      const [
        lm, ls, lsrc, om, op, orel, dm, pm, ps, prm, am, rm, rbo, rbm, mm, autm, im, oh, ph,
      ] = await Promise.all([
        sb.from("lead_metrics_v").select("*").maybeSingle(),
        sb.from("lead_by_status_v").select("*"),
        sb.from("lead_by_source_v").select("*"),
        sb.from("organization_metrics_v").select("*").maybeSingle(),
        sb.from("org_by_pillar_v").select("*"),
        sb.from("org_by_relationship_v").select("*"),
        sb.from("discovery_metrics_v").select("*").maybeSingle(),
        sb.from("project_metrics_v").select("*").maybeSingle(),
        sb.from("project_by_status_v").select("*"),
        sb.from("pricing_request_metrics_v").select("*").maybeSingle(),
        sb.from("agreement_metrics_v").select("*").maybeSingle(),
        sb.from("revenue_metrics_v").select("*").maybeSingle(),
        sb.from("revenue_by_org_v").select("*").order("invoiced", { ascending: false }).limit(8),
        sb.from("revenue_by_month_v").select("*").limit(6),
        sb.from("message_metrics_v").select("*").maybeSingle(),
        sb.from("automation_metrics_v").select("*").maybeSingle(),
        sb.from("integration_metrics_v").select("*").maybeSingle(),
        sb.from("organization_health_v").select("*").order("score", { ascending: true }).limit(8),
        sb.from("project_health_v").select("*").order("score", { ascending: true }).limit(8),
      ]);

      setLeads(lm.data);
      setLeadStatus(((ls.data ?? []) as any[]).map((r) => ({ label: r.status, count: r.count })));
      setLeadSource(((lsrc.data ?? []) as any[]).map((r) => ({ label: r.source, count: r.count })));
      setOrgs(om.data);
      setOrgPillar(((op.data ?? []) as any[]).map((r) => ({ label: r.pillar, count: r.count })));
      setOrgRel(((orel.data ?? []) as any[]).map((r) => ({ label: r.status, count: r.count })));
      setDiscovery(dm.data);
      setProjects(pm.data);
      setProjStatus(((ps.data ?? []) as any[]).map((r) => ({ label: r.status, count: r.count })));
      setPricing(prm.data);
      setAgreements(am.data);
      setRevenue(rm.data);
      setRevByOrg((rbo.data ?? []) as any[]);
      setRevByMonth((rbm.data ?? []) as any[]);
      setMessages(mm.data);
      setAutomation(autm.data);
      setIntegration(im.data);
      setOrgHealth((oh.data ?? []) as OrgHealth[]);
      setProjHealth((ph.data ?? []) as ProjHealth[]);
      setLoading(false);
    })();
  }, []);

  return (
    <div className="space-y-10">
      <header className="flex flex-col gap-2">
        <div className="text-xs uppercase tracking-[0.18em] text-silver-dim">Executive Dashboard</div>
        <h1 className="font-display text-3xl font-semibold text-silver-bright">Operations at a glance</h1>
        <p className="text-sm text-silver">
          Daily snapshot across leads, organizations, delivery, billing, and platform health.
        </p>
      </header>

      {loading && (
        <div className="rounded-2xl surface-card p-6 text-sm text-silver-dim">Loading metrics…</div>
      )}

      {/* Top KPI strip */}
      <Section title="Pipeline & revenue" icon={DollarSign}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Kpi label="Total leads" value={formatNum(leads?.total_leads)} sub={`${formatNum(leads?.new_leads_week)} this week`} to="/admin/leads" />
          <Kpi label="Conversion" value={leads ? `${leads.conversion_rate_pct ?? 0}%` : "—"} sub={`${formatNum(leads?.converted_leads)} converted`} />
          <Kpi label="Active orgs" value={formatNum(orgs?.active_organizations)} sub={`${formatNum(orgs?.total_organizations)} total`} to="/admin/organizations" tone="primary" />
          <Kpi label="Revenue recorded" value={formatMoney(revenue?.total_paid)} sub={`${formatMoney(revenue?.total_invoiced)} invoiced`} to="/admin/billing" tone="primary" />
        </div>
      </Section>

      {/* Leads */}
      <Section title="Leads" icon={Inbox} to="/admin/leads">
        <div className="grid gap-4 lg:grid-cols-[1fr_1fr_1fr]">
          <Card title="Throughput">
            <Stat label="New this week" value={formatNum(leads?.new_leads_week)} />
            <Stat label="New this month" value={formatNum(leads?.new_leads_month)} />
            <Stat label="Avg days to convert" value={leads?.avg_days_to_convert ? `${leads.avg_days_to_convert}d` : "—"} />
          </Card>
          <Card title="By status">
            <Bars rows={leadStatus} />
          </Card>
          <Card title="By source">
            <Bars rows={leadSource} />
          </Card>
        </div>
      </Section>

      {/* Organizations */}
      <Section title="Organizations" icon={Building2} to="/admin/organizations">
        <div className="grid gap-4 lg:grid-cols-[1fr_1fr_1fr]">
          <Card title="Totals">
            <Stat label="Total" value={formatNum(orgs?.total_organizations)} />
            <Stat label="Active" value={formatNum(orgs?.active_organizations)} />
            <Stat label="New (30d)" value={formatNum(orgs?.new_orgs_month)} />
          </Card>
          <Card title="By Flow Pillar"><Bars rows={orgPillar} /></Card>
          <Card title="By relationship"><Bars rows={orgRel} /></Card>
        </div>
      </Section>

      {/* Discovery / Roadmaps */}
      <Section title="Discovery & roadmaps" icon={Compass} to="/admin/discovery">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Kpi label="Discoveries scheduled" value={formatNum(discovery?.scheduled)} />
          <Kpi label="Discoveries completed" value={formatNum(discovery?.completed)} />
          <Kpi label="Roadmaps (30d)" value={formatNum(discovery?.roadmaps_month)} sub={`${formatNum(discovery?.roadmaps_total)} total`} />
          <Kpi label="Recommendations approved" value={formatNum(discovery?.recommendations_approved)} />
        </div>
      </Section>

      {/* Projects */}
      <Section title="Projects" icon={FolderKanban} to="/admin/projects">
        <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
          <Card title="Delivery">
            <div className="grid grid-cols-2 gap-3">
              <Stat label="Active" value={formatNum(projects?.active_projects)} />
              <Stat label="Completed" value={formatNum(projects?.completed_projects)} />
              <Stat label="On hold" value={formatNum(projects?.stalled_projects)} />
              <Stat label="Overdue milestones" value={formatNum(projects?.overdue_milestones)} tone={projects?.overdue_milestones > 0 ? "warn" : undefined} />
            </div>
          </Card>
          <Card title="By status"><Bars rows={projStatus} /></Card>
        </div>
      </Section>

      {/* Pricing & agreements */}
      <Section title="Pricing & agreements" icon={FileSignature}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Kpi label="Open pricing requests" value={formatNum(pricing?.open_requests)} sub={`${formatNum(pricing?.total_requests)} total`} to="/admin/pricing-requests" />
          <Kpi label="Agreements sent" value={formatNum(agreements?.sent)} to="/admin/agreements" />
          <Kpi label="Agreements accepted" value={formatNum(agreements?.accepted)} tone="primary" />
          <Kpi label="Agreements declined" value={formatNum(agreements?.declined)} />
        </div>
      </Section>

      {/* Revenue */}
      <Section title="Revenue" icon={Receipt} to="/admin/billing">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Kpi label="Invoiced" value={formatMoney(revenue?.total_invoiced)} />
          <Kpi label="Paid" value={formatMoney(revenue?.total_paid)} tone="primary" />
          <Kpi label="Unpaid balance" value={formatMoney(revenue?.unpaid_balance)} />
          <Kpi label="Overdue" value={formatMoney(revenue?.overdue_balance)} sub={`${formatNum(revenue?.invoices_overdue)} invoices`} tone={Number(revenue?.overdue_balance) > 0 ? "warn" : undefined} />
        </div>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <Card title="Top organizations by invoiced">
            {revByOrg.length === 0 ? (
              <Empty msg="No invoices yet." />
            ) : (
              <ul className="divide-y divide-white/[0.06]">
                {revByOrg.map((r) => (
                  <li key={r.organization_id} className="flex items-center justify-between py-2 text-sm">
                    <span className="text-silver-bright truncate pr-3">{r.organization_name}</span>
                    <span className="text-silver-dim tabular-nums">
                      {formatMoney(r.paid)} / {formatMoney(r.invoiced)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card title="Revenue by month">
            {revByMonth.length === 0 ? (
              <Empty msg="No monthly data yet." />
            ) : (
              <ul className="divide-y divide-white/[0.06]">
                {revByMonth.map((m) => (
                  <li key={m.month} className="flex items-center justify-between py-2 text-sm">
                    <span className="text-silver-bright">
                      {new Date(m.month).toLocaleDateString(undefined, { month: "short", year: "numeric" })}
                    </span>
                    <span className="text-silver-dim tabular-nums">
                      {formatMoney(m.paid)} / {formatMoney(m.invoiced)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </Section>

      {/* Platform health */}
      <Section title="Platform health" icon={Activity}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Kpi label="Recent messages (14d)" value={formatNum(messages?.recent_external_messages)} to="/admin/messages" icon={MessageSquare} />
          <Kpi label="Failed automations" value={formatNum(automation?.failed_runs)} sub={`${formatNum(automation?.partial_runs)} partial`} to="/admin/automation-runs" icon={Zap} tone={Number(automation?.failed_runs) > 0 ? "warn" : undefined} />
          <Kpi label="Integration errors" value={formatNum(integration?.connections_error)} sub={`${formatNum(integration?.recent_errors)} in 7d`} to="/admin/integrations" icon={Plug} tone={Number(integration?.connections_error) > 0 ? "warn" : undefined} />
          <Kpi label="Webhook / sync failures" value={`${formatNum(integration?.webhook_failures)} / ${formatNum(integration?.sync_failures)}`} to="/admin/integration-logs" icon={AlertTriangle} />
        </div>
      </Section>

      {/* Health watch lists */}
      <Section title="Health watchlist" icon={AlertTriangle}>
        <div className="grid gap-4 lg:grid-cols-2">
          <Card title="Organizations needing attention">
            {orgHealth.length === 0 ? (
              <Empty msg="No organizations yet." />
            ) : (
              <ul className="divide-y divide-white/[0.06]">
                {orgHealth.map((o) => (
                  <li key={o.organization_id}>
                    <Link
                      to="/admin/organizations/$id"
                      params={{ id: o.organization_id }}
                      className="flex items-center justify-between py-2.5 transition-colors hover:bg-white/[0.02]"
                    >
                      <span className="text-sm text-silver-bright truncate pr-3">{o.name}</span>
                      <HealthChip label={o.label} score={o.score} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card title="Projects needing attention">
            {projHealth.length === 0 ? (
              <Empty msg="No projects yet." />
            ) : (
              <ul className="divide-y divide-white/[0.06]">
                {projHealth.map((p) => (
                  <li key={p.project_id}>
                    <Link
                      to="/admin/projects/$id"
                      params={{ id: p.project_id }}
                      className="flex items-center justify-between py-2.5 transition-colors hover:bg-white/[0.02]"
                    >
                      <span className="text-sm text-silver-bright truncate pr-3">{p.name}</span>
                      <HealthChip label={p.label} score={p.score} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </Section>
    </div>
  );
}

function Section({
  title,
  icon: Icon,
  to,
  children,
}: {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  to?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Icon className="h-4 w-4 text-primary" />
          <h2 className="font-display text-lg font-semibold text-silver-bright">{title}</h2>
        </div>
        {to && (
          <Link to={to} className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:text-primary/80">
            Open <ArrowUpRight className="h-3 w-3" />
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

function Kpi({
  label,
  value,
  sub,
  to,
  tone,
  icon: Icon,
}: {
  label: string;
  value: React.ReactNode;
  sub?: string;
  to?: string;
  tone?: "primary" | "warn";
  icon?: React.ComponentType<{ className?: string }>;
}) {
  const body = (
    <div className="rounded-2xl surface-card p-5 h-full">
      <div className="flex items-center justify-between">
        <div className="text-xs uppercase tracking-[0.14em] text-silver-dim">{label}</div>
        {Icon && <Icon className="h-4 w-4 text-silver-dim" />}
      </div>
      <div
        className={`mt-2 font-display text-3xl font-semibold tabular-nums ${
          tone === "primary" ? "text-primary" : tone === "warn" ? "text-amber-300" : "text-silver-bright"
        }`}
      >
        {value}
      </div>
      {sub && <div className="mt-1 text-xs text-silver-dim">{sub}</div>}
    </div>
  );
  return to ? (
    <Link to={to} className="block transition-transform hover:-translate-y-0.5">
      {body}
    </Link>
  ) : (
    body
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl surface-card p-5">
      <div className="mb-3 text-xs uppercase tracking-[0.14em] text-silver-dim">{title}</div>
      {children}
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: React.ReactNode; tone?: "warn" }) {
  return (
    <div className="flex items-center justify-between py-1.5 text-sm">
      <span className="text-silver-dim">{label}</span>
      <span className={`font-medium tabular-nums ${tone === "warn" ? "text-amber-300" : "text-silver-bright"}`}>
        {value}
      </span>
    </div>
  );
}

function Bars({ rows }: { rows: Bucket[] }) {
  if (!rows || rows.length === 0) return <Empty msg="No data yet." />;
  const max = Math.max(...rows.map((r) => r.count), 1);
  return (
    <ul className="space-y-2">
      {rows.map((r) => (
        <li key={r.label}>
          <div className="flex items-center justify-between text-xs">
            <span className="text-silver-bright capitalize">{r.label?.replace(/_/g, " ")}</span>
            <span className="text-silver-dim tabular-nums">{r.count}</span>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
            <div
              className="h-full rounded-full bg-primary/60"
              style={{ width: `${Math.round((r.count / max) * 100)}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

function HealthChip({ label, score }: { label: HealthLabel; score: number }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wider ${HEALTH_TONE[label] ?? "bg-white/10 text-silver-dim border-white/10"}`}
    >
      {label} <span className="opacity-70 tabular-nums">{score}</span>
    </span>
  );
}

function Empty({ msg }: { msg: string }) {
  return (
    <div className="rounded-lg border border-dashed border-white/10 p-4 text-center text-xs text-silver-dim">
      {msg}
    </div>
  );
}
