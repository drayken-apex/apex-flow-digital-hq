import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  LogOut, Phone, MessageSquare, BarChart3, FolderKanban, Compass, Sparkles, Bell,
  FileSignature, Receipt, Globe, Workflow, Database, GraduationCap, Rocket,
  CheckCircle2, Circle, Calendar, Upload, FileText, MessageCircle, BookOpen,
  PencilLine, Activity, Folder, Brush, Bot, ArrowUpRight, Building2,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PageHero, Section } from "@/components/site/Section";

export const Route = createFileRoute("/_authenticated/portal/")({
  component: Portal,
});

type Profile = {
  full_name: string | null;
  business_name: string | null;
  phone: string | null;
};

type Status =
  | "Complete" | "In Progress" | "Scheduled" | "Pending"
  | "Waiting on Client" | "Testing" | "Ready" | "Live";

const STATUS_TONE: Record<Status, string> = {
  Complete: "bg-emerald-500/15 text-emerald-300 ring-emerald-400/30",
  "In Progress": "bg-blue-500/15 text-blue-300 ring-blue-400/30",
  Scheduled: "bg-indigo-500/15 text-indigo-300 ring-indigo-400/30",
  Pending: "bg-white/8 text-silver-dim ring-white/15",
  "Waiting on Client": "bg-amber-500/15 text-amber-300 ring-amber-400/30",
  Testing: "bg-violet-500/15 text-violet-300 ring-violet-400/30",
  Ready: "bg-teal-500/15 text-teal-300 ring-teal-400/30",
  Live: "bg-emerald-500/20 text-emerald-200 ring-emerald-400/40",
};

const STATUS_DOT: Record<Status, string> = {
  Complete: "bg-emerald-400 shadow-[0_0_10px_2px_rgb(52_211_153_/_0.6)]",
  "In Progress": "bg-blue-400 shadow-[0_0_10px_2px_rgb(96_165_250_/_0.6)] animate-pulse",
  Scheduled: "bg-indigo-400 shadow-[0_0_10px_2px_rgb(129_140_248_/_0.5)]",
  Pending: "bg-white/30",
  "Waiting on Client": "bg-amber-400 shadow-[0_0_10px_2px_rgb(251_191_36_/_0.6)] animate-pulse",
  Testing: "bg-violet-400 shadow-[0_0_10px_2px_rgb(167_139_250_/_0.6)]",
  Ready: "bg-teal-400 shadow-[0_0_10px_2px_rgb(45_212_191_/_0.6)]",
  Live: "bg-emerald-400 shadow-[0_0_14px_3px_rgb(52_211_153_/_0.8)]",
};

