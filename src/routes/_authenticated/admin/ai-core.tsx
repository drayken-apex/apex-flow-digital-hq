import { createFileRoute, redirect } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  Activity,
  Brain,
  Cpu,
  Loader2,
  Pin,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  deleteAiRuntime,
  loadAiCore,
  probeAiRuntime,
  saveAiPersonality,
  saveAiRuntime,
  writeAiMemory,
} from "@/lib/ai-core.functions";

export const Route = createFileRoute("/_authenticated/admin/ai-core")({
  ssr: false,
  beforeLoad: async () => {
    const { data: isOwner } = await supabase.rpc("am_i_platform_owner");
    if (!isOwner) throw redirect({ to: "/admin" });
  },
  head: () => ({
    meta: [
      { title: "Apex AI Core — Owner Console" },
      {
        name: "description",
        content: "Control Apex AI's personality, memory and the engines it runs on — hosted or your own local core.",
      },
      { property: "og:title", content: "Apex AI Core — Owner Console" },
      {
        property: "og:description",
        content: "Control Apex AI's personality, memory and the engines it runs on.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: AiCorePage,
});

type Personality = {
  assistant_name: string;
  traits: string[];
  directive: string | null;
  proactivity: number;
  depth: string;
  memory_enabled: boolean;
};

type Runtime = {
  id: string;
  label: string;
  kind: string;
  base_url: string | null;
  model: string;
  reasoning_model: string | null;
  api_key_secret_name: string | null;
  enabled: boolean;
  priority: number;
  health: string;
  health_detail: string | null;
  notes: string | null;
};

type Memory = {
  id: string;
  kind: string;
  subject: string;
  content: string;
  importance: number;
  pinned: boolean;
  source: string;
  updated_at: string;
};

type ActivityRow = {
  id: string;
  runtime_label: string | null;
  model: string | null;
  tool_name: string | null;
  mutates: boolean;
  ok: boolean;
  detail: string | null;
  created_at: string;
};

const DEPTHS = [
  { value: "fast", label: "Fast" },
  { value: "balanced", label: "Balanced" },
  { value: "deep", label: "Deep reasoning" },
];

const KINDS = [
  { value: "lovable_gateway", label: "Apex hosted intelligence" },
  { value: "local_openai", label: "Local Apex core (OpenAI-compatible)" },
  { value: "openai_compatible", label: "External OpenAI-compatible server" },
];

function AiCorePage() {
  const load = useServerFn(loadAiCore);
  const savePersona = useServerFn(saveAiPersonality);
  const saveRuntime = useServerFn(saveAiRuntime);
  const probe = useServerFn(probeAiRuntime);
  const removeRuntime = useServerFn(deleteAiRuntime);
  const memoryFn = useServerFn(writeAiMemory);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [persona, setPersona] = useState<Personality>({
    assistant_name: "Apex AI",
    traits: [],
    directive: "",
    proactivity: 60,
    depth: "balanced",
    memory_enabled: true,
  });
  const [traitText, setTraitText] = useState("");
  const [runtimes, setRuntimes] = useState<Runtime[]>([]);
  const [memory, setMemory] = useState<Memory[]>([]);
  const [activity, setActivity] = useState<ActivityRow[]>([]);
  const [newMemory, setNewMemory] = useState({ subject: "", content: "", pinned: false });
  const [draft, setDraft] = useState<Partial<Runtime> | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const data = (await load({ data: undefined })) as {
        personality: Personality | null;
        runtimes: Runtime[];
        memory: Memory[];
        activity: ActivityRow[];
      };
      if (data.personality) {
        setPersona({ ...data.personality, directive: data.personality.directive ?? "" });
        setTraitText((data.personality.traits ?? []).join(", "));
      }
      setRuntimes(data.runtimes ?? []);
      setMemory(data.memory ?? []);
      setActivity(data.activity ?? []);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load the AI core");
    }
    setLoading(false);
  }, [load]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const run = async (key: string, fn: () => Promise<unknown>, done: string) => {
    setBusy(key);
    setError(null);
    setNotice(null);
    try {
      await fn();
      setNotice(done);
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "That did not go through");
    }
    setBusy(null);
  };

  return (
    <div className="space-y-8">
      <header className="lux-plate rounded-2xl p-6">
        <p className="text-[11px] uppercase tracking-[0.32em] text-muted-foreground">Owner only</p>
        <h1 className="mt-2 flex items-center gap-3 text-3xl font-semibold tracking-tight">
          <Brain className="h-7 w-7 text-primary" aria-hidden />
          Apex AI Core
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          One mind across every conversation: how it carries itself, what it permanently remembers, and which engine
          answers — the hosted intelligence today, your own local core when you bring it online.
        </p>
      </header>

      {error ? (
        <p className="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p className="rounded-xl border border-primary/30 bg-primary/10 px-4 py-3 text-sm text-primary">{notice}</p>
      ) : null}

      {loading ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Loading the core…
        </p>
      ) : (
        <>
          {/* ---- Personality ---- */}
          <section className="lux-panel rounded-2xl p-6">
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              <Sparkles className="h-4 w-4 text-primary" aria-hidden /> Personality
            </h2>
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              <label className="text-sm">
                <span className="text-muted-foreground">Name</span>
                <input
                  className="lux-control mt-1 w-full rounded-lg px-3 py-2"
                  value={persona.assistant_name}
                  onChange={(e) => setPersona({ ...persona, assistant_name: e.target.value })}
                />
              </label>
              <label className="text-sm">
                <span className="text-muted-foreground">Traits (comma separated)</span>
                <input
                  className="lux-control mt-1 w-full rounded-lg px-3 py-2"
                  value={traitText}
                  onChange={(e) => setTraitText(e.target.value)}
                  placeholder="calm, curious, compassionate"
                />
              </label>
              <label className="text-sm md:col-span-2">
                <span className="text-muted-foreground">Standing directive</span>
                <textarea
                  className="lux-control mt-1 min-h-[110px] w-full rounded-lg px-3 py-2"
                  value={persona.directive ?? ""}
                  onChange={(e) => setPersona({ ...persona, directive: e.target.value })}
                />
              </label>
              <label className="text-sm">
                <span className="text-muted-foreground">Proactivity — {persona.proactivity}</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  className="mt-3 w-full"
                  value={persona.proactivity}
                  onChange={(e) => setPersona({ ...persona, proactivity: Number(e.target.value) })}
                />
              </label>
              <label className="text-sm">
                <span className="text-muted-foreground">Thinking depth</span>
                <select
                  className="lux-control mt-1 w-full rounded-lg px-3 py-2"
                  value={persona.depth}
                  onChange={(e) => setPersona({ ...persona, depth: e.target.value })}
                >
                  {DEPTHS.map((d) => (
                    <option key={d.value} value={d.value}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-3 text-sm md:col-span-2">
                <input
                  type="checkbox"
                  checked={persona.memory_enabled}
                  onChange={(e) => setPersona({ ...persona, memory_enabled: e.target.checked })}
                />
                <span>Keep long-term memory on — it remembers facts between conversations</span>
              </label>
            </div>
            <button
              type="button"
              className="lux-control mt-5 inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium"
              disabled={busy === "persona"}
              onClick={() =>
                run(
                  "persona",
                  () =>
                    savePersona({
                      data: {
                        assistantName: persona.assistant_name,
                        traits: traitText.split(",").map((t) => t.trim()).filter(Boolean),
                        directive: persona.directive,
                        proactivity: persona.proactivity,
                        depth: persona.depth,
                        memoryEnabled: persona.memory_enabled,
                      },
                    }),
                  "Personality saved.",
                )
              }
            >
              {busy === "persona" ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              ) : (
                <Save className="h-4 w-4" aria-hidden />
              )}
              Save personality
            </button>
          </section>

          {/* ---- Runtimes ---- */}
          <section className="lux-panel rounded-2xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-lg font-semibold">
                <Cpu className="h-4 w-4 text-primary" aria-hidden /> Runtimes
              </h2>
              <button
                type="button"
                className="lux-control inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm"
                onClick={() =>
                  setDraft({ label: "", kind: "local_openai", model: "apex-core", priority: 5, enabled: false })
                }
              >
                <Plus className="h-4 w-4" aria-hidden /> Add runtime
              </button>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              Lowest priority number wins. Apex AI falls through to the next enabled engine if one is unreachable.
            </p>

            <div className="mt-5 space-y-3">
              {runtimes.map((r) => (
                <article key={r.id} className="lux-well rounded-xl p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-medium">
                        {r.label}
                        {r.enabled ? null : (
                          <span className="ml-2 text-xs uppercase tracking-wider text-muted-foreground">off</span>
                        )}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {KINDS.find((k) => k.value === r.kind)?.label ?? r.kind} · priority {r.priority} · {r.model}
                        {r.reasoning_model ? ` / ${r.reasoning_model}` : ""}
                        {r.base_url ? ` · ${r.base_url}` : ""}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Health: {r.health}
                        {r.health_detail ? ` — ${r.health_detail}` : ""}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        className="lux-control rounded-lg px-3 py-1.5 text-xs"
                        disabled={busy === `probe-${r.id}`}
                        onClick={() => run(`probe-${r.id}`, () => probe({ data: { id: r.id } }), "Runtime checked.")}
                      >
                        {busy === `probe-${r.id}` ? "Checking…" : "Check health"}
                      </button>
                      <button
                        type="button"
                        className="lux-control rounded-lg px-3 py-1.5 text-xs"
                        onClick={() => setDraft(r)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="lux-control rounded-lg px-3 py-1.5 text-xs"
                        onClick={() =>
                          run(
                            `toggle-${r.id}`,
                            () =>
                              saveRuntime({
                                data: {
                                  id: r.id,
                                  label: r.label,
                                  kind: r.kind,
                                  baseUrl: r.base_url,
                                  model: r.model,
                                  reasoningModel: r.reasoning_model,
                                  apiKeySecretName: r.api_key_secret_name,
                                  enabled: !r.enabled,
                                  priority: r.priority,
                                  notes: r.notes,
                                },
                              }),
                            r.enabled ? "Runtime disabled." : "Runtime enabled.",
                          )
                        }
                      >
                        {r.enabled ? "Disable" : "Enable"}
                      </button>
                      <button
                        type="button"
                        className="lux-control rounded-lg px-3 py-1.5 text-xs text-destructive"
                        onClick={() => run(`del-${r.id}`, () => removeRuntime({ data: { id: r.id } }), "Runtime removed.")}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            {draft ? (
              <div className="lux-well mt-5 rounded-xl p-4">
                <h3 className="text-sm font-semibold">{draft.id ? "Edit runtime" : "New runtime"}</h3>
                <div className="mt-3 grid gap-3 md:grid-cols-2">
                  <input
                    className="lux-control rounded-lg px-3 py-2 text-sm"
                    placeholder="Label"
                    value={draft.label ?? ""}
                    onChange={(e) => setDraft({ ...draft, label: e.target.value })}
                  />
                  <select
                    className="lux-control rounded-lg px-3 py-2 text-sm"
                    value={draft.kind ?? "local_openai"}
                    onChange={(e) => setDraft({ ...draft, kind: e.target.value })}
                  >
                    {KINDS.map((k) => (
                      <option key={k.value} value={k.value}>
                        {k.label}
                      </option>
                    ))}
                  </select>
                  <input
                    className="lux-control rounded-lg px-3 py-2 text-sm"
                    placeholder="Model id"
                    value={draft.model ?? ""}
                    onChange={(e) => setDraft({ ...draft, model: e.target.value })}
                  />
                  <input
                    className="lux-control rounded-lg px-3 py-2 text-sm"
                    placeholder="Deep reasoning model (optional)"
                    value={draft.reasoning_model ?? ""}
                    onChange={(e) => setDraft({ ...draft, reasoning_model: e.target.value })}
                  />
                  <input
                    className="lux-control rounded-lg px-3 py-2 text-sm"
                    placeholder="Base URL, e.g. http://localhost:11434/v1"
                    value={draft.base_url ?? ""}
                    onChange={(e) => setDraft({ ...draft, base_url: e.target.value })}
                  />
                  <input
                    className="lux-control rounded-lg px-3 py-2 text-sm"
                    placeholder="API key secret name (optional)"
                    value={draft.api_key_secret_name ?? ""}
                    onChange={(e) => setDraft({ ...draft, api_key_secret_name: e.target.value })}
                  />
                  <input
                    className="lux-control rounded-lg px-3 py-2 text-sm"
                    type="number"
                    placeholder="Priority"
                    value={draft.priority ?? 100}
                    onChange={(e) => setDraft({ ...draft, priority: Number(e.target.value) })}
                  />
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={draft.enabled === true}
                      onChange={(e) => setDraft({ ...draft, enabled: e.target.checked })}
                    />
                    Enabled
                  </label>
                  <textarea
                    className="lux-control rounded-lg px-3 py-2 text-sm md:col-span-2"
                    placeholder="Notes"
                    value={draft.notes ?? ""}
                    onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
                  />
                </div>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    className="lux-control rounded-lg px-4 py-2 text-sm font-medium"
                    disabled={busy === "runtime"}
                    onClick={async () => {
                      await run(
                        "runtime",
                        () =>
                          saveRuntime({
                            data: {
                              id: draft.id ?? null,
                              label: draft.label ?? "",
                              kind: draft.kind ?? "local_openai",
                              baseUrl: draft.base_url ?? null,
                              model: draft.model ?? "",
                              reasoningModel: draft.reasoning_model ?? null,
                              apiKeySecretName: draft.api_key_secret_name ?? null,
                              enabled: draft.enabled === true,
                              priority: draft.priority ?? 100,
                              notes: draft.notes ?? null,
                            },
                          }),
                        "Runtime saved.",
                      );
                      setDraft(null);
                    }}
                  >
                    Save runtime
                  </button>
                  <button
                    type="button"
                    className="lux-control rounded-lg px-4 py-2 text-sm"
                    onClick={() => setDraft(null)}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : null}
          </section>

          {/* ---- Memory ---- */}
          <section className="lux-panel rounded-2xl p-6">
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              <Pin className="h-4 w-4 text-primary" aria-hidden /> Long-term memory
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              What Apex AI knows about you permanently. It writes here on its own; you can add, pin or delete anything.
            </p>
            <div className="mt-4 grid gap-3 md:grid-cols-[1fr_2fr_auto]">
              <input
                className="lux-control rounded-lg px-3 py-2 text-sm"
                placeholder="Subject"
                value={newMemory.subject}
                onChange={(e) => setNewMemory({ ...newMemory, subject: e.target.value })}
              />
              <input
                className="lux-control rounded-lg px-3 py-2 text-sm"
                placeholder="What it should always know"
                value={newMemory.content}
                onChange={(e) => setNewMemory({ ...newMemory, content: e.target.value })}
              />
              <button
                type="button"
                className="lux-control inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm"
                disabled={busy === "memory"}
                onClick={async () => {
                  await run(
                    "memory",
                    () =>
                      memoryFn({
                        data: {
                          action: "create",
                          kind: "instruction",
                          subject: newMemory.subject,
                          content: newMemory.content,
                          importance: 90,
                          pinned: true,
                        },
                      }),
                    "Memory stored.",
                  );
                  setNewMemory({ subject: "", content: "", pinned: false });
                }}
              >
                <Plus className="h-4 w-4" aria-hidden /> Remember
              </button>
            </div>

            <ul className="mt-5 space-y-2">
              {memory.map((m) => (
                <li key={m.id} className="lux-well flex flex-wrap items-start justify-between gap-3 rounded-xl p-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium">
                      {m.pinned ? <Pin className="mr-1 inline h-3 w-3 text-primary" aria-hidden /> : null}
                      {m.subject}
                      <span className="ml-2 text-[11px] uppercase tracking-wider text-muted-foreground">
                        {m.kind} · {m.importance} · {m.source}
                      </span>
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">{m.content}</p>
                  </div>
                  <button
                    type="button"
                    className="lux-control rounded-lg px-3 py-1.5 text-xs text-destructive"
                    onClick={() =>
                      run(`forget-${m.id}`, () => memoryFn({ data: { action: "delete", id: m.id } }), "Forgotten.")
                    }
                  >
                    Forget
                  </button>
                </li>
              ))}
              {memory.length === 0 ? (
                <li className="text-sm text-muted-foreground">Nothing stored yet — it will start remembering as you talk.</li>
              ) : null}
            </ul>
          </section>

          {/* ---- Activity ---- */}
          <section className="lux-panel rounded-2xl p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-lg font-semibold">
                <Activity className="h-4 w-4 text-primary" aria-hidden /> Recent AI activity
              </h2>
              <button
                type="button"
                className="lux-control inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs"
                onClick={() => void refresh()}
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden /> Refresh
              </button>
            </div>
            <ul className="mt-4 space-y-2 text-sm">
              {activity.map((a) => (
                <li key={a.id} className="lux-well rounded-lg px-3 py-2">
                  <span className={a.ok ? "text-foreground" : "text-destructive"}>
                    {a.tool_name?.replace(/_/g, " ") ?? "chat"}
                  </span>
                  <span className="ml-2 text-xs text-muted-foreground">
                    {a.runtime_label ?? "—"} · {a.model ?? "—"} · {new Date(a.created_at).toLocaleString()}
                    {a.mutates ? " · action" : ""}
                    {a.detail ? ` · ${a.detail}` : ""}
                  </span>
                </li>
              ))}
              {activity.length === 0 ? <li className="text-muted-foreground">No tool activity yet.</li> : null}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}
