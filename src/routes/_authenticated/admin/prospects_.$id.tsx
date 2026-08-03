import { createFileRoute, redirect, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  Building2,
  Globe2,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Save,
  Trash2,
  UserRound,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PROSPECT_STATUSES, PROSPECT_STATUS_LABEL, shortDate } from "@/lib/owner-console";
import { closeLikelihood, likelihoodTone } from "@/lib/prospect-likelihood";

export const Route = createFileRoute("/_authenticated/admin/prospects_/$id")({
  ssr: false,
  beforeLoad: async () => {
    const { data: isOwner } = await supabase.rpc("am_i_platform_owner");
    if (!isOwner) throw redirect({ to: "/admin" });
  },
  head: () => ({
    meta: [
      { title: "Prospect detail — Apex Owner Console" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: ProspectDetailPage,
});

const CALL_OPTIONS = [
  { value: "not_called", label: "Not called yet" },
  { value: "called", label: "Called" },
  { value: "accepted", label: "Accepted" },
  { value: "declined", label: "Declined" },
  { value: "no_answer", label: "No answer" },
  { value: "follow_up", label: "Follow up" },
];

type Row = Record<string, any>;

const FIELDS: Array<{ key: string; label: string; placeholder: string }> = [
  { key: "name", label: "Organization name", placeholder: "Legal or trading name" },
  { key: "website", label: "Website", placeholder: "https://example.com" },
  { key: "industry", label: "Industry", placeholder: "e.g. Construction" },
  { key: "niche", label: "Niche", placeholder: "e.g. Commercial roofing" },
  { key: "location", label: "City / area", placeholder: "e.g. Springfield, MO" },
  { key: "address", label: "Street address", placeholder: "Full mailing address" },
  { key: "company_size", label: "Size", placeholder: "e.g. 10-25 staff" },
  { key: "phone", label: "Main phone", placeholder: "(555) 555-5555" },
  { key: "contact_name", label: "Contact name", placeholder: "Who answers the phone" },
  { key: "contact_email", label: "Contact email", placeholder: "name@example.com" },
  { key: "owner_name", label: "Decision maker", placeholder: "Owner / executive name" },
  { key: "owner_title", label: "Their title", placeholder: "e.g. Operations Director" },
  { key: "owner_email", label: "Their email", placeholder: "owner@example.com" },
  { key: "owner_phone", label: "Their direct line", placeholder: "(555) 555-5555" },
];

function ProspectDetailPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const [row, setRow] = useState<Row | null>(null);
  const [draft, setDraft] = useState<Row>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error: err } = await (supabase.from("prospect_companies") as any)
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (err) setError(err.message);
    setRow(data ?? null);
    setDraft(data ?? {});
    setLoading(false);
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  const set = (key: string, value: string) => setDraft((d) => ({ ...d, [key]: value }));

  const save = async () => {
    setSaving(true);
    setError(null);
    setNotice(null);
    const patch: Row = {};
    for (const f of FIELDS) patch[f.key] = draft[f.key] === "" ? null : draft[f.key] ?? null;
    patch.status = draft.status ?? "new";
    patch.call_status = draft.call_status ?? "not_called";
    patch.call_notes = draft.call_notes === "" ? null : draft.call_notes ?? null;
    patch.notes = draft.notes === "" ? null : draft.notes ?? null;
    const { error: err } = await (supabase.from("prospect_companies") as any).update(patch).eq("id", id);
    if (err) setError(err.message);
    else {
      setNotice("Saved.");
      await load();
    }
    setSaving(false);
  };

  const remove = async () => {
    if (!window.confirm("Remove this organization from your prospect list?")) return;
    const { error: err } = await (supabase.from("prospect_companies") as any).delete().eq("id", id);
    if (err) return setError(err.message);
    navigate({ to: "/admin/prospects" });
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 rounded-2xl surface-card p-8 text-sm text-silver-dim">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading this organization…
      </div>
    );
  }

  if (!row) {
    return (
      <div className="rounded-2xl surface-card p-8">
        <h1 className="font-display text-lg font-semibold text-silver-bright">We can't find that organization.</h1>
        <p className="mt-2 text-sm text-silver-dim">It may have been removed during a duplicate cleanup.</p>
        <Link to="/admin/prospects" className="mt-4 inline-flex text-sm text-primary hover:underline">
          Back to Prospect Finder
        </Link>
      </div>
    );
  }

  const likely = closeLikelihood(draft as any);
  const managers: Array<Record<string, any>> = Array.isArray(row.managers) ? row.managers : [];

  return (
    <div className="space-y-4">
      <Link to="/admin/prospects" className="inline-flex items-center gap-1.5 text-xs text-silver-dim hover:text-primary">
        <ArrowLeft className="h-3.5 w-3.5" /> Prospect Finder
      </Link>

      <div className="rounded-2xl surface-card p-6 md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-primary" />
              <h1 className="font-display text-xl font-semibold text-silver-bright">{row.name}</h1>
            </div>
            <p className="mt-1 text-sm text-silver-dim">
              {[row.industry, row.location, row.company_size].filter(Boolean).join(" · ") || "No profile details yet"}
            </p>
            <div className="mt-3 flex flex-wrap gap-3 text-xs text-silver-dim">
              {row.website && (
                <a
                  href={row.website.startsWith("http") ? row.website : `https://${row.website}`}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex items-center gap-1.5 hover:text-primary"
                >
                  <Globe2 className="h-3.5 w-3.5" /> {row.website}
                </a>
              )}
              {row.phone && (
                <a href={`tel:${row.phone}`} className="inline-flex items-center gap-1.5 hover:text-primary">
                  <Phone className="h-3.5 w-3.5" /> {row.phone}
                </a>
              )}
              {row.contact_email && (
                <a href={`mailto:${row.contact_email}`} className="inline-flex items-center gap-1.5 hover:text-primary">
                  <Mail className="h-3.5 w-3.5" /> {row.contact_email}
                </a>
              )}
              {row.address && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5" /> {row.address}
                </span>
              )}
            </div>
          </div>
          <div className={`rounded-xl border px-4 py-3 text-center ${likelihoodTone(likely.percent)}`}>
            <div className="text-2xl font-semibold">{likely.percent}%</div>
            <div className="text-[11px] uppercase tracking-wider">Likely yes · {likely.label}</div>
          </div>
        </div>

        <ul className="mt-4 grid gap-1 text-xs text-silver-dim sm:grid-cols-2">
          {likely.reasons.map((r) => (
            <li key={r}>· {r}</li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-silver-dim/70">
          Last contacted {shortDate(row.last_contacted_at) || "never"} · added {shortDate(row.created_at) || "—"} ·
          source {row.source}
        </p>
      </div>

      <div className="rounded-2xl surface-card p-6 md:p-8">
        <h2 className="font-display text-base font-semibold text-silver-bright">Organization details</h2>
        <p className="mt-1 text-xs text-silver-dim">
          Anything research couldn't find publicly, you can fill in here. The likelihood estimate updates as you do.
        </p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {FIELDS.map((f) => (
            <label key={f.key} className="block">
              <span className="text-xs font-medium text-silver-dim">{f.label}</span>
              <input
                value={draft[f.key] ?? ""}
                onChange={(e) => set(f.key, e.target.value)}
                placeholder={f.placeholder}
                className="mt-1 w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright placeholder:text-silver-dim/60 focus:border-primary/60 focus:outline-none"
              />
            </label>
          ))}

          <label className="block">
            <span className="text-xs font-medium text-silver-dim">Pipeline status</span>
            <select
              value={draft.status ?? "new"}
              onChange={(e) => set("status", e.target.value)}
              className="mt-1 w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright focus:border-primary/60 focus:outline-none"
            >
              {PROSPECT_STATUSES.map((s: string) => (
                <option key={s} value={s} className="bg-[#0b1420]">
                  {PROSPECT_STATUS_LABEL[s] ?? s}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-xs font-medium text-silver-dim">Call outcome</span>
            <select
              value={draft.call_status ?? "not_called"}
              onChange={(e) => set("call_status", e.target.value)}
              className="mt-1 w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright focus:border-primary/60 focus:outline-none"
            >
              {CALL_OPTIONS.map((c) => (
                <option key={c.value} value={c.value} className="bg-[#0b1420]">
                  {c.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-xs font-medium text-silver-dim">Call notes</span>
            <textarea
              rows={4}
              value={draft.call_notes ?? ""}
              onChange={(e) => set("call_notes", e.target.value)}
              placeholder="What happened on the call, who to ask for next time…"
              className="mt-1 w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright placeholder:text-silver-dim/60 focus:border-primary/60 focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-silver-dim">Working notes</span>
            <textarea
              rows={4}
              value={draft.notes ?? ""}
              onChange={(e) => set("notes", e.target.value)}
              placeholder="Context, referrals, timing, budget signals…"
              className="mt-1 w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright placeholder:text-silver-dim/60 focus:border-primary/60 focus:outline-none"
            />
          </label>
        </div>

        {error && (
          <p className="mt-4 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            {error}
          </p>
        )}
        {notice && (
          <p className="mt-4 rounded-md border border-primary/30 bg-primary/10 px-3 py-2 text-xs text-primary">{notice}</p>
        )}

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={save}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save changes
          </button>
          <button
            type="button"
            onClick={remove}
            className="inline-flex items-center gap-2 rounded-full border border-white/10 px-5 py-2.5 text-sm text-silver-dim transition-colors hover:border-destructive/50 hover:text-destructive"
          >
            <Trash2 className="h-4 w-4" /> Remove
          </button>
        </div>
      </div>

      {managers.length > 0 && (
        <div className="rounded-2xl surface-card p-6 md:p-8">
          <h2 className="font-display text-base font-semibold text-silver-bright">Managers on record</h2>
          <ul className="mt-4 space-y-3">
            {managers.map((m, i) => (
              <li key={i} className="flex flex-wrap items-center gap-3 text-sm text-silver-dim">
                <UserRound className="h-4 w-4 text-primary" />
                <span className="text-silver-bright">{m.name || "Unnamed"}</span>
                {m.title && <span className="text-xs">{m.title}</span>}
                {m.email && <span className="text-xs">{m.email}</span>}
                {m.phone && <span className="text-xs">{m.phone}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