function StatusBadge({ status }: { status: Status }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.1em] ring-1 ring-inset ${STATUS_TONE[status]}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[status]}`} />
      {status}
    </span>
  );
}

const DEPLOYMENT_STAGES: { label: string; status: "done" | "active" | "todo" }[] = [
  { label: "Discovery Complete", status: "done" },
  { label: "Account Created", status: "done" },
  { label: "Platform Roadmap Generated", status: "done" },
  { label: "Website Deployment", status: "active" },
  { label: "CRM Integration", status: "todo" },
  { label: "AI Phone System", status: "todo" },
  { label: "Workflow Automation", status: "todo" },
  { label: "Analytics", status: "todo" },
  { label: "Staff Training", status: "todo" },
  { label: "Go Live", status: "todo" },
];

const MODULES: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  status: Status;
  description: string;
  week: string;
  team: string;
}[] = [
  { icon: Globe, title: "Website", status: "In Progress", description: "High-performance, conversion-focused website tailored to your organization.", week: "Week 1", team: "Web Engineering" },
  { icon: Database, title: "CRM", status: "In Progress", description: "Customer database, sales pipeline, automations, and reporting configured to your workflow.", week: "Week 2", team: "Platform Engineering" },
  { icon: Phone, title: "AI Phone Calls", status: "Scheduled", description: "AI receptionist that answers, qualifies leads, schedules appointments, and routes emergencies.", week: "Week 2", team: "Communications Engineering" },
  { icon: Workflow, title: "Automation", status: "Pending", description: "Workflows that move leads, customers, and tasks across your platform automatically.", week: "Week 3", team: "Automation Engineering" },
  { icon: BarChart3, title: "Analytics", status: "Pending", description: "Executive dashboards, revenue analytics, and KPI monitoring across every system.", week: "Week 3", team: "Intelligence" },
  { icon: GraduationCap, title: "Staff Training", status: "Scheduled", description: "Hands-on training so your team operates the platform with confidence on day one.", week: "Week 4", team: "Client Success" },
];

const ROADMAP: { label: string; state: "done" | "current" | "upcoming" }[] = [
  { label: "Discovery", state: "done" },
  { label: "Platform Design", state: "done" },
  { label: "Development", state: "current" },
  { label: "Internal QA", state: "upcoming" },
  { label: "Client Review", state: "upcoming" },
  { label: "Deployment", state: "upcoming" },
  { label: "Optimization", state: "upcoming" },
];

const QUICK_ACTIONS: { icon: React.ComponentType<{ className?: string }>; label: string; to: string }[] = [
  { icon: Calendar, label: "Schedule Meeting", to: "/portal/messages" },
  { icon: Upload, label: "Upload Documents", to: "/portal/projects" },
  { icon: MessageCircle, label: "Message Apex", to: "/portal/messages" },
  { icon: Compass, label: "Review Roadmap", to: "/portal/discovery" },
  { icon: FileSignature, label: "View Agreement", to: "/portal/agreements" },
  { icon: PencilLine, label: "Request Change", to: "/portal/capabilities" },
  { icon: GraduationCap, label: "Book Training", to: "/portal/messages" },
];

const DOCUMENTS: { icon: React.ComponentType<{ className?: string }>; title: string; meta: string; to: string }[] = [
  { icon: FileSignature, title: "Agreement", meta: "Master services agreement", to: "/portal/agreements" },
  { icon: Receipt, title: "Invoices", meta: "Billing history & receipts", to: "/portal/billing" },
  { icon: Folder, title: "Project Files", meta: "Designs, specs, and deliverables", to: "/portal/projects" },
  { icon: BookOpen, title: "Training Resources", meta: "Guides and onboarding videos", to: "/portal/projects" },
  { icon: Brush, title: "Brand Assets", meta: "Logos, palette, and typography", to: "/portal/projects" },
];

const ACTIVITY: { when: string; items: string[] }[] = [
  { when: "Today", items: ["Implementation project created.", "Discovery summary completed.", "Portal access activated."] },
  { when: "Yesterday", items: ["Welcome email sent.", "Implementation team assigned."] },
];

const AI_PROMPTS = [
  "Where are we in onboarding?",
  "What's next on my roadmap?",
  "Upload documents",
  "Schedule training",
  "When does my AI phone system launch?",
];

function Portal() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [email, setEmail] = useState<string>("");

  useEffect(() => {
    (async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return;
      setEmail(u.user.email ?? "");
      const { data } = await supabase
        .from("profiles")
        .select("full_name, business_name, phone")
        .eq("id", u.user.id)
        .maybeSingle();
      setProfile(data as Profile);
    })();
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut();
    navigate({ to: "/" });
  };

  const firstName = profile?.full_name ? profile.full_name.split(" ")[0] : "";
  const completed = DEPLOYMENT_STAGES.filter((s) => s.status === "done").length;
  const progressPct = Math.round((completed / DEPLOYMENT_STAGES.length) * 100);

  return (
    <>
      <PageHero
        eyebrow="Apex Workspace"
        title={<>Welcome{firstName ? `, ${firstName}` : ""}. <span className="text-silver-dim">Your Apex Platform is being assembled.</span></>}
        description="Our engineering team is deploying your communications, automation, AI, analytics, and operational systems. Follow your implementation in real time."
      />

      <Section>
        <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr]">
          {/* LEFT COLUMN */}
          <div className="space-y-6">
            {/* Platform Deployment */}
            <div className="rounded-2xl surface-card p-7">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-xs uppercase tracking-[0.16em] text-silver-dim">Platform Deployment</div>
                  <div className="mt-1 font-display text-2xl font-semibold text-silver-bright">{progressPct}% complete</div>
                </div>
                <div className="rounded-full bg-primary/10 px-3 py-1.5 text-xs text-primary ring-1 ring-inset ring-primary/30">
                  ETA 7–14 business days
                </div>
              </div>

              {/* Progress bar */}
              <div className="mt-5 h-2 w-full overflow-hidden rounded-full bg-white/[0.06]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-primary/80 to-primary shadow-[0_0_20px_-2px_oklch(0.62_0.215_252_/_0.7)] transition-all duration-700"
                  style={{ width: `${progressPct}%` }}
                />
              </div>

              {/* Stages */}
              <ul className="mt-7 grid gap-3 sm:grid-cols-2">
                {DEPLOYMENT_STAGES.map((stage) => {
                  const isDone = stage.status === "done";
                  const isActive = stage.status === "active";
                  return (
                    <li
                      key={stage.label}
                      className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-sm transition-colors ${
                        isDone
                          ? "border-emerald-400/20 bg-emerald-500/[0.06] text-silver-bright"
                          : isActive
                          ? "border-primary/30 bg-primary/[0.08] text-silver-bright"
                          : "border-white/[0.06] bg-white/[0.02] text-silver-dim"
                      }`}
                    >
                      {isDone ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                      ) : isActive ? (
                        <span className="relative flex h-4 w-4 shrink-0 items-center justify-center">
                          <span className="absolute h-3 w-3 animate-ping rounded-full bg-primary/40" />
                          <span className="h-2 w-2 rounded-full bg-primary shadow-[0_0_10px_2px_oklch(0.62_0.215_252_/_0.7)]" />
                        </span>
                      ) : (
                        <Circle className="h-4 w-4 shrink-0 text-white/20" />
                      )}
                      <span className="truncate">{stage.label}</span>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Modules */}
            <div>
              <div className="mb-4 flex items-end justify-between">
                <div>
                  <div className="text-xs uppercase tracking-[0.16em] text-silver-dim">Platform Modules</div>
                  <h2 className="font-display text-xl font-semibold text-silver-bright">What we're building for you</h2>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {MODULES.map((m) => (
                  <div
                    key={m.title}
                    className="group rounded-2xl surface-card p-6 transition-all duration-300 hover:-translate-y-0.5 hover:bg-white/[0.04]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/12 text-primary ring-1 ring-inset ring-primary/20">
                        <m.icon className="h-5 w-5" />
                      </div>
                      <StatusBadge status={m.status} />
                    </div>
                    <div className="mt-4 font-display text-lg font-semibold text-silver-bright">{m.title}</div>
                    <p className="mt-1.5 text-sm leading-relaxed text-silver-dim">{m.description}</p>
                    <div className="mt-4 flex items-center justify-between border-t border-white/[0.06] pt-3 text-xs text-silver-dim">
                      <span>{m.week}</span>
                      <span>{m.team}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Implementation Roadmap */}
            <div className="rounded-2xl surface-card p-7">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-xs uppercase tracking-[0.16em] text-silver-dim">Implementation Roadmap</div>
                  <h2 className="font-display text-xl font-semibold text-silver-bright">From discovery to optimization</h2>
                </div>
                <Link to="/portal/projects" className="hidden text-xs text-primary hover:underline sm:inline-flex items-center gap-1">
                  Open projects <ArrowUpRight className="h-3 w-3" />
                </Link>
              </div>
              <ol className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {ROADMAP.map((step, i) => {
                  const tone =
                    step.state === "done"
                      ? "border-emerald-400/20 bg-emerald-500/[0.06]"
                      : step.state === "current"
                      ? "border-primary/30 bg-primary/[0.08]"
                      : "border-white/[0.06] bg-white/[0.02]";
                  const stateLabel =
                    step.state === "done" ? "Completed" : step.state === "current" ? "Current" : "Upcoming";
                  const stateTone =
                    step.state === "done"
                      ? "text-emerald-300"
                      : step.state === "current"
                      ? "text-primary"
                      : "text-silver-dim";
                  return (
                    <li key={step.label} className={`rounded-xl border p-4 ${tone}`}>
                      <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.14em] text-silver-dim">
                        <span>Step {i + 1}</span>
                        <span className={stateTone}>{stateLabel}</span>
                      </div>
                      <div className="mt-2 font-display text-base font-semibold text-silver-bright">{step.label}</div>
                    </li>
                  );
                })}
              </ol>
            </div>

            {/* Documents */}
            <div>
              <div className="mb-4">
                <div className="text-xs uppercase tracking-[0.16em] text-silver-dim">Documents</div>
                <h2 className="font-display text-xl font-semibold text-silver-bright">Your document center</h2>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {DOCUMENTS.map((d) => (
                  <Link
                    key={d.title}
                    to={d.to}
                    className="group rounded-2xl surface-card p-5 transition-all duration-300 hover:-translate-y-0.5 hover:bg-white/[0.04]"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/12 text-primary ring-1 ring-inset ring-primary/20">
                        <d.icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-display text-base font-semibold text-silver-bright">{d.title}</div>
                        <div className="truncate text-xs text-silver-dim">{d.meta}</div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            {/* Communications + Analytics */}
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="rounded-2xl surface-card p-6">
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/12 text-primary ring-1 ring-inset ring-primary/20">
                    <MessageSquare className="h-5 w-5" />
                  </div>
                  <StatusBadge status="Pending" />
                </div>
                <div className="mt-4 font-display text-lg font-semibold text-silver-bright">Communications</div>
                <p className="mt-1.5 text-sm leading-relaxed text-silver-dim">
                  Messaging activates automatically once your implementation begins. You'll communicate
                  directly with your Apex implementation team here.
                </p>
                <Link to="/portal/messages" className="mt-4 inline-flex items-center gap-1 text-sm text-primary hover:underline">
                  Open messages <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="rounded-2xl surface-card p-6">
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/12 text-primary ring-1 ring-inset ring-primary/20">
                    <Activity className="h-5 w-5" />
                  </div>
                  <StatusBadge status="Pending" />
                </div>
                <div className="mt-4 font-display text-lg font-semibold text-silver-bright">Analytics</div>
                <p className="mt-1.5 text-sm leading-relaxed text-silver-dim">
                  Analytics become available after deployment. Once your platform goes live, you'll see lead
                  volume, AI activity, appointments, revenue trends, automation savings, website analytics,
                  and customer engagement — all in one view.
                </p>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN */}
          <aside className="space-y-6">
            {/* Quick actions */}
            <div className="rounded-2xl surface-card p-6">
              <div className="text-xs uppercase tracking-[0.16em] text-silver-dim">Quick Actions</div>
              <div className="mt-4 grid grid-cols-2 gap-2">
                {QUICK_ACTIONS.map((a) => (
                  <Link
                    key={a.label}
                    to={a.to}
                    className="group flex items-center gap-2 rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2.5 text-xs font-medium text-silver-bright transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:bg-primary/[0.06]"
                  >
                    <a.icon className="h-3.5 w-3.5 text-primary" />
                    <span className="truncate">{a.label}</span>
                  </Link>
                ))}
              </div>
            </div>

            {/* Account */}
            <div className="rounded-2xl surface-card p-6">
              <div className="flex items-center justify-between">
                <div className="text-xs uppercase tracking-[0.16em] text-silver-dim">Client Account</div>
                <span className="rounded-full bg-primary/12 px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.12em] text-primary ring-1 ring-inset ring-primary/30">
                  Growth Tier
                </span>
              </div>
              <div className="mt-4 space-y-2 text-sm text-silver-bright">
                <Row label="Organization" value={profile?.business_name ?? "—"} />
                <Row label="Primary Contact" value={profile?.full_name ?? "—"} />
                <Row label="Email" value={email} />
                <Row label="Phone" value={profile?.phone ?? "—"} />
                <Row label="Business Address" value="—" />
                <Row label="Industry" value="—" />
                <Row label="Success Manager" value="Assigned after Discovery" />
                <Row label="Implementation Engineer" value="Assigned after Discovery" />
                <Row label="Projected Go-Live" value="Within 14 business days" />
              </div>
              <button
                onClick={signOut}
                className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/10 px-4 py-2.5 text-sm font-medium text-silver-bright transition-colors hover:bg-white/[0.04]"
              >
                <LogOut className="h-4 w-4" /> Sign out
              </button>
            </div>

            {/* Activity */}
            <div className="rounded-2xl surface-card p-6">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-primary" />
                <div className="text-xs uppercase tracking-[0.16em] text-silver-dim">Activity</div>
              </div>
              <div className="mt-4 space-y-5">
                {ACTIVITY.map((group) => (
                  <div key={group.when}>
                    <div className="text-[10px] uppercase tracking-[0.14em] text-silver-dim">{group.when}</div>
                    <ul className="mt-2 space-y-2 border-l border-white/[0.08] pl-4">
                      {group.items.map((item) => (
                        <li key={item} className="relative text-sm text-silver-bright">
                          <span className="absolute -left-[1.07rem] top-1.5 h-1.5 w-1.5 rounded-full bg-primary shadow-[0_0_8px_2px_oklch(0.62_0.215_252_/_0.5)]" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            {/* Apex Assistant */}
            <div className="relative overflow-hidden rounded-2xl surface-card p-6">
              <div aria-hidden className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-primary/20 blur-3xl" />
              <div className="relative">
                <div className="flex items-center gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/15 text-primary ring-1 ring-inset ring-primary/30">
                    <Bot className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="font-display text-base font-semibold text-silver-bright">Apex Assistant</div>
                    <div className="text-[10px] uppercase tracking-[0.14em] text-silver-dim">Always on</div>
                  </div>
                </div>
                <p className="mt-4 text-sm leading-relaxed text-silver-dim">
                  I'm here to answer questions about your implementation, platform, invoices, roadmap, and
                  upcoming deployments.
                </p>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {AI_PROMPTS.map((p) => (
                    <Link
                      key={p}
                      to="/portal/messages"
                      className="rounded-full border border-white/[0.08] bg-white/[0.02] px-3 py-1.5 text-[11px] text-silver-bright transition-colors hover:border-primary/30 hover:bg-primary/[0.08] hover:text-primary"
                    >
                      {p}
                    </Link>
                  ))}
                </div>
              </div>
            </div>

            {/* Navigation shortcuts */}
            <div className="rounded-2xl surface-card p-6">
              <div className="text-xs uppercase tracking-[0.16em] text-silver-dim">Workspace</div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {[
                  { to: "/portal/projects", icon: FolderKanban, label: "Roadmap" },
                  { to: "/portal/discovery", icon: Compass, label: "Discovery" },
                  { to: "/portal/capabilities", icon: Sparkles, label: "Capabilities" },
                  { to: "/portal/messages", icon: MessageSquare, label: "Messages" },
                  { to: "/portal/notifications", icon: Bell, label: "Notifications" },
                  { to: "/portal/agreements", icon: FileSignature, label: "Agreements" },
                  { to: "/portal/billing", icon: Receipt, label: "Billing" },
                  { to: "/portal/integrations", icon: Building2, label: "Integrations" },
                ].map((l) => (
                  <Link
                    key={l.to}
                    to={l.to}
                    className="group flex items-center gap-2 rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2.5 text-xs font-medium text-silver-bright transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:bg-primary/[0.06]"
                  >
                    <l.icon className="h-3.5 w-3.5 text-primary" />
                    <span className="truncate">{l.label}</span>
                  </Link>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </Section>

      {/* Footer cue */}
      <Section className="!pt-0">
        <div className="rounded-2xl surface-card p-7">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/12 text-primary ring-1 ring-inset ring-primary/20">
                <Rocket className="h-5 w-5" />
              </div>
              <div>
                <div className="font-display text-base font-semibold text-silver-bright">
                  Your operating system is being built.
                </div>
                <div className="text-sm text-silver-dim">
                  Every module above will activate as your Apex team completes deployment.
                </div>
              </div>
            </div>
            <Link
              to="/portal/messages"
              className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-[0_0_30px_-8px_oklch(0.62_0.215_252_/_0.7)] transition-all hover:-translate-y-0.5"
            >
              Message your team <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </Section>
    </>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-white/[0.06] pb-2 last:border-none">
      <span className="text-xs uppercase tracking-[0.14em] text-silver-dim">{label}</span>
      <span className="truncate text-right">{value}</span>
    </div>
  );
}
