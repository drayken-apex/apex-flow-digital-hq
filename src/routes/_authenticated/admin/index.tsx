import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Inbox, UserPlus, Quote, FileText, ArrowUpRight, Building2, FolderKanban, FileSignature, Receipt, Zap, Bell, MessageSquare, Users, Shield, Rocket } from "lucide-react";


export const Route = createFileRoute("/_authenticated/admin/")({
  component: Dashboard,
});

type Lead = {
  id: string;
  full_name: string;
  email: string;
  source: string;
  status: string;
  created_at: string;
};

type Profile = {
  id: string;
  full_name: string | null;
  business_name: string | null;
  created_at: string;
};

type Stats = {
  total: number;
  new: number;
  contacted: number;
  consultation: number;
  converted: number;
  testimonials: number;
  caseStudies: number;
};

function Dashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [signups, setSignups] = useState<Profile[]>([]);

  useEffect(() => {
    (async () => {
      const counts = await Promise.all([
        supabase.from("leads").select("*", { count: "exact", head: true }),
        supabase.from("leads").select("*", { count: "exact", head: true }).eq("status", "new"),
        supabase.from("leads").select("*", { count: "exact", head: true }).eq("status", "contacted"),
        supabase.from("leads").select("*", { count: "exact", head: true }).eq("status", "consultation_scheduled" as never),
        supabase.from("leads").select("*", { count: "exact", head: true }).eq("status", "converted"),
        supabase.from("testimonials").select("*", { count: "exact", head: true }).eq("is_published", true),
        supabase.from("case_studies").select("*", { count: "exact", head: true }).eq("is_published", true),
      ]);
      setStats({
        total: counts[0].count ?? 0,
        new: counts[1].count ?? 0,
        contacted: counts[2].count ?? 0,
        consultation: counts[3].count ?? 0,
        converted: counts[4].count ?? 0,
        testimonials: counts[5].count ?? 0,
        caseStudies: counts[6].count ?? 0,
      });

      const { data: lds } = await supabase
        .from("leads")
        .select("id, full_name, email, source, status, created_at")
        .order("created_at", { ascending: false })
        .limit(8);
      setLeads((lds as Lead[]) ?? []);

      const { data: ps } = await supabase
        .from("profiles")
        .select("id, full_name, business_name, created_at")
        .order("created_at", { ascending: false })
        .limit(6);
      setSignups((ps as Profile[]) ?? []);
    })();
  }, []);

  const tiles: Array<{ label: string; value: number | undefined; tone?: string; to: string; search?: Record<string, string> }> = [
    { label: "Total leads", value: stats?.total, tone: "primary", to: "/admin/leads" },
    { label: "New", value: stats?.new, to: "/admin/leads" },
    { label: "Contacted", value: stats?.contacted, to: "/admin/leads" },
    { label: "Consultation scheduled", value: stats?.consultation, to: "/admin/leads" },
    { label: "Converted", value: stats?.converted, tone: "primary", to: "/admin/leads" },
    { label: "Published testimonials", value: stats?.testimonials, to: "/admin/testimonials" },
    { label: "Published case studies", value: stats?.caseStudies, to: "/admin/case-studies" },
  ];

  const quickActions = [
    { to: "/admin/leads", icon: Inbox, label: "Manage leads" },
    { to: "/admin/organizations", icon: Building2, label: "Organizations" },
    { to: "/admin/projects", icon: FolderKanban, label: "Projects" },
    { to: "/admin/agreements", icon: FileSignature, label: "Agreements" },
    { to: "/admin/billing", icon: Receipt, label: "Billing" },
    { to: "/admin/automations", icon: Zap, label: "Automations" },
    { to: "/admin/messages", icon: MessageSquare, label: "Messages" },
    { to: "/admin/notifications", icon: Bell, label: "Notifications" },
    { to: "/admin/workforce", icon: Users, label: "Workforce" },
    { to: "/admin/testimonials", icon: Quote, label: "Testimonials" },
    { to: "/admin/case-studies", icon: FileText, label: "Case studies" },
    { to: "/admin/security-checklist", icon: Shield, label: "Security" },
    { to: "/admin/launch-readiness", icon: Rocket, label: "Launch readiness" },
  ] as const;

  return (
    <div className="space-y-10">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {tiles.map((t) => (
          <Link
            key={t.label}
            to={t.to}
            className="group rounded-2xl surface-card p-6 transition-colors hover:bg-white/[0.03]"
          >
            <div className="flex items-center justify-between">
              <div className="text-xs uppercase tracking-[0.14em] text-silver-dim">{t.label}</div>
              <ArrowUpRight className="h-3.5 w-3.5 text-silver-dim opacity-0 transition-opacity group-hover:opacity-100" />
            </div>
            <div
              className={`mt-2 font-display text-4xl font-semibold ${
                t.tone === "primary" ? "text-primary" : "text-silver-bright"
              }`}
            >
              {t.value ?? "—"}
            </div>
          </Link>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Panel
          title="Recent submissions"
          icon={Inbox}
          action={{ to: "/admin/leads", label: "View all leads" }}
        >
          {leads.length === 0 ? (
            <Empty message="No leads yet. Submissions from /demo, /contact and ROI calculator will appear here." />
          ) : (
            <ul className="divide-y divide-white/[0.06]">
              {leads.map((l) => (
                <li key={l.id}>
                  <Link
                    to="/admin/leads/$id"
                    params={{ id: l.id }}
                    className="grid grid-cols-[1fr_auto] items-center gap-3 py-3 transition-colors hover:bg-white/[0.02]"
                  >
                    <div>
                      <div className="text-sm font-medium text-silver-bright">{l.full_name}</div>
                      <div className="text-xs text-silver-dim">{l.email} · {l.source}</div>
                    </div>
                    <div className="flex items-center gap-3">
                      <StatusBadge status={l.status} />
                      <span className="text-xs text-silver-dim">{formatDate(l.created_at)}</span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Recent signups" icon={UserPlus}>
          {signups.length === 0 ? (
            <Empty message="No signups yet." />
          ) : (
            <ul className="divide-y divide-white/[0.06]">
              {signups.map((p) => (
                <li key={p.id} className="py-3">
                  <div className="text-sm font-medium text-silver-bright">
                    {p.full_name ?? "Unnamed user"}
                  </div>
                  <div className="text-xs text-silver-dim">
                    {p.business_name ?? "—"} · joined {formatDate(p.created_at)}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <div>
        <div className="mb-3 text-xs uppercase tracking-[0.14em] text-silver-dim">Owner controls</div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {quickActions.map((q) => (
            <QuickLink key={q.to} to={q.to} icon={q.icon} label={q.label} />
          ))}
        </div>
      </div>
    </div>
  );
}


function Panel({
  title,
  icon: Icon,
  action,
  children,
}: {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  action?: { to: string; label: string };
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl surface-card p-6">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Icon className="h-4 w-4 text-primary" />
          <h2 className="font-display text-lg font-semibold text-silver-bright">{title}</h2>
        </div>
        {action && (
          <Link
            to={action.to}
            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:text-primary/80"
          >
            {action.label} <ArrowUpRight className="h-3 w-3" />
          </Link>
        )}
      </div>
      {children}
    </div>
  );
}

function QuickLink({
  to,
  icon: Icon,
  label,
}: {
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
}) {
  return (
    <Link
      to={to}
      className="group flex items-center justify-between rounded-2xl surface-card p-6 transition-colors hover:bg-white/[0.03]"
    >
      <div className="flex items-center gap-3">
        <Icon className="h-5 w-5 text-primary" />
        <span className="font-medium text-silver-bright">{label}</span>
      </div>
      <ArrowUpRight className="h-4 w-4 text-silver-dim transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
    </Link>
  );
}

export function Empty({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-dashed border-white/10 p-8 text-center text-sm text-silver-dim">
      {message}
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    new: "bg-primary/15 text-primary",
    contacted: "bg-amber-400/15 text-amber-300",
    qualified: "bg-sky-400/15 text-sky-300",
    consultation_scheduled: "bg-purple-400/15 text-purple-300",
    converted: "bg-emerald-400/15 text-emerald-300",
    lost: "bg-white/10 text-silver-dim",
  };
  return (
    <span className={`rounded-full px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider ${map[status] ?? "bg-white/10 text-silver-dim"}`}>
      {status.replace(/_/g, " ")}
    </span>
  );
}

export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}
