import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, Save, Check, Calendar, Trophy, X, Building2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { StatusBadge, formatDate } from "./index";

export const Route = createFileRoute("/_authenticated/admin/leads/$id")({
  component: LeadDetail,
});

type Lead = {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  business_name: string | null;
  source: string;
  status: string;
  message: string | null;
  sms_consent: boolean;
  marketing_consent: boolean;
  referrer_path: string | null;
  user_agent: string | null;
  metadata: Record<string, unknown> | null;
  admin_notes: string | null;
  organization_id: string | null;
  created_at: string;
};

const STATUS_OPTIONS = ["new", "contacted", "qualified", "consultation_scheduled", "converted", "lost"];

function LeadDetail() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const [lead, setLead] = useState<Lead | null>(null);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);

  const load = async () => {
    const { data } = await supabase
      .from("leads")
      .select("id, full_name, email, phone, business_name, source, status, message, sms_consent, marketing_consent, referrer_path, user_agent, metadata, admin_notes, organization_id, created_at")
      .eq("id", id)
      .maybeSingle();
    if (data) {
      setLead(data as Lead);
      setNotes((data as Lead).admin_notes ?? "");
    }
  };

  useEffect(() => {
    load();
  }, [id]);

  const updateStatus = async (status: string) => {
    if (!lead) return;
    setLead({ ...lead, status });
    await supabase.from("leads").update({ status: status as never }).eq("id", id);
  };

  const saveNotes = async () => {
    setSaving(true);
    await supabase.from("leads").update({ admin_notes: notes }).eq("id", id);
    setSaving(false);
    setSavedAt(new Date().toLocaleTimeString());
  };

  const convert = async () => {
    if (!lead) return;
    if (lead.organization_id) {
      navigate({ to: "/admin/organizations/$id", params: { id: lead.organization_id } });
      return;
    }
    const { data, error } = await supabase.rpc("convert_lead_to_organization", {
      _lead_id: lead.id,
      _relationship_status: "discovery",
      _organization_type: "other",
    });
    if (!error && data) navigate({ to: "/admin/organizations/$id", params: { id: data as string } });
  };

  if (!lead) {
    return <div className="text-sm text-silver-dim">Loading lead…</div>;
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link to="/admin/leads" search={{ status: "all", source: "all", q: "" }} className="inline-flex items-center gap-2 text-sm text-silver-dim hover:text-silver-bright">
          <ArrowLeft className="h-4 w-4" /> Back to leads
        </Link>
        <StatusBadge status={lead.status} />
      </div>

      <header>
        <h1 className="font-display text-3xl font-semibold text-silver-bright">{lead.full_name}</h1>
        <p className="mt-1 text-sm text-silver-dim">
          {lead.email}{lead.phone ? ` · ${lead.phone}` : ""} · Received {formatDate(lead.created_at)}
        </p>
      </header>

      <div className="flex flex-wrap gap-2">
        <Action
          icon={Building2}
          label={lead.organization_id ? "Open organization" : "Convert to organization"}
          onClick={convert}
          active={!!lead.organization_id}
        />
        <Action icon={Check} label="Mark contacted" onClick={() => updateStatus("contacted")} active={lead.status === "contacted"} />
        <Action icon={Calendar} label="Consultation scheduled" onClick={() => updateStatus("consultation_scheduled")} active={lead.status === "consultation_scheduled"} />
        <Action icon={Trophy} label="Mark converted" onClick={() => updateStatus("converted")} active={lead.status === "converted"} />
        <Action icon={X} label="Mark lost" onClick={() => updateStatus("lost")} active={lead.status === "lost"} />
        <select
          value={lead.status}
          onChange={(e) => updateStatus(e.target.value)}
          className="rounded-full border border-white/10 bg-white/[0.02] px-4 py-2 text-sm text-silver-bright outline-none capitalize"
        >
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s} className="bg-[#0b0f14]">{s.replace(/_/g, " ")}</option>
          ))}
        </select>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <div className="space-y-6">
          <Card title="Submission">
            <Field label="Source" value={lead.source.replace(/_/g, " ")} />
            <Field label="Message" value={lead.message ?? "—"} multiline />
            <Field label="Referrer" value={lead.referrer_path ?? "—"} />
            <Field label="User agent" value={lead.user_agent ?? "—"} multiline mono />
            <Field
              label="Metadata"
              value={lead.metadata && Object.keys(lead.metadata).length ? JSON.stringify(lead.metadata, null, 2) : "—"}
              multiline
              mono
            />
          </Card>

          <Card title="Internal notes">
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={6}
              placeholder="Add admin context — call summaries, next steps, blockers…"
              className="w-full rounded-xl border border-white/10 bg-white/[0.02] p-3 text-sm text-silver-bright outline-none transition-colors focus:border-primary/50"
            />
            <div className="mt-3 flex items-center justify-between">
              <span className="text-xs text-silver-dim">{savedAt ? `Saved at ${savedAt}` : "Notes are admin-only."}</span>
              <button
                onClick={saveNotes}
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-[#08111c] hover:bg-primary/90 disabled:opacity-60"
              >
                <Save className="h-4 w-4" />
                {saving ? "Saving…" : "Save notes"}
              </button>
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Contact">
            <Field label="Email" value={lead.email} />
            <Field label="Phone" value={lead.phone ?? "—"} />
            <Field label="Organization" value={lead.business_name ?? "—"} />
          </Card>

          <Card title="Consent">
            <Field label="SMS consent" value={lead.sms_consent ? "Granted" : "Not granted"} />
            <Field label="Marketing consent" value={lead.marketing_consent ? "Granted" : "Not granted"} />
          </Card>
        </div>
      </div>
    </div>
  );
}

function Action({
  icon: Icon,
  label,
  onClick,
  active,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  onClick: () => void;
  active?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm transition-colors ${
        active ? "bg-primary/20 text-primary" : "border border-white/10 text-silver-dim hover:bg-white/[0.04] hover:text-silver-bright"
      }`}
    >
      <Icon className="h-4 w-4" /> {label}
    </button>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl surface-card p-6">
      <h2 className="mb-4 font-display text-base font-semibold text-silver-bright">{title}</h2>
      <div className="space-y-3">{children}</div>
    </div>
  );
}

function Field({ label, value, multiline, mono }: { label: string; value: string; multiline?: boolean; mono?: boolean }) {
  return (
    <div>
      <div className="text-xs uppercase tracking-wider text-silver-dim">{label}</div>
      {multiline ? (
        <pre className={`mt-1 whitespace-pre-wrap break-words text-sm text-silver-bright ${mono ? "font-mono text-xs" : ""}`}>{value}</pre>
      ) : (
        <div className="mt-1 text-sm text-silver-bright capitalize">{value}</div>
      )}
    </div>
  );
}
