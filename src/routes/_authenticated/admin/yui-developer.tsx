// Yui Developer Console.
//
// This route is a client of the independent Apex Core API only. Every action —
// identity, project registry, repository reads, change records, commands, diffs,
// approval — is a call to Apex Core → Yui runtime → Yui Builder → authorized
// repository. No Lovable service is contacted at runtime.

import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { ApexCoreError, apexCore, coreToken, coreUrl, setCoreToken, setCoreUrl, type ConsoleSnapshot } from "@/lib/apex-core";
import {
  ActivityStream,
  ChangeList,
  ChangePanel,
  ConversationPanel,
  ExplorerPanel,
  HealthPanel,
  IndependencePanel,
  ProjectSelector,
  SurfacesPanel,
} from "@/components/yui-developer/panels";
import { Button, ErrorNote, Field, Mono, Panel, StatusPill } from "@/components/yui-developer/primitives";

export const Route = createFileRoute("/_authenticated/admin/yui-developer")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Yui Developer Console — Apex Flow Solutions" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: YuiDeveloperConsole,
});

const TABS = ["Build", "Change", "Files", "Activity", "System"] as const;
type Tab = (typeof TABS)[number];

function YuiDeveloperConsole() {
  const [tab, setTab] = useState<Tab>("Build");
  const [snapshot, setSnapshot] = useState<ConsoleSnapshot | null>(null);
  const [error, setError] = useState<{ title: string; detail: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [project, setProject] = useState<string | null>(null);
  const [changeKey, setChangeKey] = useState<string | null>(null);
  const [urlInput, setUrlInput] = useState(coreUrl() ?? "");
  const [tokenInput, setTokenInput] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const snap = await apexCore.snapshot();
      setSnapshot(snap);
      setError(null);
      setProject((prev) => prev ?? snap.projects[0]?.slug ?? null);
      setChangeKey((prev) => prev ?? snap.changes[0]?.change_key ?? null);
    } catch (e) {
      const err = e instanceof ApexCoreError ? e : null;
      setError({
        title: err?.message ?? (e instanceof Error ? e.message : String(e)),
        detail: err?.detail ?? "",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const isOwner = Boolean(snapshot?.identity.isOwner);
  const auth = snapshot?.identity.authorization;
  const viaSession = auth?.auth_source === "apex_session";
  const authLabel = !snapshot
    ? "authorization unknown"
    : isOwner
      ? viaSession
        ? "owner verified through Apex session"
        : "owner verified through bootstrap credential"
      : "owner authorization unavailable";
  const modifiedPaths = snapshot?.changes.find((c) => c.change_key === changeKey)?.files_changed ?? [];

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end gap-3">
        <div>
          <div className="text-[10px] uppercase tracking-[0.18em] text-silver-dim">Apex Core · Yui Runtime · Builder</div>
          <h1 className="font-display text-2xl font-semibold text-silver-bright">Yui Developer Console</h1>
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <StatusPill state={snapshot ? "OPERATIONAL" : loading ? "PENDING" : "FAILED"} label={snapshot ? "core connected" : loading ? "connecting" : "core unreachable"} />
          {snapshot ? <StatusPill state={isOwner ? "VERIFIED" : "PENDING"} label={authLabel} /> : null}
          <Button onClick={() => void load()}>Refresh</Button>
        </div>
      </header>

      <Panel
        title="Apex Core connection"
        subtitle={import.meta.env.DEV ? "Development backend override, stored in this browser." : "Production uses the backend configured for this deployment."}
      >
        <div className="flex flex-wrap items-end gap-3">
          <label className="min-w-64 flex-1">
            <div className="text-[10px] uppercase tracking-[0.16em] text-silver-dim">API address</div>
            <input
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="/api/core"
              disabled={!import.meta.env.DEV}
              className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-1.5 text-xs text-silver-bright outline-none"
            />
          </label>
          <label className={`min-w-64 flex-1 ${isOwner ? "opacity-60" : ""}`}>
            <div className="text-[10px] uppercase tracking-[0.16em] text-silver-dim">
              Bootstrap owner credential — emergency fallback only
            </div>
            <input
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              type="password"
              placeholder={coreToken() ? "token stored" : "paste token"}
              className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-1.5 text-xs text-silver-bright outline-none"
            />
          </label>
          <Button
            tone="primary"
            onClick={() => {
              setCoreUrl(urlInput);
              if (tokenInput.trim()) setCoreToken(tokenInput);
              setTokenInput("");
              void load();
            }}
          >
            Save and connect
          </Button>
        </div>
        {error ? (
          <div className="mt-3">
            <ErrorNote title={error.title} detail={error.detail} />
          </div>
        ) : null}
        {snapshot ? (
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Signed in as" value={snapshot.identity.user.email ?? snapshot.identity.user.id} />
            <Field
              label="Authorization"
              value={<StatusPill state={isOwner ? "VERIFIED" : "DENIED"} label={authLabel} />}
            />
            <Field label="Deployment" value={<StatusPill state={snapshot.deployment} />} />
            <Field label="Detail" value={auth?.detail ?? "—"} />
            <Field label="Developer tools available" value={String(snapshot.tools.length)} />
            <Field
              label="Verified by Apex Core"
              value={
                auth
                  ? `${viaSession ? "your Apex login" : "bootstrap credential"}${auth.role ? ` · ${auth.role}` : ""}`
                  : "unknown"
              }
            />
            <Field label="Approval permission" value={auth?.builder_approval ?? "denied"} />
          </div>
        ) : null}
      </Panel>

      <nav className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`rounded-lg border px-3 py-1.5 text-xs ${
              t === tab ? "border-primary/50 bg-primary/15 text-primary" : "border-white/15 text-silver-dim hover:text-silver-bright"
            }`}
          >
            {t}
          </button>
        ))}
        {changeKey ? <span className="ml-auto self-center text-xs text-silver-dim">focused: <Mono>{changeKey}</Mono></span> : null}
      </nav>

      {tab === "Build" ? (
        <div className="space-y-4">
          <ProjectSelector projects={snapshot?.projects ?? []} selected={project} onSelect={setProject} />
          <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <ConversationPanel
              projectSlug={project}
              changeRef={changeKey}
              onChangeDetected={(key) => {
                setChangeKey(key);
                void load();
              }}
            />
            <ChangeList changes={snapshot?.changes ?? []} selected={changeKey} onSelect={setChangeKey} />
          </div>
        </div>
      ) : null}

      {tab === "Change" ? <ChangePanel changeKey={changeKey} isOwner={isOwner} onRefresh={() => void load()} /> : null}

      {tab === "Files" ? <ExplorerPanel projectSlug={project} modifiedPaths={modifiedPaths} /> : null}

      {tab === "Activity" ? (
        <ActivityStream activity={snapshot?.activity ?? []} commandRuns={snapshot?.commandRuns ?? []} />
      ) : null}

      {tab === "System" ? (
        <div className="space-y-4">
          <HealthPanel health={snapshot?.health ?? { tier: "unknown", sovereign: false, services: [] }} />
          <IndependencePanel independence={snapshot?.independence ?? null} />
          <SurfacesPanel health={snapshot?.health ?? { tier: "unknown", sovereign: false, services: [] }} />
          <Panel title="Boundaries" subtitle="Deliberate limits of this console">
            <ul className="list-disc space-y-1 pl-5 text-sm text-silver-dim">
              <li>No free-form terminal. Only project-configured commands can run.</li>
              <li>No merge into the base branch, no deployment, no production database changes.</li>
              <li>No secret reading, no unrestricted filesystem access, no container control.</li>
              <li>Approval authorizes a change record; it does not release anything to production.</li>
              <li>
                Yui's reasoning provider is replaceable. If the configured inference provider is a hosted gateway, this
                console reports it as transitional rather than sovereign.
              </li>
            </ul>
          </Panel>
        </div>
      ) : null}
    </div>
  );
}
