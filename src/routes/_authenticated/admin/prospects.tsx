import { createFileRoute, redirect, Link } from "@tanstack/react-router";
import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Search, Crown, Send, Plus, Trash2, Building2, MapPin, Crosshair, Check, X, Phone, ChevronDown, ChevronRight, PhoneCall, Clock, Globe2, ClipboardList, Radar, FileSpreadsheet, FileText } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { findProspectCompanies, sendOutreachCampaign } from "@/lib/admin-prospects.functions";
import { enrichProspectContacts } from "@/lib/admin-prospect-enrichment.functions";
import { PROSPECT_STATUSES, PROSPECT_STATUS_LABEL, shortDate } from "@/lib/owner-console";
import { closeLikelihood, likelihoodTone } from "@/lib/prospect-likelihood";
import { scanProspectDemand } from "@/lib/admin-prospect-demand.functions";
import { SignalBriefPanel } from "@/components/admin/SignalBriefPanel";
import {
  DEMAND_SERVICES,
  DEMAND_SERVICE_LABEL,
  DEMAND_SERVICE_SHORT,
  DEMAND_STATUSES,
  signalTone,
  type DemandSignal,
} from "@/lib/demand-signals";
import { buildDemandExportRows, downloadDemandCsv, printDemandReport } from "@/lib/demand-export";
import { OutcomeLearningPanel } from "@/components/admin/OutcomeLearningPanel";
import { getProspectLearning } from "@/lib/admin-prospect-learning.functions";
import {
  EMPTY_LEARNING,
  OUTCOME_OPTIONS,
  OUTCOME_LABEL,
  outcomeTone,
  segmentAdjustment,
  type OutcomeLearning,
} from "@/lib/prospect-outcomes";


