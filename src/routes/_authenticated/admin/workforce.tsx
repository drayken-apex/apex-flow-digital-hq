import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Users, Mail, Phone, ExternalLink, Save, UserPlus } from "lucide-react";
import { InviteUserForm } from "@/components/admin/InviteUserForm";
import { AccountEmailControls } from "@/components/admin/AccountEmailControls";

export const Route = createFileRoute("/_authenticated/admin/workforce")({
  head: () => ({
    meta: [
      { title: "Workforce — Apex Admin" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: WorkforcePage,
});

type Status = "new" | "reviewing" | "interview" | "offered" | "hired" | "rejected";

type Application = {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  location: string | null;
  role_interest: string;
  experience_years: number | null;
  work_eligibility: string | null;
  earliest_start: string | null;
  desired_pay: string | null;
  resume_url: string | null;
  portfolio_url: string | null;
  linkedin_url: string | null;
  referral_source: string | null;
  cover_letter: string | null;
  status: Status;
  admin_notes: string | null;
  created_at: string;
};

const STATUSES: Status[] = ["new", "reviewing", "interview", "offered", "hired", "rejected"];
const STATUS_TONE: Record<Status, string> = {
  new: "bg-primary/15 text-primary",
  reviewing: "bg-amber-500/15 text-amber-300",
  interview: "bg-indigo-500/15 text-indigo-300",
  offered: "bg-emerald-500/15 text-emerald-300",
  hired: "bg-emerald-600/25 text-emerald-200",
  rejected: "bg-rose-500/15 text-rose-300",
};

const db = supabase as unknown as {
  from: (t: string) => {
    select: (c: string) => { order: (col: string, opts: { ascending: boolean }) => Promise<{ data: Application[] | null; error: unknown }> };
    update: (v: Partial<Application>) => { eq: (col: string, val: string) => Promise<{ error: unknown }> };
  };
};

function WorkforcePage() {
  const [apps, setApps] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filter, setFilter] = useState<Status | "all">("all");
  const [notesDraft, setNotesDraft] = useState<string>("");
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    const { data, error } = await db
      .from("job_applications")
      .select("*")
      .order("created_at", { ascending: false });
    if (!error && data) setApps(data);
    setLoading(false);
  };

  useEffect(() => { void load(); }, []);

  const filtered = useMemo(
    () => (filter === "all" ? apps : apps.filter((a) => a.status === filter)),
    [apps, filter],
  );
  const selected = apps.find((a) => a.id === selectedId) ?? null;

  useEffect(() => { setNotesDraft(selected?.admin_notes ?? ""); }, [selected?.id, selected?.admin_notes]);

  const setStatus = async (id: string, status: Status) => {
    setApps((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));
    await db.from("job_applications").update({ status }).eq("id", id);
  };

  const saveNotes = async () => {
    if (!selected) return;
    setSaving(true);
    await db.from("job_applications").update({ admin_notes: notesDraft }).eq("id", selected.id);
    setApps((prev) => prev.map((a) => (a.id === selected.id ? { ...a, admin_notes: notesDraft } : a)));
    setSaving(false);
  };

  const counts = useMemo(() => {
    const c: Record<Status | "all", number> = { all: apps.length, new: 0, reviewing: 0, interview: 0, offered: 0, hired: 0, rejected: 0 };
    for (const a of apps) c[a.status]++;
    return c;
  }, [apps]);

  return (
    <div className="space-y-8">
      <div>
        <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-silver-dim">
          <Users className="h-4 w-4 text-primary" /> Workforce
        </div>
        <h1 className="mt-2 font-display text-3xl font-semibold text-silver-bright">Applications</h1>
        <p className="mt-2 max-w-2xl text-sm text-silver-dim">
          Everyone who applies through /careers lands here. Move candidates through stages and keep private notes.
        </p>
      </div>

      <section className="rounded-2xl surface-card p-6 space-y-4">
        <div>
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-silver-dim">
            <UserPlus className="h-4 w-4 text-primary" /> Sign someone up
          </div>
          <h2 className="mt-2 font-display text-xl font-semibold text-silver-bright">Add a team member</h2>
          <p className="mt-1 max-w-2xl text-sm text-silver-dim">
            Pick the position you're hiring them into — CFO, operations manager, team member, or a custom title — and the
            access level that position should carry. They get an email to set their password.
          </p>
        </div>
        <InviteUserForm allowedRoles={["employee", "manager", "admin"]} defaultRole="employee" />
      </section>

      <section id="account-emails" className="rounded-2xl surface-card p-6 space-y-4">

        <div>
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-silver-dim">
            <Mail className="h-4 w-4 text-primary" /> Account emails
          </div>
          <h2 className="mt-2 font-display text-xl font-semibold text-silver-bright">Send a password setup email</h2>
          <p className="mt-1 max-w-2xl text-sm text-silver-dim">
            Send anyone an email to set or reset their password, or drop them back to the default temporary password.
          </p>
        </div>
        <AccountEmailControls />
      </section>

      <div className="flex flex-wrap gap-2">
        {(["all", ...STATUSES] as const).map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs transition-colors ${
              filter === s ? "bg-primary/20 text-primary" : "border border-white/10 text-silver-dim hover:text-silver-bright"
            }`}
          >
            <span className="capitalize">{s}</span>
            <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px] text-silver-bright">{counts[s]}</span>
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="rounded-2xl surface-card overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-sm text-silver-dim">Loading applications…</div>
          ) : filtered.length === 0 ? (
            <div className="p-8 text-center text-sm text-silver-dim">No applications yet.</div>
          ) : (
            <ul className="divide-y divide-white/[0.06]">
              {filtered.map((a) => (
                <li key={a.id}>
                  <button
                    onClick={() => setSelectedId(a.id)}
                    className={`w-full text-left px-5 py-4 transition-colors hover:bg-white/[0.03] ${selectedId === a.id ? "bg-white/[0.04]" : ""}`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="truncate font-semibold text-silver-bright">{a.full_name}</div>
                        <div className="mt-0.5 truncate text-xs text-silver-dim">
                          {a.role_interest} · {new Date(a.created_at).toLocaleDateString()}
                        </div>
                      </div>
                      <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] capitalize ${STATUS_TONE[a.status]}`}>{a.status}</span>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-2xl surface-card p-6">
          {!selected ? (
            <div className="text-sm text-silver-dim">Select an application to review the details.</div>
          ) : (
            <div className="space-y-5">
              <div>
                <div className="font-display text-xl text-silver-bright">{selected.full_name}</div>
                <div className="text-sm text-silver-dim">Applying for {selected.role_interest}</div>
              </div>

              <div className="flex flex-wrap gap-2">
                {STATUSES.map((s) => (
                  <button
                    key={s}
                    onClick={() => setStatus(selected.id, s)}
                    className={`rounded-full px-3 py-1 text-xs capitalize transition-colors ${
                      selected.status === s ? STATUS_TONE[s] : "border border-white/10 text-silver-dim hover:text-silver-bright"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>

              <div className="grid gap-2 text-sm">
                <a href={`mailto:${selected.email}`} className="inline-flex items-center gap-2 text-silver-bright hover:text-primary">
                  <Mail className="h-4 w-4" /> {selected.email}
                </a>
                {selected.phone && (
                  <a href={`tel:${selected.phone}`} className="inline-flex items-center gap-2 text-silver-bright hover:text-primary">
                    <Phone className="h-4 w-4" /> {selected.phone}
                  </a>
                )}
                {selected.location && <div className="text-silver-dim">📍 {selected.location}</div>}
              </div>

              <dl className="grid grid-cols-2 gap-3 text-sm">
                <Info label="Experience" value={selected.experience_years != null ? `${selected.experience_years} yrs` : "—"} />
                <Info label="Desired pay" value={selected.desired_pay ?? "—"} />
                <Info label="Eligibility" value={selected.work_eligibility ?? "—"} />
                <Info label="Earliest start" value={selected.earliest_start ?? "—"} />
                <Info label="Heard about us" value={selected.referral_source ?? "—"} full />
              </dl>

              <div className="flex flex-wrap gap-2">
                {selected.resume_url && <LinkChip href={selected.resume_url} label="Résumé" />}
                {selected.portfolio_url && <LinkChip href={selected.portfolio_url} label="Portfolio" />}
                {selected.linkedin_url && <LinkChip href={selected.linkedin_url} label="LinkedIn" />}
              </div>

              {selected.cover_letter && (
                <div>
                  <div className="mb-1 text-xs uppercase tracking-[0.14em] text-silver-dim">Cover letter</div>
                  <div className="max-h-64 overflow-auto whitespace-pre-wrap rounded-lg border border-white/[0.06] bg-white/[0.02] p-3 text-sm text-silver-bright">
                    {selected.cover_letter}
                  </div>
                </div>
              )}

              <div>
                <div className="mb-1 text-xs uppercase tracking-[0.14em] text-silver-dim">Private notes</div>
                <textarea
                  value={notesDraft}
                  onChange={(e) => setNotesDraft(e.target.value)}
                  rows={4}
                  className="w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright focus:border-primary/50 focus:outline-none"
                  placeholder="Impressions, next steps, questions to follow up…"
                />
                <div className="mt-2 flex justify-end">
                  <button
                    onClick={saveNotes}
                    disabled={saving}
                    className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground disabled:opacity-60"
                  >
                    <Save className="h-3.5 w-3.5" /> {saving ? "Saving…" : "Save notes"}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Info({ label, value, full }: { label: string; value: string; full?: boolean }) {
  return (
    <div className={full ? "col-span-2" : ""}>
      <dt className="text-xs uppercase tracking-[0.14em] text-silver-dim">{label}</dt>
      <dd className="mt-0.5 text-silver-bright">{value}</dd>
    </div>
  );
}

function LinkChip({ href, label }: { href: string; label: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer noopener"
      className="inline-flex items-center gap-1 rounded-full border border-white/10 px-3 py-1 text-xs text-silver-bright hover:border-primary/40 hover:text-primary"
    >
      {label} <ExternalLink className="h-3 w-3" />
    </a>
  );
}
