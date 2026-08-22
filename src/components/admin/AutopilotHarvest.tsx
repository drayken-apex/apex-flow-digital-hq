import { useCallback, useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { Building2, Loader2, Mail, Radar, RefreshCw, Search } from "lucide-react";
import { getAutopilotHarvest } from "@/lib/admin-prospect-autopilot.functions";
import { shortDate } from "@/lib/owner-console";

type Company = {
  id: string;
  name: string;
  website: string | null;
  phone: string | null;
  contact_email: string | null;
  contact_name: string | null;
  owner_name: string | null;
  owner_title: string | null;
  owner_phone: string | null;
  owner_email: string | null;
  managers: unknown;
  location: string | null;
  address: string | null;
  niche: string | null;
  industry: string | null;
  company_size: string | null;
  distance_miles: number | null;
  fit_score: number | null;
  fit_reason: string | null;
  call_status: string;
  outcome: string | null;
  last_contacted_at: string | null;
  created_at: string;
  source: string;
  status: string;
};

type Signal = {
  id: string;
  prospect_id: string;
  service: string;
  summary: string | null;
  evidence: string | null;
  confidence: number | null;
  status: string;
  source: string;
  source_url: string | null;
  detected_at: string;
};

type EmailRow = {
  id: string;
  prospect_id: string;
  signal_id: string | null;
  to_email: string;
  subject: string;
  body: string;
  status: string;
  send_after: string;
  sent_at: string | null;
  error: string | null;
  created_at: string;
  prospect_companies: { name: string; website: string | null; phone: string | null; location: string | null } | null;
};

type Harvest = { emails: EmailRow[]; companies: Company[]; signals: Signal[] };

const chip = "rounded-full border px-2 py-0.5 text-[11px]";

function statusChip(status: string) {
  if (status === "sent") return `${chip} border-emerald-400/40 bg-emerald-400/10 text-emerald-200`;
  if (status === "failed") return `${chip} border-rose-400/40 bg-rose-400/10 text-rose-200`;
  return `${chip} border-amber-400/40 bg-amber-400/10 text-amber-100`;
}

function linkify(url: string | null) {
  if (!url) return null;
  const href = /^https?:\/\//i.test(url) ? url : `https://${url}`;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
      {url.replace(/^https?:\/\//i, "")}
    </a>
  );
}

/** Everything the autopilot gathered: researched companies, detected requests, and the outreach it wrote. */
export function AutopilotHarvest() {
  const load = useServerFn(getAutopilotHarvest);
  const [data, setData] = useState<Harvest | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setBusy(true);
    try {
      setData((await load({ data: {} } as any)) as unknown as Harvest);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }, [load]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const signalsByProspect = useMemo(() => {
    const map = new Map<string, Signal[]>();
    for (const s of data?.signals ?? []) {
      const list = map.get(s.prospect_id) ?? [];
      list.push(s);
      map.set(s.prospect_id, list);
    }
    return map;
  }, [data]);

  const emailsByProspect = useMemo(() => {
    const map = new Map<string, EmailRow[]>();
    for (const e of data?.emails ?? []) {
      const list = map.get(e.prospect_id) ?? [];
      list.push(e);
      map.set(e.prospect_id, list);
    }
    return map;
  }, [data]);

  const companies = useMemo(() => {
    const q = query.trim().toLowerCase();
    const rows = data?.companies ?? [];
    if (!q) return rows;
    return rows.filter((c) =>
      [c.name, c.niche, c.industry, c.location, c.contact_email, c.owner_name, c.website]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q)),
    );
  }, [data, query]);

  if (!data) {
    return (
      <div className="flex items-center gap-2 p-10 text-silver-dim">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading gathered information…
      </div>
    );
  }

  const emails = data.emails;

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-xl border border-rose-400/40 bg-rose-400/10 px-4 py-3 text-sm text-rose-200">{error}</div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Companies gathered", value: String(data.companies.length), icon: Building2 },
          { label: "Requests detected", value: String(data.signals.length), icon: Radar },
          { label: "Emails written", value: String(emails.length), icon: Mail },
          {
            label: "Already sent",
            value: String(emails.filter((e) => e.status === "sent").length),
            icon: Mail,
          },
        ].map((tile) => (
          <div key={tile.label} className="rounded-2xl surface-card p-5">
            <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-silver-dim">
              <tile.icon className="h-3.5 w-3.5 text-primary" />
              {tile.label}
            </div>
            <div className="mt-2 font-display text-xl text-silver-bright">{tile.value}</div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="relative flex-1 min-w-[240px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-silver-dim" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search gathered companies, niches, emails…"
            className="w-full rounded-full border border-white/10 bg-white/[0.02] pl-9 pr-4 py-2 text-sm text-silver-bright outline-none focus:border-primary/50"
          />
        </label>
        <button
          onClick={refresh}
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-sm text-silver-bright hover:border-primary/50 disabled:opacity-60"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4 text-primary" />} Refresh
        </button>
      </div>

      <div className="rounded-2xl surface-card overflow-hidden">
        <div className="border-b border-white/[0.06] p-5">
          <h3 className="font-display text-lg text-silver-bright">Companies it researched</h3>
          <p className="text-sm text-silver-dim">
            Contact details, fit reasoning, detected requests and the exact email that went out — open a row for the
            full record.
          </p>
        </div>
        {companies.length === 0 ? (
          <div className="p-10 text-center text-silver-dim">Nothing gathered yet — run a cycle to fill this in.</div>
        ) : (
          <div className="divide-y divide-white/[0.06]">
            {companies.map((c) => {
              const sigs = signalsByProspect.get(c.id) ?? [];
              const mails = emailsByProspect.get(c.id) ?? [];
              const expanded = open === c.id;
              return (
                <div key={c.id} className="p-5">
                  <button
                    onClick={() => setOpen(expanded ? null : c.id)}
                    className="flex w-full flex-wrap items-start justify-between gap-3 text-left"
                  >
                    <div className="min-w-0">
                      <div className="font-display text-sm text-silver-bright">{c.name}</div>
                      <div className="text-xs text-silver-dim">
                        {[c.niche || c.industry, c.location, c.phone].filter(Boolean).join(" · ") || "No details yet"}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {typeof c.fit_score === "number" && (
                        <span className={`${chip} border-primary/40 bg-primary/10 text-primary`}>
                          Fit {c.fit_score}
                        </span>
                      )}
                      {sigs.length > 0 && (
                        <span className={`${chip} border-white/15 text-silver-dim`}>{sigs.length} request(s)</span>
                      )}
                      {mails.length > 0 && <span className={statusChip(mails[0]!.status)}>{mails[0]!.status}</span>}
                      <span className="text-xs text-silver-dim">{shortDate(c.created_at)}</span>
                    </div>
                  </button>

                  {expanded && (
                    <div className="mt-4 space-y-4">
                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {[
                          ["Website", linkify(c.website)],
                          ["Phone", c.phone],
                          ["Inbox found", c.contact_email],
                          ["Contact", c.contact_name],
                          ["Owner", [c.owner_name, c.owner_title].filter(Boolean).join(" — ") || null],
                          ["Owner phone", c.owner_phone],
                          ["Owner email", c.owner_email],
                          ["Address", c.address],
                          ["Size", c.company_size],
                          [
                            "Distance",
                            typeof c.distance_miles === "number" ? `${Math.round(c.distance_miles)} mi` : null,
                          ],
                          ["Call status", c.call_status],
                          ["Outcome", c.outcome],
                          ["Last contacted", c.last_contacted_at ? shortDate(c.last_contacted_at) : null],
                          ["Source", c.source],
                        ].map(([label, value]) => (
                          <div key={String(label)} className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                            <div className="text-[10px] uppercase tracking-widest text-silver-dim">{label}</div>
                            <div className="mt-1 break-words text-sm text-silver-bright">{value ?? "—"}</div>
                          </div>
                        ))}
                      </div>

                      {c.fit_reason && (
                        <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                          <div className="text-[10px] uppercase tracking-widest text-silver-dim">Why they fit</div>
                          <p className="mt-1 text-sm text-silver-bright">{c.fit_reason}</p>
                        </div>
                      )}

                      {sigs.length > 0 && (
                        <div className="space-y-2">
                          <div className="text-[10px] uppercase tracking-widest text-silver-dim">What they're shopping for</div>
                          {sigs.map((s) => (
                            <div key={s.id} className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                              <div className="flex flex-wrap items-center gap-2 text-sm text-silver-bright">
                                {s.service}
                                <span className={`${chip} border-white/15 text-silver-dim`}>
                                  {s.confidence ?? 0}% confidence
                                </span>
                                <span className={`${chip} border-white/15 text-silver-dim`}>{s.status}</span>
                              </div>
                              {s.summary && <p className="mt-1 text-sm text-silver-dim">{s.summary}</p>}
                              {s.evidence && <p className="mt-1 text-xs text-silver-dim">Evidence: {s.evidence}</p>}
                              {s.source_url && <div className="mt-1 text-xs">{linkify(s.source_url)}</div>}
                            </div>
                          ))}
                        </div>
                      )}

                      {mails.length > 0 && (
                        <div className="space-y-2">
                          <div className="text-[10px] uppercase tracking-widest text-silver-dim">Outreach it wrote</div>
                          {mails.map((m) => (
                            <div key={m.id} className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className={statusChip(m.status)}>{m.status}</span>
                                <span className="text-sm text-silver-bright">{m.subject}</span>
                                <span className="text-xs text-silver-dim">to {m.to_email}</span>
                              </div>
                              <div className="mt-1 text-xs text-silver-dim">
                                {m.sent_at ? `Sent ${shortDate(m.sent_at)}` : `Scheduled ${shortDate(m.send_after)}`}
                              </div>
                              <pre className="mt-2 whitespace-pre-wrap break-words text-sm text-silver-dim">{m.body}</pre>
                              {m.error && <div className="mt-1 text-xs text-rose-300">{m.error}</div>}
                            </div>
                          ))}
                        </div>
                      )}

                      <Link
                        to="/admin/prospects/$id"
                        params={{ id: c.id }}
                        className="inline-block text-sm text-primary hover:underline"
                      >
                        Open full prospect record →
                      </Link>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="rounded-2xl surface-card overflow-hidden">
        <div className="border-b border-white/[0.06] p-5">
          <h3 className="font-display text-lg text-silver-bright">Emails the autopilot sent</h3>
          <p className="text-sm text-silver-dim">Newest first, including anything still waiting to go out.</p>
        </div>
        {emails.length === 0 ? (
          <div className="p-10 text-center text-silver-dim">No autopilot emails yet.</div>
        ) : (
          <div className="divide-y divide-white/[0.06]">
            {emails.map((m) => (
              <div key={m.id} className="flex flex-wrap items-start justify-between gap-3 p-5">
                <div className="min-w-0">
                  <div className="text-sm text-silver-bright">
                    {m.prospect_companies?.name ?? "Unknown company"} — {m.subject}
                  </div>
                  <div className="text-xs text-silver-dim">
                    {m.to_email} ·{" "}
                    {m.sent_at ? `sent ${shortDate(m.sent_at)}` : `scheduled ${shortDate(m.send_after)}`}
                  </div>
                  {m.error && <div className="mt-1 text-xs text-rose-300">{m.error}</div>}
                </div>
                <span className={statusChip(m.status)}>{m.status}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