export const Route = createFileRoute("/_authenticated/admin/prospects")({
  ssr: false,
  beforeLoad: async () => {
    const { data: isOwner } = await supabase.rpc("am_i_platform_owner");
    if (!isOwner) throw redirect({ to: "/admin" });
  },
  head: () => ({
    meta: [
      { title: "Prospect Finder — Apex Owner Console" },
      { name: "description", content: "Find companies that fit your niche and send outreach from your verified domain." },
      { property: "og:title", content: "Prospect Finder — Apex Owner Console" },
      { property: "og:description", content: "Find companies that fit your niche and send outreach from your verified domain." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: ProspectsPage,
});

type Prospect = {
  id: string;
  name: string;
  website: string | null;
  industry: string | null;
  niche: string | null;
  location: string | null;
  company_size: string | null;
  contact_name: string | null;
  contact_email: string | null;
  fit_score: number | null;
  fit_reason: string | null;
  status: string;
  source: string;
  last_contacted_at: string | null;
  latitude: number | null;
  longitude: number | null;
  distance_miles: number | null;
  phone: string | null;
  address: string | null;
  owner_name: string | null;
  owner_title: string | null;
  owner_email: string | null;
  owner_phone: string | null;
  managers: Array<{ name?: string | null; title?: string | null; email?: string | null; phone?: string | null }> | null;
  call_status: string;
  called_at: string | null;
  call_notes: string | null;
  outcome: string | null;
  outcome_at: string | null;
  outcome_notes: string | null;
};

const CALL_OPTIONS = [
  { value: "called", label: "Called", icon: PhoneCall, tone: "border-sky-400/40 bg-sky-400/10 text-sky-200" },
  { value: "accepted", label: "Accepted", icon: Check, tone: "border-emerald-400/40 bg-emerald-400/10 text-emerald-200" },
  { value: "declined", label: "Declined", icon: X, tone: "border-rose-400/40 bg-rose-400/10 text-rose-200" },
  { value: "no_answer", label: "No answer", icon: Phone, tone: "border-amber-400/40 bg-amber-400/10 text-amber-200" },
  { value: "follow_up", label: "Follow up", icon: Clock, tone: "border-primary/40 bg-primary/10 text-primary" },
] as const;

const CALL_FILTERS = [
  { value: "all", label: "Any call state" },
  { value: "not_called", label: "Not called yet" },
  { value: "called", label: "Called" },
  { value: "accepted", label: "Accepted" },
  { value: "declined", label: "Declined" },
  { value: "no_answer", label: "No answer" },
  { value: "follow_up", label: "Follow up" },
];

/** Straight-line distance in miles between two coordinates. */
function milesBetween(aLat: number, aLng: number, bLat: number, bLng: number) {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const R = 3958.8;
  const dLat = toRad(bLat - aLat);
  const dLng = toRad(bLng - aLng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

function ProspectsPage() {
  const research = useServerFn(findProspectCompanies);
  const sendCampaign = useServerFn(sendOutreachCampaign);
  const enrichContacts = useServerFn(enrichProspectContacts);
  const scanDemand = useServerFn(scanProspectDemand);
  const loadLearningFn = useServerFn(getProspectLearning);

  const [rows, setRows] = useState<Prospect[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [callFilter, setCallFilter] = useState("all");
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const [searchForm, setSearchForm] = useState({ description: "", niche: "", location: "", count: 10 });
  const [searching, setSearching] = useState(false);

  const [origin, setOrigin] = useState<{ lat: number; lng: number } | null>(null);
  const [radiusMiles, setRadiusMiles] = useState(50);
  const [nearOnly, setNearOnly] = useState(false);
  const [locating, setLocating] = useState(false);
  const [sweeping, setSweeping] = useState(false);
  const [sweepNote, setSweepNote] = useState("");
  const [enriching, setEnriching] = useState(false);
  const [signals, setSignals] = useState<Record<string, DemandSignal[]>>({});
  const [signalFilter, setSignalFilter] = useState("all");
  const [scanning, setScanning] = useState(false);
  const [learning, setLearning] = useState<OutcomeLearning>(EMPTY_LEARNING);
  const [learningBusy, setLearningBusy] = useState(false);
  const [outcomeFilter, setOutcomeFilter] = useState("all");

  const [manual, setManual] = useState({ name: "", website: "", contact_email: "", location: "", niche: "" });

  const [campaign, setCampaign] = useState({ name: "", subject: "", body: "" });
  const [sending, setSending] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    const { data, error } = await (supabase.from("prospect_companies") as any)
      .select(
        "id, name, website, industry, niche, location, company_size, contact_name, contact_email, fit_score, fit_reason, status, source, last_contacted_at, latitude, longitude, distance_miles, phone, address, owner_name, owner_title, owner_email, owner_phone, managers, call_status, called_at, call_notes, outcome, outcome_at, outcome_notes",
      )
      .order("fit_score", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false });
    if (error) setMsg({ tone: "err", text: error.message });
    setRows((data ?? []) as Prospect[]);
    setLoading(false);
  }, []);

  const loadSignals = useCallback(async () => {
    const { data, error } = await (supabase.from("prospect_demand_signals") as any)
      .select("id, prospect_id, service, summary, evidence, source_url, confidence, status, detected_at, source")
      .order("detected_at", { ascending: false });
    if (error) {
      setMsg({ tone: "err", text: error.message });
      return;
    }
    const grouped: Record<string, DemandSignal[]> = {};
    for (const row of (data ?? []) as DemandSignal[]) {
      (grouped[row.prospect_id] ??= []).push(row);
    }
    setSignals(grouped);
  }, []);

  useEffect(() => {
    void refresh();
    void loadSignals();
  }, [refresh, loadSignals]);

  /** Asks the AI which of our services each company is shopping for right now. */
  const runDemandScan = async () => {
    setScanning(true);
    setMsg(null);
    try {
      const ids = [...selected];
      const result = await scanDemand({ data: { prospectIds: ids, limit: ids.length || 12 } });
      await loadSignals();
      setMsg({
        tone: result.added > 0 ? "ok" : "err",
        text:
          result.added > 0
            ? `Logged ${result.added} new request${result.added === 1 ? "" : "s"} across ${result.companies.length} ${result.companies.length === 1 ? "company" : "companies"}. Confirm before you pitch.`
            : `Scanned ${result.scanned} ${result.scanned === 1 ? "company" : "companies"} — no new requests beyond what is already tracked.`,
      });
    } catch (e) {
      setMsg({ tone: "err", text: e instanceof Error ? e.message : "Request scan failed" });
    } finally {
      setScanning(false);
    }
  };

  const addSignal = async (prospectId: string, service: string) => {
    const { data, error } = await (supabase.from("prospect_demand_signals") as any)
      .insert({ prospect_id: prospectId, service, source: "manual", status: "open" })
      .select("id, prospect_id, service, summary, evidence, source_url, confidence, status, detected_at, source")
      .single();
    if (error) {
      setMsg({ tone: "err", text: error.message });
      return;
    }
    setSignals((prev) => ({ ...prev, [prospectId]: [data as DemandSignal, ...(prev[prospectId] ?? [])] }));
  };

  const patchSignal = async (signal: DemandSignal, changes: Partial<DemandSignal>) => {
    setSignals((prev) => ({
      ...prev,
      [signal.prospect_id]: (prev[signal.prospect_id] ?? []).map((s) =>
        s.id === signal.id ? { ...s, ...changes } : s,
      ),
    }));
    const { error } = await (supabase.from("prospect_demand_signals") as any).update(changes).eq("id", signal.id);
    if (error) setMsg({ tone: "err", text: error.message });
  };

  const removeSignal = async (signal: DemandSignal) => {
    const { error } = await (supabase.from("prospect_demand_signals") as any).delete().eq("id", signal.id);
    if (error) {
      setMsg({ tone: "err", text: error.message });
      return;
    }
    setSignals((prev) => ({
      ...prev,
      [signal.prospect_id]: (prev[signal.prospect_id] ?? []).filter((s) => s.id !== signal.id),
    }));
  };

  const loadLearning = useCallback(async () => {
    setLearningBusy(true);
    try {
      const report = await loadLearningFn({});
      setLearning(report as OutcomeLearning);
    } catch {
      /* learning is a helper, never block the page on it */
    } finally {
      setLearningBusy(false);
    }
  }, [loadLearningFn]);

  useEffect(() => {
    void loadLearning();
  }, [loadLearning]);

  /** Records what actually happened after outreach and re-learns from it. */
  const labelOutcome = async (id: string, value: string) => {
    const current = rows.find((r) => r.id === id)?.outcome ?? null;
    if (current === value) {
      setRows((prev) => prev.map((r) => (r.id === id ? { ...r, outcome: null, outcome_at: null } : r)));
      await (supabase.from("prospect_outcomes") as any).delete().eq("prospect_id", id).eq("outcome", value);
      await (supabase.from("prospect_companies") as any).update({ outcome: null, outcome_at: null }).eq("id", id);
      void loadLearning();
      return;
    }
    setRows((prev) =>
      prev.map((r) => (r.id === id ? { ...r, outcome: value, outcome_at: new Date().toISOString() } : r)),
    );
    const { error } = await (supabase.from("prospect_outcomes") as any).insert({
      prospect_id: id,
      outcome: value,
      channel: "email",
    });
    if (error) {
      setMsg({ tone: "err", text: error.message });
      return;
    }
    setMsg({ tone: "ok", text: `Logged "${OUTCOME_LABEL[value] ?? value}" — selection and wording will learn from it.` });
    void loadLearning();
  };

  const withDistance = useMemo(
    () =>
      rows.map((r) => {
        const distance =
          origin && r.latitude != null && r.longitude != null
            ? milesBetween(origin.lat, origin.lng, r.latitude, r.longitude)
            : r.distance_miles;
        const nudge = segmentAdjustment(learning, {
          niche: r.niche,
          industry: r.industry,
          services: (signals[r.id] ?? []).map((s) => s.service),
        });
        return {
          ...r,
          distance,
          odds: closeLikelihood({
            ...r,
            distance,
            learningPoints: nudge.points,
            learningReasons: nudge.reasons,
          }),
        };
      }),
    [rows, origin, learning, signals],
  );

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    const list = withDistance.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (callFilter !== "all" && (r.call_status || "not_called") !== callFilter) return false;
      if (outcomeFilter !== "all") {
        if (outcomeFilter === "unlabeled" ? !!r.outcome : r.outcome !== outcomeFilter) return false;
      }
      if (signalFilter !== "all") {
        const list = signals[r.id] ?? [];
        const hit =
          signalFilter === "any"
            ? list.some((s) => s.status === "open" || s.status === "pitched")
            : list.some((s) => s.service === signalFilter);
        if (!hit) return false;
      }
      if (nearOnly && origin) {
        if (r.distance == null || r.distance > radiusMiles) return false;
      }
      if (!term) return true;
      return `${r.name} ${r.industry ?? ""} ${r.niche ?? ""} ${r.location ?? ""} ${r.contact_email ?? ""} ${r.phone ?? ""}`
        .toLowerCase()
        .includes(term);
    });
    if (origin && nearOnly) {
      list.sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity));
    } else {
      // Best odds first, so the calls most likely to land sit at the top.
      list.sort((a, b) => b.odds.percent - a.odds.percent);
    }
    return list;
  }, [withDistance, q, statusFilter, callFilter, outcomeFilter, signalFilter, signals, nearOnly, origin, radiusMiles]);

  // Export scope: selected companies when any are checked, else the current filtered view.
  const exportRows = useMemo(() => {
    const scope = selected.size > 0 ? filtered.filter((r) => selected.has(r.id)) : filtered;
    return buildDemandExportRows(scope, signals);
  }, [filtered, selected, signals]);

  const exportNote = () => {
    const parts: string[] = [];
    if (selected.size > 0) parts.push(`${selected.size} selected companies`);
    if (statusFilter !== "all") parts.push(`pipeline: ${PROSPECT_STATUS_LABEL[statusFilter] ?? statusFilter}`);
    if (signalFilter !== "all")
      parts.push(`asking for: ${signalFilter === "any" ? "any open request" : DEMAND_SERVICE_LABEL[signalFilter] ?? signalFilter}`);
    if (q.trim()) parts.push(`search: ${q.trim()}`);
    return parts.join(" · ");
  };

  const exportCsv = () => {
    if (exportRows.length === 0) {
      setMsg({ tone: "err", text: "No demand requests in the current view to export." });
      return;
    }
    downloadDemandCsv(exportRows);
    setMsg({ tone: "ok", text: `Exported ${exportRows.length} request${exportRows.length === 1 ? "" : "s"} to CSV.` });
  };

  const exportPdf = () => {
    if (exportRows.length === 0) {
      setMsg({ tone: "err", text: "No demand requests in the current view to export." });
      return;
    }
    const ok = printDemandReport(exportRows, exportNote());
    setMsg(
      ok
        ? { tone: "ok", text: "Report opened — choose “Save as PDF” in the print dialog." }
        : { tone: "err", text: "Allow pop-ups for this site to build the PDF report." },
    );
  };


  const missingContact = useMemo(
    () => rows.filter((r) => !r.phone && !r.contact_email).length,
    [rows],
  );


  const missingCoords = useMemo(
    () => rows.filter((r) => r.latitude == null || r.longitude == null).length,
    [rows],
  );

  const runContactEnrichment = async (prospectIds: string[] = []) => {
    setEnriching(true);
    setMsg(null);
    try {
      const result = await enrichContacts({ data: { prospectIds, limit: prospectIds.length || 100 } });
      await refresh();
      const siteNote =
        result.websitesFound > 0
          ? ` Found ${result.websitesFound} missing website${result.websitesFound === 1 ? "" : "s"} first.`
          : "";
      setMsg({
        tone: result.updated > 0 || result.websitesFound > 0 ? "ok" : "err",
        text:
          result.updated > 0
            ? `${siteNote.trim()} Checked ${result.checked} company websites and added ${result.emailsFound} email${result.emailsFound === 1 ? "" : "s"} and ${result.phonesFound} phone number${result.phonesFound === 1 ? "" : "s"}.`.trim()
            : result.checked > 0
              ? `Checked ${result.checked} company websites, but none published a new phone number or email address.${siteNote}`
              : `No companies with missing contact details are ready to check.${siteNote}`,
      });

      return result;
    } catch (error) {
      setMsg({ tone: "err", text: error instanceof Error ? error.message : "Website contact lookup failed" });
      return null;
    } finally {
      setEnriching(false);
    }
  };

  const useMyLocation = () => {
    if (!("geolocation" in navigator)) {
      setMsg({ tone: "err", text: "This browser can't share a location — type a geography instead." });
      return;
    }
    setLocating(true);
    setMsg(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setOrigin({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setNearOnly(true);
        setLocating(false);
        setMsg({ tone: "ok", text: `Using your current location — showing companies within ${radiusMiles} miles.` });
      },
      (err) => {
        setLocating(false);
        setMsg({
          tone: "err",
          text:
            err.code === err.PERMISSION_DENIED
              ? "Location access was blocked. Allow location for this site, or type a geography instead."
              : "Couldn't read your location — try again or type a geography instead.",
        });
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  };

  /**
   * Keeps asking for more organizations around your location until a pass stops
   * finding anyone new. Duplicates are dropped, so the list just keeps growing.
   */
  const autoSweep = async () => {
    if (!origin) {
      setMsg({ tone: "err", text: "Share your location first — tap “Use my location.”" });
      return;
    }
    const description =
      searchForm.description.trim().length >= 10
        ? searchForm.description
        : "Owner-operated organizations with staff, phones ringing all day, and manual back-office work that an AI operations platform would take over.";
    setSweeping(true);
    setMsg(null);
    let total = 0;
    let cleaned = 0;
    try {
      for (let pass = 1; pass <= 5; pass++) {
        setSweepNote(`Pass ${pass} of 5 — searching within ${radiusMiles} miles…`);
        const result = await research({
          data: {
            description,
            niche: searchForm.niche,
            location: searchForm.location,
            count: 25,
            originLat: origin.lat,
            originLng: origin.lng,
            radiusMiles,
          },
        });
        total += result.saved;
        cleaned += result.removedDuplicates;
        await refresh();
        if (result.saved === 0) break;
      }
      if (total > 0) {
        setSweepNote("Checking each company website for published phone numbers and email addresses…");
        await runContactEnrichment();
      }
      const dupeNote = cleaned > 0 ? ` Removed ${cleaned} duplicate ${cleaned === 1 ? "entry" : "entries"}.` : "";
      setMsg({
        tone: total > 0 ? "ok" : "err",
        text:
          total > 0
            ? `Saved ${total} organizations from this scan.${dupeNote} Confirm phone numbers and emails before you call or send.`
            : `No new organizations came back for that area — widen the range or change the description.${dupeNote}`,
      });

    } catch (e) {
      setMsg({ tone: "err", text: e instanceof Error ? e.message : "Auto search failed" });
    } finally {
      setSweepNote("");
      setSweeping(false);
    }
  };

  const setCall = (id: string, value: string) => {
    const current = rows.find((r) => r.id === id)?.call_status ?? "not_called";
    const next = current === value ? "not_called" : value;
    void patch(id, {
      call_status: next,
      called_at: next === "not_called" ? null : new Date().toISOString(),
    });
  };

  const toggleExpanded = (id: string) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const runResearch = async () => {
    setSearching(true);
    setMsg(null);
    try {
      const result = await research({
        data: {
          ...searchForm,
          originLat: origin?.lat,
          originLng: origin?.lng,
          radiusMiles: origin ? radiusMiles : undefined,
        },
      });
      await refresh();
      const dupeNote =
        result.removedDuplicates > 0
          ? ` Removed ${result.removedDuplicates} duplicate ${result.removedDuplicates === 1 ? "entry" : "entries"}.`
          : "";
      if (result.saved > 0) {
        setMsg({ tone: "ok", text: `Saved ${result.saved} organizations from this scan.${dupeNote}` });
        await runContactEnrichment();
      } else {
        setMsg({ tone: "err", text: `No new companies matched that search.${dupeNote}` });
      }

    } catch (e) {
      setMsg({ tone: "err", text: e instanceof Error ? e.message : "Research failed" });
    } finally {
      setSearching(false);
    }
  };

  const addManual = async () => {
    if (!manual.name.trim()) {
      setMsg({ tone: "err", text: "Add the company name" });
      return;
    }
    const { error } = await (supabase.from("prospect_companies") as any).insert({
      name: manual.name.trim(),
      website: manual.website.trim() || null,
      contact_email: manual.contact_email.trim().toLowerCase() || null,
      location: manual.location.trim() || null,
      niche: manual.niche.trim() || null,
      source: "manual",
    });
    if (error) {
      setMsg({ tone: "err", text: error.message });
      return;
    }
    setManual({ name: "", website: "", contact_email: "", location: "", niche: "" });
    void refresh();
  };

  const patch = async (id: string, changes: Partial<Prospect>) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...changes } : r)));
    const { error } = await (supabase.from("prospect_companies") as any).update(changes).eq("id", id);
    if (error) setMsg({ tone: "err", text: error.message });
  };

  const remove = async (id: string) => {
    const { error } = await (supabase.from("prospect_companies") as any).delete().eq("id", id);
    if (error) {
      setMsg({ tone: "err", text: error.message });
      return;
    }
    setRows((prev) => prev.filter((r) => r.id !== id));
    setSelected((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  };

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const selectableIds = filtered.filter((r) => r.contact_email).map((r) => r.id);

  const send = async () => {
    setSending(true);
    setMsg(null);
    try {
      const result = await sendCampaign({
        data: {
          name: campaign.name,
          subject: campaign.subject,
          body: campaign.body,
          prospectIds: [...selected],
        },
      });
      setMsg({
        tone: "ok",
        text: `Campaign queued — ${result.sent} sent, ${result.failed} skipped. Sending from notify.apexflowsolutions.org.`,
      });
      setSelected(new Set());
      void refresh();
    } catch (e) {
      setMsg({ tone: "err", text: e instanceof Error ? e.message : "Could not send that campaign" });
    } finally {
      setSending(false);
    }
  };

  const allSignals = useMemo(() => Object.values(signals).flat(), [signals]);

  // Brief the selected companies' open requests when a selection exists; otherwise
  // let the panel pull the newest open requests across the whole list.
  const briefTargets = useMemo(() => {
    if (selected.size === 0) return undefined;
    return allSignals
      .filter((s) => selected.has(s.prospect_id) && s.status === "open")
      .slice(0, 12)
      .map((s) => s.id);
  }, [allSignals, selected]);

  const inputClass =
    "rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-silver-bright placeholder:text-silver-dim focus:border-primary/40 focus:outline-none";

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-silver-dim">
          <Crown className="h-3.5 w-3.5 text-primary" /> Owner only
        </div>
        <h1 className="font-display text-2xl font-semibold text-silver-bright">Prospect Finder &amp; Outreach</h1>
        <p className="max-w-2xl text-sm text-silver-dim">
          Describe the kind of organization you want, build a list, then send one campaign from your verified
          sending domain so it lands in inboxes instead of spam.
        </p>
      </header>

      {msg && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm ${
            msg.tone === "ok"
              ? "border-primary/30 bg-primary/10 text-primary"
              : "border-red-500/30 bg-red-500/10 text-red-300"
          }`}
        >
          {msg.text}
        </div>
      )}

      <section className="rounded-2xl surface-card p-5">
        <h2 className="font-display text-lg font-semibold text-silver-bright">Find companies</h2>
        <p className="mt-1 text-sm text-silver-dim">
          Say who you're after in plain language. Results are research leads — confirm the contact address before
          you send.
        </p>
        <textarea
          value={searchForm.description}
          onChange={(e) => setSearchForm({ ...searchForm, description: e.target.value })}
          rows={3}
          placeholder="e.g. Family-owned HVAC and plumbing companies with 10-60 employees that still answer their own phones and have no online booking"
          className={`mt-3 w-full ${inputClass}`}
        />
        <div className="mt-3 grid gap-3 md:grid-cols-4">
          <input
            value={searchForm.niche}
            onChange={(e) => setSearchForm({ ...searchForm, niche: e.target.value })}
            placeholder="Niche label"
            className={inputClass}
          />
          <input
            value={searchForm.location}
            onChange={(e) => setSearchForm({ ...searchForm, location: e.target.value })}
            placeholder="Geography"
            className={inputClass}
          />
          <input
            type="number"
            min={1}
            max={25}
            value={searchForm.count}
            onChange={(e) => setSearchForm({ ...searchForm, count: Number(e.target.value) })}
            className={inputClass}
            aria-label="How many companies"
          />
          <button
            type="button"
            onClick={() => void runResearch()}
            disabled={searching}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-black disabled:opacity-60"
          >
            {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />} Build list
          </button>
        </div>

        <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.02] p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm text-silver-bright">
              <MapPin className="h-4 w-4 text-primary" /> Search near me
            </div>
            <button
              type="button"
              onClick={useMyLocation}
              disabled={locating}
              className="inline-flex items-center gap-2 rounded-full border border-primary/40 px-4 py-1.5 text-xs text-primary disabled:opacity-60"
            >
              {locating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Crosshair className="h-3.5 w-3.5" />}
              {origin ? "Update my location" : "Use my location"}
            </button>
            <button
              type="button"
              onClick={() => void autoSweep()}
              disabled={sweeping || !origin}
              className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-1.5 text-xs font-medium text-black disabled:opacity-50"
            >
              {sweeping ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />}
              Auto-build list near me
            </button>
            <button
              type="button"
              onClick={() => void runContactEnrichment()}
              disabled={enriching || rows.length === 0}
              className="inline-flex items-center gap-2 rounded-full border border-primary/40 px-4 py-1.5 text-xs text-primary disabled:opacity-50"
            >
              {enriching ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Globe2 className="h-3.5 w-3.5" />}
              Check company websites
            </button>
            <button
              type="button"
              onClick={() => void runDemandScan()}
              disabled={scanning || rows.length === 0}
              className="inline-flex items-center gap-2 rounded-full border border-primary/40 px-4 py-1.5 text-xs text-primary disabled:opacity-50"
            >
              {scanning ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Radar className="h-3.5 w-3.5" />}
              {selected.size > 0 ? `Scan ${selected.size} for requests` : "Scan for open requests"}
            </button>
            <button
              type="button"
              onClick={exportCsv}
              disabled={exportRows.length === 0}
              className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-1.5 text-xs text-silver-bright disabled:opacity-50"
              title="Download the demand requests in view as a spreadsheet"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              {`Export CSV${exportRows.length ? ` (${exportRows.length})` : ""}`}
            </button>
            <button
              type="button"
              onClick={exportPdf}
              disabled={exportRows.length === 0}
              className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-1.5 text-xs text-silver-bright disabled:opacity-50"
              title="Open a print-ready report you can save as PDF"
            >
              <FileText className="h-3.5 w-3.5" />
              Export PDF
            </button>
          </div>

          {sweepNote && <p className="mt-2 text-xs text-primary">{sweepNote}</p>}
          <div className="mt-3 flex flex-wrap items-center gap-4">
            <label className="flex min-w-[240px] flex-1 items-center gap-3">
              <span className="text-xs uppercase tracking-[0.14em] text-silver-dim">Range</span>
              <input
                type="range"
                min={5}
                max={500}
                step={5}
                value={radiusMiles}
                onChange={(e) => setRadiusMiles(Number(e.target.value))}
                className="flex-1 accent-[color:var(--primary,#c8a24a)]"
                aria-label="Search radius in miles"
              />
              <span className="w-20 text-sm text-silver-bright">{radiusMiles} mi</span>
            </label>
            <label className="flex items-center gap-2 text-xs text-silver-dim">
              <input
                type="checkbox"
                checked={nearOnly}
                onChange={(e) => setNearOnly(e.target.checked)}
                disabled={!origin}
              />
              Only show companies inside this range
            </label>
          </div>
          <p className="mt-2 text-xs text-silver-dim">
            {origin
              ? `Location set (${origin.lat.toFixed(3)}, ${origin.lng.toFixed(3)}). New searches only return organizations within ${radiusMiles} miles, nearest first.`
              : "Share your location to auto-list organizations within a set driving range and filter your existing list by distance."}
            {origin && missingCoords > 0
              ? ` ${missingCoords} older ${missingCoords === 1 ? "company has" : "companies have"} no coordinates yet — rerun a search to place them on the map.`
              : ""}
          </p>
          {missingContact > 0 && (
            <p className="mt-1 text-xs text-amber-200/80">
              {missingContact} {missingContact === 1 ? "organization has" : "organizations have"} no phone or email yet.
              Use “Check company websites” to scan their public home, contact, about, and team pages. Details that a
              company does not publish can still be added in the Phone and Email columns.
            </p>
          )}

        </div>
      </section>

      <section className="rounded-2xl surface-card p-5">
        <h2 className="font-display text-lg font-semibold text-silver-bright">Add one manually</h2>
        <div className="mt-3 grid gap-3 md:grid-cols-6">
          <input value={manual.name} onChange={(e) => setManual({ ...manual, name: e.target.value })} placeholder="Company" className={`${inputClass} md:col-span-2`} />
          <input value={manual.website} onChange={(e) => setManual({ ...manual, website: e.target.value })} placeholder="Website" className={inputClass} />
          <input value={manual.contact_email} onChange={(e) => setManual({ ...manual, contact_email: e.target.value })} placeholder="Email" className={inputClass} />
          <input value={manual.location} onChange={(e) => setManual({ ...manual, location: e.target.value })} placeholder="Location" className={inputClass} />
          <button
            type="button"
            onClick={() => void addManual()}
            className="inline-flex items-center justify-center gap-2 rounded-full border border-white/10 px-4 py-2 text-sm text-silver-bright hover:border-primary/40 hover:text-primary"
          >
            <Plus className="h-4 w-4" /> Add
          </button>
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-2">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 text-sm text-silver-bright focus:border-primary/40 focus:outline-none"
        >
          <option value="all" className="bg-[#0d1016]">All statuses</option>
          {PROSPECT_STATUSES.map((s) => (
            <option key={s.value} value={s.value} className="bg-[#0d1016]">
              {s.label}
            </option>
          ))}
        </select>
        <select
          value={callFilter}
          onChange={(e) => setCallFilter(e.target.value)}
          className="rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 text-sm text-silver-bright focus:border-primary/40 focus:outline-none"
          aria-label="Filter by call outcome"
        >
          {CALL_FILTERS.map((c) => (
            <option key={c.value} value={c.value} className="bg-[#0d1016]">
              {c.label}
            </option>
          ))}
        </select>
        <select
          value={outcomeFilter}
          onChange={(e) => setOutcomeFilter(e.target.value)}
          className="rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 text-sm text-silver-bright focus:border-primary/40 focus:outline-none"
          aria-label="Filter by labeled outreach outcome"
        >
          <option value="all" className="bg-[#0d1016]">Any outcome</option>
          <option value="unlabeled" className="bg-[#0d1016]">Not labeled yet</option>
          {OUTCOME_OPTIONS.map((o) => (
            <option key={o.value} value={o.value} className="bg-[#0d1016]">
              {o.label}
            </option>
          ))}
        </select>
        <select
          value={signalFilter}
          onChange={(e) => setSignalFilter(e.target.value)}
          className="rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 text-sm text-silver-bright focus:border-primary/40 focus:outline-none"
          aria-label="Filter by what they are asking for"
        >
          <option value="all" className="bg-[#0d1016]">Any request state</option>
          <option value="any" className="bg-[#0d1016]">Has an open request</option>
          {DEMAND_SERVICES.map((sv) => (
            <option key={sv.value} value={sv.value} className="bg-[#0d1016]">
              Asking for: {sv.label}
            </option>
          ))}
        </select>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-silver-dim" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search companies"
            className="w-72 rounded-full border border-white/10 bg-white/[0.03] py-2 pl-9 pr-4 text-sm text-silver-bright placeholder:text-silver-dim focus:border-primary/40 focus:outline-none"
          />
        </div>
        <button
          type="button"
          onClick={() => setSelected(new Set(selectableIds))}
          className="rounded-full border border-white/10 px-4 py-2 text-sm text-silver-dim hover:border-primary/40 hover:text-primary"
        >
          Select all with email ({selectableIds.length})
        </button>
        {selected.size > 0 && (
          <button
            type="button"
            onClick={() => setSelected(new Set())}
            className="rounded-full px-4 py-2 text-sm text-silver-dim hover:text-silver-bright"
          >
            Clear ({selected.size})
          </button>
        )}
      </div>

      <SignalBriefPanel
        signalIds={briefTargets}
        onSaveSummary={async (signalId, summary) => {
          const target = allSignals.find((s) => s.id === signalId);
          if (target) await patchSignal(target, { summary });
        }}
        onError={(text) => setMsg({ tone: "err", text })}
      />

      <OutcomeLearningPanel learning={learning} onRefresh={() => void loadLearning()} refreshing={learningBusy} />

      <div className="rounded-2xl surface-card">
        {loading ? (
          <div className="flex items-center gap-2 p-8 text-sm text-silver-dim">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading companies…
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-silver-dim">
            <Building2 className="mx-auto mb-2 h-5 w-5 text-primary" /> No companies on your list yet.
          </div>
        ) : (
          <div className="max-h-[72vh] overflow-auto rounded-2xl [scrollbar-color:oklch(0.62_0.215_252_/_0.6)_transparent] [scrollbar-width:thin]">
          <table className="w-full min-w-[1100px] text-left text-sm">
            <thead className="sticky top-0 z-10 border-b border-white/[0.06] bg-[#0a0d14]/95 text-xs uppercase tracking-wide text-silver-dim backdrop-blur">
              <tr>
                <th className="px-4 py-3"> </th>
                <th className="px-4 py-3">Company</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Distance</th>
                <th className="px-4 py-3">Call</th>
                <th className="px-4 py-3">Outcome</th>
                <th className="px-4 py-3">Likely yes</th>
                <th className="px-4 py-3">Fit</th>
                <th className="px-4 py-3">Asking for</th>

                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Last contacted</th>
                <th className="px-4 py-3"> </th>
              </tr>
            </thead>

            <tbody>
              {filtered.map((r) => (
                <Fragment key={r.id}>
                <tr className="border-b border-white/[0.04] last:border-0">
                  <td className="px-4 py-3">
                    <input
                      type="checkbox"
                      checked={selected.has(r.id)}
                      disabled={!r.contact_email}
                      onChange={() => toggle(r.id)}
                      aria-label={`Select ${r.name}`}
                    />
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleExpanded(r.id)}
                      className="flex items-center gap-1.5 text-left text-silver-bright hover:text-primary"
                      aria-expanded={expanded.has(r.id)}
                    >
                      {expanded.has(r.id) ? (
                        <ChevronDown className="h-3.5 w-3.5 text-primary" />
                      ) : (
                        <ChevronRight className="h-3.5 w-3.5 text-silver-dim" />
                      )}
                      {r.name}
                    </button>
                    <div className="text-xs text-silver-dim">
                      {[r.industry, r.location, r.company_size].filter(Boolean).join(" · ") || "—"}
                    </div>
                    {r.website && (
                      <a
                        href={r.website.startsWith("http") ? r.website : `https://${r.website}`}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="block text-xs text-silver-dim/70 underline decoration-white/20 underline-offset-2 hover:text-primary hover:decoration-primary/60"
                      >
                        {r.website.replace(/^https?:\/\//, "").replace(/\/$/, "")}
                      </a>
                    )}
                    <Link
                      to="/admin/prospects/$id"
                      params={{ id: r.id }}
                      className="mt-1 inline-flex text-xs font-semibold text-primary hover:underline"
                    >
                      Open full record
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <input
                      value={r.contact_email ?? ""}
                      onChange={(e) => void patch(r.id, { contact_email: e.target.value.trim().toLowerCase() || null })}
                      placeholder="Add email"
                      className="w-52 rounded-lg border border-white/10 bg-white/[0.03] px-2 py-1 text-xs text-silver-bright placeholder:text-silver-dim focus:border-primary/40 focus:outline-none"
                      aria-label={`Email for ${r.name}`}
                    />
                  </td>
                  <td className="px-4 py-3">
                    <input
                      value={r.phone ?? ""}
                      onChange={(e) => void patch(r.id, { phone: e.target.value || null })}
                      placeholder="Add phone"
                      className="w-36 rounded-lg border border-white/10 bg-white/[0.03] px-2 py-1 text-xs text-silver-bright placeholder:text-silver-dim focus:border-primary/40 focus:outline-none"
                      aria-label={`Phone for ${r.name}`}
                    />
                    {r.phone && (
                      <a
                        href={`tel:${r.phone.replace(/[^\d+]/g, "")}`}
                        className="mt-1 inline-flex items-center gap-1 text-[11px] text-primary"
                      >
                        <Phone className="h-3 w-3" /> Call
                      </a>
                    )}
                  </td>
                  <td className="px-4 py-3 text-silver-dim">
                    {r.distance != null ? `${Math.round(r.distance)} mi` : origin ? "—" : "Set location"}
                  </td>

                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {CALL_OPTIONS.map((c) => {
                        const active = (r.call_status || "not_called") === c.value;
                        const Icon = c.icon;
                        return (
                          <button
                            key={c.value}
                            type="button"
                            onClick={() => setCall(r.id, c.value)}
                            title={`${c.label}${active ? " — tap to clear" : ""}`}
                            aria-label={`${c.label} for ${r.name}`}
                            aria-pressed={active}
                            className={`rounded-full border p-1.5 transition-colors ${
                              active ? c.tone : "border-white/10 text-silver-dim hover:border-primary/30 hover:text-primary"
                            }`}
                          >
                            <Icon className="h-3.5 w-3.5" />
                          </button>
                        );
                      })}
                    </div>
                    {r.called_at && <div className="mt-1 text-[11px] text-silver-dim">{shortDate(r.called_at)}</div>}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex max-w-[190px] flex-wrap gap-1">
                      {OUTCOME_OPTIONS.map((o) => {
                        const active = r.outcome === o.value;
                        return (
                          <button
                            key={o.value}
                            type="button"
                            onClick={() => void labelOutcome(r.id, o.value)}
                            title={`${o.label} — ${o.help}${active ? " (tap to clear)" : ""}`}
                            aria-label={`Label ${o.label} for ${r.name}`}
                            aria-pressed={active}
                            className={`rounded-full border px-2 py-0.5 text-[11px] transition-colors ${
                              active ? o.tone : "border-white/10 text-silver-dim hover:border-primary/30 hover:text-primary"
                            }`}
                          >
                            {o.short}
                          </button>
                        );
                      })}
                    </div>
                    {r.outcome && (
                      <div className={`mt-1 inline-flex rounded-full border px-2 py-0.5 text-[11px] ${outcomeTone(r.outcome)}`}>
                        {OUTCOME_LABEL[r.outcome] ?? r.outcome}
                        {r.outcome_at ? ` · ${shortDate(r.outcome_at)}` : ""}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs ${likelihoodTone(r.odds.percent)}`}
                      title={`Estimated chance they say yes.\n${r.odds.reasons.join("\n")}`}
                    >
                      {r.odds.percent}% <span className="text-[11px] opacity-70">{r.odds.label}</span>
                    </span>
                  </td>
                  <td className="px-4 py-3 text-silver-dim" title={r.fit_reason ?? undefined}>
                    {r.fit_score != null ? `${r.fit_score}%` : "—"}
                  </td>
                  <td className="px-4 py-3">
                    {(signals[r.id] ?? []).length === 0 ? (
                      <button
                        type="button"
                        onClick={() => toggleExpanded(r.id)}
                        className="text-xs text-silver-dim hover:text-primary"
                      >
                        None tracked
                      </button>
                    ) : (
                      <div className="flex max-w-[220px] flex-wrap gap-1">
                        {(signals[r.id] ?? []).slice(0, 4).map((sg) => (
                          <span
                            key={sg.id}
                            className={`rounded-full border px-2 py-0.5 text-[11px] ${signalTone(sg.status)}`}
                            title={`${DEMAND_SERVICE_LABEL[sg.service] ?? sg.service}${sg.summary ? ` — ${sg.summary}` : ""}`}
                          >
                            {DEMAND_SERVICE_SHORT[sg.service] ?? sg.service}
                            {sg.confidence != null ? ` ${sg.confidence}%` : ""}
                          </span>
                        ))}
                        {(signals[r.id] ?? []).length > 4 && (
                          <span className="text-[11px] text-silver-dim">+{(signals[r.id] ?? []).length - 4}</span>
                        )}
                      </div>
                    )}
                  </td>

                  <td className="px-4 py-3">
                    <select
                      value={r.status}
                      onChange={(e) => void patch(r.id, { status: e.target.value })}
                      className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-silver-bright focus:border-primary/40 focus:outline-none"
                    >
                      {PROSPECT_STATUSES.map((s) => (
                        <option key={s.value} value={s.value} className="bg-[#0d1016]">
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3 text-silver-dim">{shortDate(r.last_contacted_at)}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => void remove(r.id)}
                      className="rounded-full p-2 text-silver-dim transition-colors hover:text-red-300"
                      aria-label={`Remove ${r.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
                {expanded.has(r.id) && (
                  <tr className="border-b border-white/[0.04] bg-white/[0.015]">
                    <td colSpan={13} className="px-6 py-4">
                      <div className="grid gap-4 md:grid-cols-3">
                        <div className="space-y-2">
                          <div className="text-xs uppercase tracking-[0.14em] text-silver-dim">Where they are</div>
                          <input
                            value={r.address ?? ""}
                            onChange={(e) => void patch(r.id, { address: e.target.value || null })}
                            placeholder="Street address"
                            className={`w-full ${inputClass}`}
                            aria-label={`Address for ${r.name}`}
                          />
                          <input
                            value={r.phone ?? ""}
                            onChange={(e) => void patch(r.id, { phone: e.target.value || null })}
                            placeholder="Main phone number"
                            className={`w-full ${inputClass}`}
                            aria-label={`Phone for ${r.name}`}
                          />
                          {r.phone && (
                            <a href={`tel:${r.phone.replace(/[^\d+]/g, "")}`} className="inline-flex items-center gap-1.5 text-xs text-primary">
                              <Phone className="h-3.5 w-3.5" /> Call {r.phone}
                            </a>
                          )}
                        </div>
                        <div className="space-y-2">
                          <div className="text-xs uppercase tracking-[0.14em] text-silver-dim">Owner</div>
                          <input
                            value={r.owner_name ?? ""}
                            onChange={(e) => void patch(r.id, { owner_name: e.target.value || null })}
                            placeholder="Owner name"
                            className={`w-full ${inputClass}`}
                            aria-label={`Owner name for ${r.name}`}
                          />
                          <input
                            value={r.owner_title ?? ""}
                            onChange={(e) => void patch(r.id, { owner_title: e.target.value || null })}
                            placeholder="Title (owner, CEO, founder)"
                            className={`w-full ${inputClass}`}
                            aria-label={`Owner title for ${r.name}`}
                          />
                          <input
                            value={r.owner_email ?? ""}
                            onChange={(e) => void patch(r.id, { owner_email: e.target.value.trim().toLowerCase() || null })}
                            placeholder="Owner email"
                            className={`w-full ${inputClass}`}
                            aria-label={`Owner email for ${r.name}`}
                          />
                          <input
                            value={r.owner_phone ?? ""}
                            onChange={(e) => void patch(r.id, { owner_phone: e.target.value || null })}
                            placeholder="Owner direct line"
                            className={`w-full ${inputClass}`}
                            aria-label={`Owner phone for ${r.name}`}
                          />
                        </div>
                        <div className="space-y-2">
                          <div className="text-xs uppercase tracking-[0.14em] text-silver-dim">Managers known</div>
                          {(r.managers ?? []).length === 0 ? (
                            <p className="text-xs text-silver-dim">
                              None found publicly yet — add them as you learn who runs each area.
                            </p>
                          ) : (
                            <ul className="space-y-1.5 text-sm">
                              {(r.managers ?? []).map((m, idx) => (
                                <li key={`${r.id}-mgr-${idx}`} className="rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2">
                                  <div className="text-silver-bright">
                                    {m?.name}
                                    {m?.title ? <span className="text-silver-dim"> · {m.title}</span> : null}
                                  </div>
                                  {(m?.email || m?.phone) && (
                                    <div className="text-xs text-silver-dim">
                                      {[m?.email, m?.phone].filter(Boolean).join(" · ")}
                                    </div>
                                  )}
                                </li>
                              ))}
                            </ul>
                          )}
                          <textarea
                            value={r.call_notes ?? ""}
                            onChange={(e) => void patch(r.id, { call_notes: e.target.value || null })}
                            rows={2}
                            placeholder="What happened on the call?"
                            className={`w-full ${inputClass}`}
                            aria-label={`Call notes for ${r.name}`}
                          />
                        </div>
                      </div>

                      <div className="mt-5 rounded-xl border border-white/[0.07] bg-white/[0.015] p-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-silver-dim">
                            <ClipboardList className="h-3.5 w-3.5 text-primary" /> What they're asking for
                          </div>
                          <select
                            value=""
                            onChange={(e) => {
                              if (e.target.value) void addSignal(r.id, e.target.value);
                            }}
                            aria-label={`Add a request for ${r.name}`}
                            className="rounded-full border border-primary/40 bg-white/[0.03] px-3 py-1.5 text-xs text-primary focus:outline-none"
                          >
                            <option value="" className="bg-[#0d1016]">+ Add a request they made</option>
                            {DEMAND_SERVICES.map((sv) => (
                              <option key={sv.value} value={sv.value} className="bg-[#0d1016]">
                                {sv.label}
                              </option>
                            ))}
                          </select>
                        </div>
                        {(signals[r.id] ?? []).length === 0 ? (
                          <p className="mt-2 text-xs text-silver-dim">
                            Nothing tracked yet. Log what they're shopping for — a phone or website update, CRM,
                            scheduling, emailing — or run “Scan for open requests” to have Apex suggest them.
                          </p>
                        ) : (
                          <ul className="mt-3 space-y-2">
                            {(signals[r.id] ?? []).map((sg) => (
                              <li key={sg.id} className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-3">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className={`rounded-full border px-2 py-0.5 text-[11px] ${signalTone(sg.status)}`}>
                                    {DEMAND_SERVICE_LABEL[sg.service] ?? sg.service}
                                  </span>
                                  <select
                                    value={sg.status}
                                    onChange={(e) => void patchSignal(sg, { status: e.target.value })}
                                    aria-label={`State of this request for ${r.name}`}
                                    className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[11px] text-silver-bright focus:border-primary/40 focus:outline-none"
                                  >
                                    {DEMAND_STATUSES.map((st) => (
                                      <option key={st.value} value={st.value} className="bg-[#0d1016]">
                                        {st.label}
                                      </option>
                                    ))}
                                  </select>
                                  <span className="text-[11px] text-silver-dim">
                                    {sg.confidence != null ? `${sg.confidence}% confidence · ` : ""}
                                    {sg.source === "ai_scan" ? "AI scan" : "Logged by you"} · {shortDate(sg.detected_at)}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => void removeSignal(sg)}
                                    aria-label="Remove this request"
                                    className="ml-auto rounded-full p-1.5 text-silver-dim hover:text-red-300"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                                <input
                                  value={sg.summary ?? ""}
                                  onChange={(e) =>
                                    setSignals((prev) => ({
                                      ...prev,
                                      [r.id]: (prev[r.id] ?? []).map((x) =>
                                        x.id === sg.id ? { ...x, summary: e.target.value } : x,
                                      ),
                                    }))
                                  }
                                  onBlur={(e) => void patchSignal(sg, { summary: e.target.value || null })}
                                  placeholder="What exactly are they asking for?"
                                  aria-label="Request summary"
                                  className={`mt-2 w-full ${inputClass}`}
                                />
                                <div className="mt-2 grid gap-2 md:grid-cols-2">
                                  <input
                                    value={sg.source_url ?? ""}
                                    onChange={(e) =>
                                      setSignals((prev) => ({
                                        ...prev,
                                        [r.id]: (prev[r.id] ?? []).map((x) =>
                                          x.id === sg.id ? { ...x, source_url: e.target.value } : x,
                                        ),
                                      }))
                                    }
                                    onBlur={(e) => void patchSignal(sg, { source_url: e.target.value || null })}
                                    placeholder="Where you saw it (post, listing, referral thread)"
                                    aria-label="Where the request was seen"
                                    className={`w-full ${inputClass}`}
                                  />
                                  <input
                                    value={sg.evidence ?? ""}
                                    onChange={(e) =>
                                      setSignals((prev) => ({
                                        ...prev,
                                        [r.id]: (prev[r.id] ?? []).map((x) =>
                                          x.id === sg.id ? { ...x, evidence: e.target.value } : x,
                                        ),
                                      }))
                                    }
                                    onBlur={(e) => void patchSignal(sg, { evidence: e.target.value || null })}
                                    placeholder="Why we believe they're looking"
                                    aria-label="Evidence for the request"
                                    className={`w-full ${inputClass}`}
                                  />
                                </div>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </td>
                  </tr>
                )}
                </Fragment>
              ))}
            </tbody>
          </table>
          </div>

        )}
      </div>

      <section className="rounded-2xl surface-card p-5">
        <h2 className="font-display text-lg font-semibold text-silver-bright">Send a campaign</h2>
        <p className="mt-1 text-sm text-silver-dim">
          {selected.size} company{selected.size === 1 ? "" : "ies"} selected. Each one gets its own email, greeted
          by name, from Drayken at your verified domain — no bulk “to everyone” header.
        </p>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <input
            value={campaign.name}
            onChange={(e) => setCampaign({ ...campaign, name: e.target.value })}
            placeholder="Campaign name (internal)"
            className={inputClass}
          />
          <input
            value={campaign.subject}
            onChange={(e) => setCampaign({ ...campaign, subject: e.target.value })}
            placeholder="Subject line"
            className={inputClass}
          />
        </div>
        <textarea
          value={campaign.body}
          onChange={(e) => setCampaign({ ...campaign, body: e.target.value })}
          rows={8}
          placeholder={"Write it like you'd say it. A greeting is added automatically for each company.\n\nBlank lines become paragraphs."}
          className={`mt-3 w-full ${inputClass}`}
        />
        <button
          type="button"
          onClick={() => void send()}
          disabled={sending || selected.size === 0}
          className="mt-3 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-black disabled:opacity-50"
        >
          {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          Send to {selected.size} selected
        </button>
        <p className="mt-2 text-xs text-silver-dim">
          Anyone who has bounced or asked to stop is skipped automatically. Status flips to
          “{PROSPECT_STATUS_LABEL["contacted"]}” once queued.
        </p>
      </section>
    </div>
  );
}
