import { createFileRoute, redirect, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  Bot,
  Loader2,
  Play,
  Radar,
  Save,
  Send,
  ShieldCheck,
  Sparkles,
  RotateCcw,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  getAutopilotState,
  saveAutopilotSettings,
  runAutopilotNow,
  resumeAutopilot,
} from "@/lib/admin-prospect-autopilot.functions";
import {
  AUTOPILOT_TOKENS,
  whenLabel,
  type AutopilotRun,
  type AutopilotSettings,
} from "@/lib/prospect-autopilot";
import { shortDate } from "@/lib/owner-console";
import { AutopilotHarvest } from "@/components/admin/AutopilotHarvest";

export const Route = createFileRoute("/_authenticated/admin/prospect-autopilot")({
  ssr: false,
  beforeLoad: async () => {
    const { data: isOwner } = await supabase.rpc("am_i_platform_owner");
    if (!isOwner) throw redirect({ to: "/admin" });
  },
  head: () => ({
    meta: [
      { title: "Prospect Autopilot — Apex Owner Console" },
      {
        name: "description",
        content:
          "Hands-off prospecting: Apex researches matching organizations, finds their contact details, detects what they're shopping for and sends the first outreach email for you.",
      },
      { property: "og:title", content: "Prospect Autopilot — Apex Owner Console" },
      {
        property: "og:description",
        content: "Automatic prospect research, enrichment, demand detection and first-touch outreach.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProspectAutopilotPage,
});

type State = {
  connections?: { source: boolean; inference: boolean; mail: boolean; schedulerCredential: boolean };
  settings: AutopilotSettings | null;
  runs: AutopilotRun[];
  lease: { paused: boolean; pause_reason: string | null; locked_until: string } | null;
  queuedOutreach: number;
  sentOutreach: number;
};

const numField =
  (set: (patch: Partial<AutopilotSettings>) => void, key: keyof AutopilotSettings) =>
  (event: React.ChangeEvent<HTMLInputElement>) =>
    set({ [key]: event.target.value === "" ? null : Number(event.target.value) } as Partial<AutopilotSettings>);

function ProspectAutopilotPage() {
  const load = useServerFn(getAutopilotState);
  const save = useServerFn(saveAutopilotSettings);
  const runNow = useServerFn(runAutopilotNow);
  const resume = useServerFn(resumeAutopilot);

  const [state, setState] = useState<State | null>(null);
  const [form, setForm] = useState<AutopilotSettings | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<"control" | "harvest">("control");

  const refresh = useCallback(async () => {
    try {
      const next = (await load({ data: {} } as any)) as unknown as State;
      setState(next);
      if (next.settings) setForm(next.settings);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }, [load]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const patch = (changes: Partial<AutopilotSettings>) =>
    setForm((current) => (current ? { ...current, ...changes } : current));

  const onSave = async () => {
    if (!form) return;
    setBusy("save");
    setError(null);
    setMessage(null);
    try {
      await save({ data: form as any });
      setMessage("Autopilot settings saved.");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(null);
    }
  };

  const onRun = async () => {
    setBusy("run");
    setError(null);
    setMessage(null);
    try {
      const result = (await runNow({ data: {} } as any)) as any;
      if (result.note || (result.ran && result.reason)) setError(result.note || result.reason);
      setMessage(
        result?.reason && !result?.ran
          ? result.reason
          : `Run complete — ${result.discovered} found, ${result.enriched} contacts filled in, ${result.signalsAdded} requests detected, ${result.outreachQueued} emails queued.`,
      );
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(null);
    }
  };

  const onResume = async () => {
    setBusy("resume");
    try {
      await resume({ data: {} } as any);
      await refresh();
    } finally {
      setBusy(null);
    }
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) =>
      patch({
        origin_lat: Math.round(pos.coords.latitude * 10000) / 10000,
        origin_lng: Math.round(pos.coords.longitude * 10000) / 10000,
      }),
    );
  };

  if (!form || !state) {
    return (
      <div className="flex items-center gap-2 p-10 text-silver-dim">
        {error ? <span role="alert">{error}</span> : <><Loader2 className="h-4 w-4 animate-spin" /> Loading autopilot…</>}
      </div>
    );
  }

  const set = patch;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-silver-bright">Prospect Autopilot</h1>
          <p className="max-w-2xl text-sm text-silver-dim">
            Every hour Apex researches new organizations that match your profile, finds their published contact
            details, works out what they're shopping for, writes a personal opener and queues it from your verified
            sending domain — no clicks required.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/admin/prospects" className="text-sm text-primary hover:underline">
            Prospect Finder →
          </Link>
          <Link to="/admin/workflows" className="text-sm text-primary hover:underline">
            Signal Workflows →
          </Link>
        </div>
      </div>

      {state.connections && <div className="rounded-xl border border-white/10 px-4 py-3 text-sm text-silver-dim">
        Collection: {state.connections.source ? "source configured" : "source not configured; AI required"} · Yui reasoning: {state.connections.inference ? "configured" : "not configured"} · Email: {state.connections.mail ? "configured" : "not configured"}.
        <p className="mt-1">These are connection settings. Run history shows what actually completed. Automatic outreach skips AI-only demand guesses.</p>
      </div>}
      {error && (
        <div className="rounded-xl border border-rose-400/40 bg-rose-400/10 px-4 py-3 text-sm text-rose-200">{error}</div>
      )}
      {message && (
        <div className="rounded-xl border border-emerald-400/40 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-200">
          {message}
        </div>
      )}
      {state.lease?.paused && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/40 bg-amber-400/10 px-4 py-3 text-sm text-amber-100">
          <span>Autopilot is paused: {state.lease.pause_reason ?? "a previous run failed"}.</span>
          <button
            onClick={onResume}
            disabled={busy === "resume"}
            className="inline-flex items-center gap-1 rounded-full border border-amber-300/50 px-3 py-1 text-xs hover:bg-amber-300/10"
          >
            <RotateCcw className="h-3 w-3" /> Resume
          </button>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {([
          { id: "control", label: "Controls & run history" },
          { id: "harvest", label: "Everything gathered" },
        ] as const).map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-full border px-4 py-1.5 text-sm transition ${
              tab === t.id
                ? "border-primary/50 bg-primary/10 text-silver-bright"
                : "border-white/10 text-silver-dim hover:text-silver-bright"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "harvest" && <AutopilotHarvest />}

      <div className={tab === "control" ? "grid gap-4 sm:grid-cols-2 lg:grid-cols-4" : "hidden"}>
        {[
          { label: "Autopilot", value: form.enabled ? "Enabled" : "Switched off", icon: Bot },
          { label: "Last run", value: whenLabel(state.settings?.last_run_at ?? null), icon: Radar },
          { label: "Outreach waiting to send", value: String(state.queuedOutreach), icon: Send },
          { label: "Outreach delivered", value: String(state.sentOutreach), icon: ShieldCheck },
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

      <div className={tab === "control" ? "rounded-2xl surface-card p-5 space-y-5" : "hidden"}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-lg text-silver-bright">What to look for</h2>
          <label className="inline-flex items-center gap-2 text-sm text-silver-dim">
            <input
              type="checkbox"
              checked={form.enabled}
              onChange={(e) => set({ enabled: e.target.checked })}
            />
            Autopilot enabled
          </label>
        </div>

        <label className="block space-y-1">
          <span className="text-xs uppercase tracking-widest text-silver-dim">Ideal organization</span>
          <textarea
            value={form.profile ?? ""}
            onChange={(e) => set({ profile: e.target.value })}
            rows={4}
            placeholder="Local trades, clinics, churches and contractors with 5-60 staff who still run phones, booking and follow-up by hand."
            className="w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none focus:border-primary/50"
          />
        </label>

        <div className="grid gap-3 md:grid-cols-3">
          <label className="block space-y-1">
            <span className="text-xs uppercase tracking-widest text-silver-dim">Niche to prioritize</span>
            <input
              value={form.niche ?? ""}
              onChange={(e) => set({ niche: e.target.value })}
              className="w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none focus:border-primary/50"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs uppercase tracking-widest text-silver-dim">Area</span>
            <input
              value={form.location ?? ""}
              onChange={(e) => set({ location: e.target.value })}
              placeholder="Springfield, MO"
              className="w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none focus:border-primary/50"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs uppercase tracking-widest text-silver-dim">Radius (miles)</span>
            <input
              type="number"
              value={form.radius_miles ?? 50}
              onChange={numField(set, "radius_miles")}
              className="w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none focus:border-primary/50"
            />
          </label>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          <label className="block space-y-1">
            <span className="text-xs uppercase tracking-widest text-silver-dim">Origin latitude</span>
            <input
              type="number"
              value={form.origin_lat ?? ""}
              onChange={numField(set, "origin_lat")}
              className="w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none focus:border-primary/50"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs uppercase tracking-widest text-silver-dim">Origin longitude</span>
            <input
              type="number"
              value={form.origin_lng ?? ""}
              onChange={numField(set, "origin_lng")}
              className="w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none focus:border-primary/50"
            />
          </label>
          <div className="flex items-end">
            <button
              onClick={useMyLocation}
              className="rounded-full border border-white/15 px-4 py-2 text-sm text-silver-bright hover:border-primary/50"
            >
              Use my location
            </button>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          <label className="block space-y-1">
            <span className="text-xs uppercase tracking-widest text-silver-dim">Companies per run</span>
            <input type="number" value={form.discover_count} onChange={numField(set, "discover_count")}
              className="w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none focus:border-primary/50" />
          </label>
          <label className="block space-y-1">
            <span className="text-xs uppercase tracking-widest text-silver-dim">Contacts to fill in per run</span>
            <input type="number" value={form.enrich_limit} onChange={numField(set, "enrich_limit")}
              className="w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none focus:border-primary/50" />
          </label>
          <label className="block space-y-1">
            <span className="text-xs uppercase tracking-widest text-silver-dim">Companies to scan for requests</span>
            <input type="number" value={form.scan_limit} onChange={numField(set, "scan_limit")}
              className="w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none focus:border-primary/50" />
          </label>
        </div>
      </div>

      <div className={tab === "control" ? "rounded-2xl surface-card p-5 space-y-5" : "hidden"}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-lg text-silver-bright">Automatic first contact</h2>
          <div className="flex flex-wrap items-center gap-4 text-sm text-silver-dim">
            <label className="inline-flex items-center gap-2">
              <input type="checkbox" checked={form.outreach_enabled} onChange={(e) => set({ outreach_enabled: e.target.checked })} />
              Send outreach
            </label>
            <label className="inline-flex items-center gap-2">
              <input type="checkbox" checked={form.personalize_with_ai} onChange={(e) => set({ personalize_with_ai: e.target.checked })} />
              <Sparkles className="h-3.5 w-3.5 text-primary" /> Let the AI write each email
            </label>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-4">
          <label className="block space-y-1">
            <span className="text-xs uppercase tracking-widest text-silver-dim">Min request confidence</span>
            <input type="number" value={form.min_confidence} onChange={numField(set, "min_confidence")}
              className="w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none focus:border-primary/50" />
          </label>
          <label className="block space-y-1">
            <span className="text-xs uppercase tracking-widest text-silver-dim">Min fit score</span>
            <input type="number" value={form.min_fit_score} onChange={numField(set, "min_fit_score")}
              className="w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none focus:border-primary/50" />
          </label>
          <label className="block space-y-1">
            <span className="text-xs uppercase tracking-widest text-silver-dim">Emails per run</span>
            <input type="number" value={form.max_outreach_per_run} onChange={numField(set, "max_outreach_per_run")}
              className="w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none focus:border-primary/50" />
          </label>
          <label className="block space-y-1">
            <span className="text-xs uppercase tracking-widest text-silver-dim">Daily cap</span>
            <input type="number" value={form.daily_outreach_cap} onChange={numField(set, "daily_outreach_cap")}
              className="w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none focus:border-primary/50" />
          </label>
        </div>

        <label className="block space-y-1">
          <span className="text-xs uppercase tracking-widest text-silver-dim">Subject</span>
          <input
            value={form.outreach_subject}
            onChange={(e) => set({ outreach_subject: e.target.value })}
            className="w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none focus:border-primary/50"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs uppercase tracking-widest text-silver-dim">
            Message (used as-is when the AI writer is off, and as the fallback when it is on)
          </span>
          <textarea
            value={form.outreach_body}
            onChange={(e) => set({ outreach_body: e.target.value })}
            rows={9}
            className="w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none focus:border-primary/50"
          />
        </label>
        <div className="flex flex-wrap items-center gap-2 text-xs text-silver-dim">
          Tokens:
          {AUTOPILOT_TOKENS.map((token) => (
            <code key={token} className="rounded border border-white/10 bg-white/[0.03] px-2 py-0.5 text-primary">
              {token}
            </code>
          ))}
        </div>
        <label className="block max-w-xs space-y-1">
          <span className="text-xs uppercase tracking-widest text-silver-dim">Hold each email for (hours)</span>
          <input type="number" value={form.send_delay_hours} onChange={numField(set, "send_delay_hours")}
            className="w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none focus:border-primary/50" />
        </label>

        <div className="flex flex-wrap gap-3 pt-1">
          <button
            onClick={onSave}
            disabled={busy === "save"}
            className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2 text-sm font-medium text-[#08111c] hover:bg-primary/90 disabled:opacity-60"
          >
            {busy === "save" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save settings
          </button>
          <button
            onClick={onRun}
            disabled={busy === "run"}
            className="inline-flex items-center gap-2 rounded-full border border-white/15 px-5 py-2 text-sm text-silver-bright hover:border-primary/50 disabled:opacity-60"
          >
            {busy === "run" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4 text-primary" />} Run a full cycle now
          </button>
        </div>
      </div>

      <div className={tab === "control" ? "rounded-2xl surface-card overflow-hidden" : "hidden"}>
        <div className="border-b border-white/[0.06] p-5">
          <h2 className="font-display text-lg text-silver-bright">Run history</h2>
          <p className="text-sm text-silver-dim">Each automatic cycle and what it produced.</p>
        </div>
        {state.runs.length === 0 ? (
          <div className="p-10 text-center text-silver-dim">No runs yet.</div>
        ) : (
          <div className="divide-y divide-white/[0.06]">
            {state.runs.map((run) => (
              <div key={run.id} className="flex flex-wrap items-center justify-between gap-3 p-5">
                <div className="min-w-0">
                  <div className="text-sm text-silver-bright">
                    {shortDate(run.started_at)} · {run.trigger_source === "manual" ? "Manual" : "Scheduled"}
                  </div>
                  <div className="text-xs text-silver-dim">
                    {run.discovered} found · {run.enriched} contacts filled · {run.signals_added} requests ·{" "}
                    {run.outreach_queued} emails queued · {run.skipped} skipped
                  </div>
                  {run.note && <div className="mt-1 text-xs text-amber-200">{run.note}</div>}
                  {run.error && <div className="mt-1 text-xs text-rose-300">{run.error}</div>}
                </div>
                <span
                  className={`rounded-full border px-2.5 py-1 text-xs ${
                    run.error
                      ? "border-rose-400/40 bg-rose-400/10 text-rose-200"
                      : run.ok
                        ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-200"
                        : "border-amber-400/40 bg-amber-400/10 text-amber-200"
                  }`}
                >
                  {run.error ? "Failed" : run.ok ? "Clean" : "Partial"}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
