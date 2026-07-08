import { useEffect, useMemo, useRef, useState } from "react";
import {
  Bot, CheckCircle2, Loader2, Monitor, Phone, PhoneIncoming, Plus, RotateCcw,
  Search, Smartphone, Sparkles, Star, Tablet, User, Workflow, Zap, MessageSquare,
  Mail, CalendarCheck2, Bell, ArrowRight, Database, Building2, FolderOpen,
  ClipboardList, Activity, TrendingUp,
} from "lucide-react";
import type { CapabilityDetail, DemoKey } from "@/lib/capabilities-catalog";

export function CapabilityInteractive({ item }: { item: CapabilityDetail }) {
  const key: DemoKey = item.demoKey ?? "process";
  return (
    <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-1">
      <div className="rounded-xl border border-white/[0.05] bg-[oklch(0.085_0.012_252)] p-6 md:p-8">
        <div className="mb-6 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full border border-primary/30 bg-primary/10">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
            </span>
            <span className="text-xs uppercase tracking-[0.18em] text-primary/80">
              Interactive walkthrough
            </span>
          </div>
          <span className="text-xs text-silver-dim">Click through to see how it works.</span>
        </div>
        {key === "receptionist" && <ReceptionistDemo />}
        {key === "workflow" && <WorkflowDemo />}
        {key === "website" && <WebsiteDemo />}
        {key === "seo" && <SeoDemo />}
        {key === "review" && <ReviewDemo />}
        {key === "crm" && <CrmDemo />}
        {key === "dashboard" && <DashboardDemo />}
        {key === "scheduling" && <SchedulingDemo />}
        {key === "process" && <ProcessDemo item={item} />}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// RECEPTIONIST DEMO — animated call transcript
// ─────────────────────────────────────────────────────────────────────────────

type Turn = { who: "ai" | "caller"; text: string };
const SCRIPT: Turn[] = [
  { who: "ai", text: "Thanks for calling Apex Plumbing, this is Aria. How can I help?" },
  { who: "caller", text: "Hi — my water heater is leaking, I need someone today if possible." },
  { who: "ai", text: "I'm sorry to hear that. I can check today's emergency availability. Are you a residential or commercial customer?" },
  { who: "caller", text: "Residential. I'm in 78704." },
  { who: "ai", text: "Got it. I see two openings — 2:15pm and 4:45pm. Which works better?" },
  { who: "caller", text: "2:15 please." },
  { who: "ai", text: "Booked. I'll text you a confirmation and the tech's ETA. Anything else I can answer?" },
  { who: "caller", text: "No, that's perfect. Thanks!" },
  { who: "ai", text: "You're welcome. We'll see you at 2:15." },
];

function ReceptionistDemo() {
  const [playing, setPlaying] = useState(false);
  const [index, setIndex] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!playing) return;
    if (index >= SCRIPT.length) {
      setPlaying(false);
      return;
    }
    const turn = SCRIPT[index];
    const ms = Math.max(900, turn.text.length * 30);
    const t = setTimeout(() => setIndex((i) => i + 1), ms);
    return () => clearTimeout(t);
  }, [playing, index]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [index]);

  const reset = () => { setIndex(0); setPlaying(true); };
  const summary = index >= SCRIPT.length;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
      <div className="rounded-xl border border-white/10 bg-black/30 p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-silver-dim">
            <PhoneIncoming className="h-3.5 w-3.5 text-primary" />
            Inbound call · +1 (512) 555-0142
          </div>
          <button
            type="button"
            onClick={playing || index > 0 ? reset : () => setPlaying(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary hover:bg-primary/15"
          >
            {playing ? <Loader2 className="h-3 w-3 animate-spin" /> : index > 0 ? <RotateCcw className="h-3 w-3" /> : <Phone className="h-3 w-3" />}
            {playing ? "Listening…" : index > 0 ? "Replay" : "Play call"}
          </button>
        </div>
        <div ref={scrollRef} className="max-h-72 space-y-3 overflow-y-auto pr-1">
          {SCRIPT.slice(0, index).map((t, i) => (
            <div key={i} className={`flex gap-2 ${t.who === "ai" ? "" : "flex-row-reverse"}`}>
              <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${t.who === "ai" ? "bg-primary/15 text-primary" : "bg-white/[0.06] text-silver"}`}>
                {t.who === "ai" ? <Bot className="h-3.5 w-3.5" /> : <User className="h-3.5 w-3.5" />}
              </span>
              <div className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed ${t.who === "ai" ? "bg-primary/10 text-silver-bright" : "bg-white/[0.04] text-silver"}`}>
                {t.text}
              </div>
            </div>
          ))}
          {index === 0 && (
            <div className="py-10 text-center text-sm text-silver-dim">
              Press <span className="text-silver-bright">Play call</span> to hear how Aria handles an inbound.
            </div>
          )}
        </div>
      </div>
      <aside className="rounded-xl border border-white/10 bg-black/20 p-5">
        <div className="text-xs uppercase tracking-[0.16em] text-primary/80">Call summary</div>
        <ul className="mt-4 space-y-3 text-sm">
          <Row label="Intent" value={summary ? "Emergency repair" : "—"} />
          <Row label="Customer" value={summary ? "Residential · 78704" : "—"} />
          <Row label="Booked" value={summary ? "Today 2:15 PM" : "—"} />
          <Row label="Outcome" value={summary ? "Confirmed + SMS sent" : "—"} />
        </ul>
        <div className="mt-5 rounded-lg border border-white/[0.06] bg-white/[0.02] p-3 text-[11px] leading-relaxed text-silver-dim">
          Synthesized for this preview. Real calls log full audio + transcript to the CRM record.
        </div>
      </aside>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <li className="flex items-start justify-between gap-3">
      <span className="text-silver-dim">{label}</span>
      <span className="text-right text-silver-bright">{value}</span>
    </li>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// WORKFLOW DEMO — pick trigger + action, preview the rule
// ─────────────────────────────────────────────────────────────────────────────

const TRIGGERS = [
  { id: "new_lead", label: "New lead created", icon: Plus },
  { id: "invoice_paid", label: "Invoice paid", icon: CheckCircle2 },
  { id: "appointment_booked", label: "Appointment booked", icon: CalendarCheck2 },
  { id: "no_reply_48h", label: "No reply in 48h", icon: Bell },
];

const ACTIONS = [
  { id: "send_sms", label: "Send SMS", icon: MessageSquare },
  { id: "send_email", label: "Send email", icon: Mail },
  { id: "assign_owner", label: "Assign owner", icon: User },
  { id: "create_task", label: "Create task", icon: ClipboardList },
];

const RULE_TEMPLATES: Record<string, Record<string, string>> = {
  new_lead: {
    send_sms: "Text the lead a personalized intro within 60 seconds.",
    send_email: "Send the welcome email with a Discovery booking link.",
    assign_owner: "Round-robin assign to next available rep based on territory.",
    create_task: "Create a follow-up task for the assigned rep, due in 4 hours.",
  },
  invoice_paid: {
    send_sms: "Text the customer a receipt and thank-you message.",
    send_email: "Send branded receipt and review request after 24 hours.",
    assign_owner: "Notify the project owner so handoff to delivery starts.",
    create_task: "Create the onboarding kickoff task in the assigned team's queue.",
  },
  appointment_booked: {
    send_sms: "Send confirmation SMS immediately + reminder 24h before.",
    send_email: "Send calendar invite and pre-appointment intake form.",
    assign_owner: "Assign the appointment to the right technician by skill + location.",
    create_task: "Create a prep task with customer history attached.",
  },
  no_reply_48h: {
    send_sms: "Send a brief, low-pressure check-in SMS.",
    send_email: "Send a 'still interested?' email with a single clear next step.",
    assign_owner: "Escalate the lead to a senior rep for human follow-up.",
    create_task: "Create a call-back task for the owner, due same-day.",
  },
};

function WorkflowDemo() {
  const [trigger, setTrigger] = useState(TRIGGERS[0].id);
  const [action, setAction] = useState(ACTIONS[0].id);
  const rule = RULE_TEMPLATES[trigger]?.[action] ?? "";
  const triggerLabel = TRIGGERS.find((t) => t.id === trigger)?.label ?? "";
  const actionLabel = ACTIONS.find((a) => a.id === action)?.label ?? "";

  return (
    <div className="grid gap-5">
      <div className="grid gap-4 md:grid-cols-2">
        <ColumnPicker
          title="Trigger"
          accent="When this happens…"
          options={TRIGGERS}
          selected={trigger}
          onSelect={setTrigger}
        />
        <ColumnPicker
          title="Action"
          accent="…the platform does this."
          options={ACTIONS}
          selected={action}
          onSelect={setAction}
        />
      </div>
      <div className="rounded-xl border border-primary/30 bg-primary/[0.04] p-5">
        <div className="flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-primary/80">
          <Workflow className="h-3.5 w-3.5" /> Rule preview
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-silver-bright">
          <span className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-1">{triggerLabel}</span>
          <ArrowRight className="h-4 w-4 text-primary" />
          <span className="rounded-md border border-primary/30 bg-primary/10 px-2 py-1 text-primary">{actionLabel}</span>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-silver">{rule}</p>
      </div>
    </div>
  );
}

function ColumnPicker({
  title, accent, options, selected, onSelect,
}: {
  title: string;
  accent: string;
  options: { id: string; label: string; icon: React.ComponentType<{ className?: string }> }[];
  selected: string;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="rounded-xl border border-white/[0.08] bg-black/20 p-4">
      <div className="text-xs uppercase tracking-[0.16em] text-silver-dim">{title}</div>
      <div className="mt-1 text-xs text-silver-dim/70">{accent}</div>
      <div className="mt-3 grid gap-2">
        {options.map((opt) => {
          const active = opt.id === selected;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onSelect(opt.id)}
              className={`group flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-left text-sm transition-all ${
                active
                  ? "border-primary/40 bg-primary/10 text-silver-bright"
                  : "border-white/[0.06] bg-white/[0.02] text-silver hover:border-white/15"
              }`}
            >
              <opt.icon className={`h-4 w-4 ${active ? "text-primary" : "text-silver-dim group-hover:text-silver"}`} />
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// WEBSITE DEMO — device frame toggle
// ─────────────────────────────────────────────────────────────────────────────

type Device = "desktop" | "tablet" | "mobile";
function WebsiteDemo() {
  const [device, setDevice] = useState<Device>("desktop");
  const dim =
    device === "desktop" ? "w-full aspect-[16/10]" :
    device === "tablet" ? "w-[60%] aspect-[3/4] mx-auto" :
    "w-[36%] aspect-[9/16] mx-auto";

  return (
    <div>
      <div className="mb-4 flex items-center justify-center gap-2">
        {[
          { id: "desktop" as const, icon: Monitor },
          { id: "tablet" as const, icon: Tablet },
          { id: "mobile" as const, icon: Smartphone },
        ].map((d) => (
          <button
            key={d.id}
            type="button"
            onClick={() => setDevice(d.id)}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
              device === d.id
                ? "border border-primary/30 bg-primary/10 text-primary"
                : "border border-white/10 bg-white/[0.02] text-silver-dim hover:text-silver-bright"
            }`}
          >
            <d.icon className="h-3.5 w-3.5" />
            {d.id[0].toUpperCase() + d.id.slice(1)}
          </button>
        ))}
      </div>
      <div className="rounded-xl border border-white/10 bg-black/30 p-4">
        <div className={`relative ${dim} overflow-hidden rounded-lg border border-white/10 transition-all duration-500`}>
          <div className="absolute inset-0 bg-gradient-to-br from-[oklch(0.13_0.02_252)] via-[oklch(0.10_0.015_252)] to-[oklch(0.09_0.025_252)]" />
          <div className="absolute inset-0 grid-bg opacity-50" />
          <div className="absolute left-0 right-0 top-0 flex h-8 items-center gap-2 border-b border-white/[0.06] bg-black/30 px-3">
            <span className="h-2 w-2 rounded-full bg-white/15" />
            <span className="h-2 w-2 rounded-full bg-white/15" />
            <span className="h-2 w-2 rounded-full bg-white/15" />
            <div className="ml-3 h-3 flex-1 rounded-full bg-white/[0.05]" />
          </div>
          <div className="relative flex h-full items-center justify-center p-6 pt-12">
            <div className="text-center">
              <div className="mx-auto mb-3 inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-[10px] uppercase tracking-[0.16em] text-primary">
                <Sparkles className="h-2.5 w-2.5" /> Your brand
              </div>
              <div className="font-display text-base font-semibold text-silver-bright md:text-xl">
                One platform. Every system.
              </div>
              <div className="mt-2 text-[10px] text-silver-dim md:text-xs">
                Hand-built. Typed. Tested. Yours.
              </div>
              <div className="mt-3 inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1 text-[10px] font-semibold text-[#08111c]">
                Start Discovery
              </div>
            </div>
          </div>
        </div>
        <div className="mt-3 text-center text-xs text-silver-dim">
          The same site, responsive across every device — engineered, not assembled.
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// SEO DEMO — input URL, simulate checklist
// ─────────────────────────────────────────────────────────────────────────────

const SEO_CHECKS = [
  "Title tag present and unique",
  "Meta description under 160 chars",
  "Single H1 per page",
  "Structured data (Organization, Breadcrumb)",
  "Image alt text coverage",
  "Mobile-friendly viewport",
  "Sitemap discoverable",
  "Canonical tag set",
];

function SeoDemo() {
  const [url, setUrl] = useState("");
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState<boolean[]>([]);

  useEffect(() => {
    if (!running) return;
    let i = 0;
    const ticks: ReturnType<typeof setTimeout>[] = [];
    setDone([]);
    const step = () => {
      i++;
      setDone((d) => [...d, Math.random() > 0.2]);
      if (i < SEO_CHECKS.length) ticks.push(setTimeout(step, 380));
      else setRunning(false);
    };
    ticks.push(setTimeout(step, 250));
    return () => ticks.forEach(clearTimeout);
  }, [running]);

  const pass = done.filter(Boolean).length;
  const fail = done.length - pass;

  return (
    <div>
      <form
        onSubmit={(e) => { e.preventDefault(); if (url.trim()) setRunning(true); }}
        className="flex gap-2"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-silver-dim" />
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://your-site.com"
            className="w-full rounded-lg border border-white/10 bg-black/30 py-2.5 pl-9 pr-3 text-sm text-silver-bright placeholder:text-silver-dim/60 focus:border-primary/40 focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={running || !url.trim()}
          className="rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-[#08111c] disabled:opacity-50"
        >
          {running ? "Scanning…" : "Run mini audit"}
        </button>
      </form>
      <div className="mt-5 grid gap-2">
        {SEO_CHECKS.map((c, i) => {
          const state = done[i];
          return (
            <div key={c} className="flex items-center gap-3 rounded-lg border border-white/[0.06] bg-white/[0.015] px-3 py-2.5 text-sm">
              {state === undefined ? (
                <span className="h-4 w-4 rounded-full border border-white/15" />
              ) : state ? (
                <CheckCircle2 className="h-4 w-4 text-primary" />
              ) : (
                <span className="flex h-4 w-4 items-center justify-center rounded-full border border-amber-400/50 text-[10px] text-amber-300">!</span>
              )}
              <span className={state === undefined ? "text-silver-dim" : "text-silver"}>{c}</span>
              {state === false && <span className="ml-auto text-xs text-amber-300">Needs fix</span>}
              {state === true && <span className="ml-auto text-xs text-primary">OK</span>}
            </div>
          );
        })}
      </div>
      {done.length === SEO_CHECKS.length && (
        <div className="mt-5 rounded-lg border border-primary/30 bg-primary/[0.04] p-4 text-sm">
          <div className="font-semibold text-silver-bright">{pass} passed · {fail} need attention</div>
          <div className="mt-1 text-silver-dim">A real audit covers ~80 checks across technical, on-page, and local SEO.</div>
        </div>
      )}
      <p className="mt-3 text-[11px] text-silver-dim">
        This is a simulated preview, not a live audit. Real audits crawl your site, schema, and Google Business Profile.
      </p>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// REVIEW DEMO — animated flow
// ─────────────────────────────────────────────────────────────────────────────

const REVIEW_STEPS = [
  { icon: CheckCircle2, label: "Job marked complete in CRM" },
  { icon: MessageSquare, label: "SMS review request sent (1 hour later)" },
  { icon: Star, label: "Customer leaves a 5-star Google review" },
  { icon: TrendingUp, label: "Review velocity dashboard updates" },
];

function ReviewDemo() {
  const [step, setStep] = useState(-1);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) return;
    if (step >= REVIEW_STEPS.length - 1) { setPlaying(false); return; }
    const t = setTimeout(() => setStep((s) => s + 1), 1100);
    return () => clearTimeout(t);
  }, [playing, step]);

  const start = () => { setStep(0); setPlaying(true); };
  const reset = () => { setStep(-1); setPlaying(false); };

  return (
    <div>
      <div className="mb-5 flex items-center justify-between">
        <div className="text-xs uppercase tracking-[0.16em] text-silver-dim">Review automation flow</div>
        <button
          type="button"
          onClick={step >= 0 ? reset : start}
          className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary hover:bg-primary/15"
        >
          {step >= 0 ? <RotateCcw className="h-3 w-3" /> : <Zap className="h-3 w-3" />}
          {step >= 0 ? "Reset" : "Run flow"}
        </button>
      </div>
      <ol className="space-y-3">
        {REVIEW_STEPS.map((s, i) => {
          const active = i <= step;
          return (
            <li
              key={s.label}
              className={`flex items-center gap-3 rounded-xl border p-3.5 transition-all ${
                active ? "border-primary/30 bg-primary/[0.04]" : "border-white/[0.06] bg-white/[0.015]"
              }`}
            >
              <span className={`flex h-9 w-9 items-center justify-center rounded-lg border ${active ? "border-primary/40 bg-primary/10 text-primary" : "border-white/10 bg-white/[0.02] text-silver-dim"}`}>
                <s.icon className="h-4 w-4" />
              </span>
              <span className={`text-sm ${active ? "text-silver-bright" : "text-silver-dim"}`}>{s.label}</span>
              {active && i === step && playing && (
                <Loader2 className="ml-auto h-4 w-4 animate-spin text-primary" />
              )}
              {active && i < step && <CheckCircle2 className="ml-auto h-4 w-4 text-primary" />}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// CRM DEMO — contact record with tabs
// ─────────────────────────────────────────────────────────────────────────────

const CRM_TABS = ["Timeline", "Projects", "Invoices"] as const;
type CrmTab = (typeof CRM_TABS)[number];

function CrmDemo() {
  const [tab, setTab] = useState<CrmTab>("Timeline");
  return (
    <div className="grid gap-5 md:grid-cols-[280px_1fr]">
      <aside className="rounded-xl border border-white/10 bg-black/30 p-5">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/15 text-primary">
            <Building2 className="h-5 w-5" />
          </span>
          <div>
            <div className="font-display text-base font-semibold text-silver-bright">Bluebird Plumbing</div>
            <div className="text-xs text-silver-dim">Austin, TX · Customer since 2025</div>
          </div>
        </div>
        <dl className="mt-5 space-y-3 text-sm">
          <DlRow k="Owner" v="Drayken H." />
          <DlRow k="Plan" v="Growth · annual" />
          <DlRow k="Health" v={<span className="text-primary">82 · Strong</span>} />
          <DlRow k="MRR" v="$3,400" />
        </dl>
      </aside>
      <div className="rounded-xl border border-white/10 bg-black/30 p-5">
        <div className="flex gap-1">
          {CRM_TABS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                tab === t ? "bg-primary/15 text-primary" : "text-silver-dim hover:text-silver-bright"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="mt-5">
          {tab === "Timeline" && (
            <ul className="space-y-3 text-sm">
              <Tl when="Today" what="Invoice INV-1042 paid" by="Stripe" />
              <Tl when="Yesterday" what="Discovery call completed" by="Drayken H." />
              <Tl when="Mon" what="Lead converted to organization" by="Workflow rule" />
              <Tl when="Mon" what="Lead created from /contact form" by="Form submission" />
            </ul>
          )}
          {tab === "Projects" && (
            <ul className="space-y-3 text-sm">
              <Pj name="Website rebuild" status="In progress" pct={60} />
              <Pj name="CRM migration" status="Scheduled" pct={10} />
              <Pj name="AI Receptionist" status="Discovery" pct={20} />
            </ul>
          )}
          {tab === "Invoices" && (
            <ul className="space-y-3 text-sm">
              <Iv n="INV-1042" amt="$3,400" status="Paid" />
              <Iv n="INV-1041" amt="$3,400" status="Paid" />
              <Iv n="INV-1040" amt="$1,200" status="Paid" />
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

function DlRow({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <dt className="text-silver-dim">{k}</dt>
      <dd className="text-silver-bright">{v}</dd>
    </div>
  );
}
function Tl({ when, what, by }: { when: string; what: string; by: string }) {
  return (
    <li className="flex gap-3">
      <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-primary" />
      <div>
        <div className="text-silver-bright">{what}</div>
        <div className="text-xs text-silver-dim">{when} · {by}</div>
      </div>
    </li>
  );
}
function Pj({ name, status, pct }: { name: string; status: string; pct: number }) {
  return (
    <li className="rounded-lg border border-white/[0.06] bg-white/[0.015] p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="font-medium text-silver-bright">{name}</span>
        <span className="text-xs text-silver-dim">{status}</span>
      </div>
      <div className="mt-2 h-1 rounded-full bg-white/[0.06]">
        <div className="h-1 rounded-full bg-primary" style={{ width: `${pct}%` }} />
      </div>
    </li>
  );
}
function Iv({ n, amt, status }: { n: string; amt: string; status: string }) {
  return (
    <li className="flex items-center justify-between gap-3 rounded-lg border border-white/[0.06] bg-white/[0.015] px-3 py-2.5">
      <span className="text-silver-bright">{n}</span>
      <span className="text-silver-dim">{amt}</span>
      <span className="rounded-full bg-primary/15 px-2 py-0.5 text-xs text-primary">{status}</span>
    </li>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// DASHBOARD DEMO — animated KPIs
// ─────────────────────────────────────────────────────────────────────────────

function DashboardDemo() {
  const kpis = useMemo(
    () => [
      { label: "Pipeline", value: "$284k", delta: "+12% MoM", icon: TrendingUp, spark: [12, 15, 14, 18, 22, 20, 24] },
      { label: "Won this month", value: "$48k", delta: "+8% MoM", icon: CheckCircle2, spark: [4, 6, 5, 8, 9, 11, 12] },
      { label: "Active orgs", value: "37", delta: "+3 this week", icon: Building2, spark: [30, 31, 33, 34, 35, 36, 37] },
      { label: "Health watchlist", value: "4", delta: "−1 from last week", icon: Activity, spark: [8, 7, 6, 6, 5, 5, 4] },
    ],
    []
  );

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {kpis.map((k) => (
        <div key={k.label} className="rounded-xl border border-white/[0.07] bg-black/30 p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="text-xs uppercase tracking-[0.16em] text-silver-dim">{k.label}</div>
            <k.icon className="h-4 w-4 text-primary" />
          </div>
          <div className="mt-3 flex items-end justify-between gap-3">
            <div>
              <div className="font-display text-3xl font-semibold text-silver-bright">{k.value}</div>
              <div className="mt-1 text-xs text-primary">{k.delta}</div>
            </div>
            <Sparkline data={k.spark} />
          </div>
        </div>
      ))}
    </div>
  );
}

function Sparkline({ data }: { data: number[] }) {
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = Math.max(1, max - min);
  const w = 90, h = 32;
  const step = w / (data.length - 1);
  const points = data.map((d, i) => `${i * step},${h - ((d - min) / range) * h}`).join(" ");
  return (
    <svg width={w} height={h} className="overflow-visible">
      <polyline
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        points={points}
        className="text-primary"
      />
    </svg>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// SCHEDULING DEMO — pick a slot
// ─────────────────────────────────────────────────────────────────────────────

function SchedulingDemo() {
  const [picked, setPicked] = useState<string | null>(null);
  const slots = ["9:00 AM", "10:30 AM", "1:15 PM", "2:45 PM", "4:00 PM"];
  return (
    <div className="grid gap-5 md:grid-cols-[1fr_280px]">
      <div className="rounded-xl border border-white/10 bg-black/30 p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <div className="text-xs uppercase tracking-[0.16em] text-silver-dim">Wednesday · Aug 14</div>
            <div className="mt-1 text-sm text-silver-bright">Pick a slot to book</div>
          </div>
          <CalendarCheck2 className="h-5 w-5 text-primary" />
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {slots.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setPicked(s)}
              className={`rounded-lg border px-3 py-3 text-sm font-medium transition-all ${
                picked === s
                  ? "border-primary/40 bg-primary/10 text-silver-bright"
                  : "border-white/[0.08] bg-white/[0.02] text-silver hover:border-white/15"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>
      <aside className="rounded-xl border border-white/10 bg-black/30 p-5">
        <div className="text-xs uppercase tracking-[0.16em] text-primary/80">Booking summary</div>
        {picked ? (
          <div className="mt-4 space-y-3 text-sm">
            <Row label="Service" value="Discovery call · 30 min" />
            <Row label="When" value={`Wed Aug 14 · ${picked}`} />
            <Row label="Assigned" value="Round-robin → Drayken" />
            <Row label="Reminders" value="SMS 24h + 1h before" />
            <div className="mt-4 rounded-lg border border-primary/30 bg-primary/10 p-3 text-center text-xs font-semibold text-primary">
              Confirmed — added to your calendar
            </div>
          </div>
        ) : (
          <div className="mt-4 text-sm text-silver-dim">
            Routing, calendar sync, and reminder rules run the moment a slot is chosen.
          </div>
        )}
      </aside>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// GENERIC PROCESS DEMO — step-through walkthrough
// ─────────────────────────────────────────────────────────────────────────────

function ProcessDemo({ item }: { item: CapabilityDetail }) {
  const [step, setStep] = useState(0);
  const total = item.process.length;
  const current = item.process[step];

  return (
    <div className="grid gap-5 md:grid-cols-[260px_1fr]">
      <ol className="space-y-2">
        {item.process.map((p, i) => {
          const active = i === step;
          const done = i < step;
          return (
            <li key={p.step}>
              <button
                type="button"
                onClick={() => setStep(i)}
                className={`flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left text-sm transition-all ${
                  active
                    ? "border-primary/40 bg-primary/10 text-silver-bright"
                    : done
                    ? "border-white/[0.08] bg-white/[0.02] text-silver"
                    : "border-white/[0.06] bg-white/[0.015] text-silver-dim hover:text-silver"
                }`}
              >
                <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold ${
                  active ? "border-primary/40 bg-primary/15 text-primary" :
                  done ? "border-primary/30 bg-primary/10 text-primary" :
                  "border-white/10 bg-white/[0.02] text-silver-dim"
                }`}>
                  {done ? <CheckCircle2 className="h-3.5 w-3.5" /> : i + 1}
                </span>
                {p.step}
              </button>
            </li>
          );
        })}
      </ol>
      <div className="rounded-xl border border-white/10 bg-black/30 p-6">
        <div className="text-xs uppercase tracking-[0.16em] text-primary/80">Step {step + 1} of {total}</div>
        <div className="mt-2 font-display text-xl font-semibold text-silver-bright">{current.step}</div>
        <p className="mt-3 text-sm leading-relaxed text-silver">{current.detail}</p>
        <div className="mt-6 flex items-center justify-between">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="rounded-full border border-white/10 px-3 py-1.5 text-xs text-silver disabled:opacity-40"
          >
            Back
          </button>
          <button
            type="button"
            disabled={step === total - 1}
            onClick={() => setStep((s) => Math.min(total - 1, s + 1))}
            className="rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-[#08111c] disabled:opacity-40"
          >
            Next step
          </button>
        </div>
      </div>
    </div>
  );
}

// unused but keeps tree-shaker happy if we add icons later
export const _icons = { Bot, Phone, FolderOpen, Database, Workflow, Zap };
