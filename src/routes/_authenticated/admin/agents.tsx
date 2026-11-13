import { createFileRoute, redirect } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import ReactMarkdown from "react-markdown";
import { supabase } from "@/integrations/supabase/client";
import { apexAiChat } from "@/lib/apex-ai.functions";
import { ownerAgents } from "@/lib/owner-agents";

export const Route = createFileRoute("/_authenticated/admin/agents")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.rpc("am_i_platform_owner");
    if (!data) throw redirect({ to: "/admin" });
  },
  component: OwnerAgents,
});

function OwnerAgents() {
  const ask = useServerFn(apexAiChat);
  const [agentId, select] = useState<string>(ownerAgents[0][0]);
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const agent = ownerAgents.find(([id]) => id === agentId) ?? ownerAgents[0];

  return (
    <section className="space-y-6">
      <h1 className="font-display text-3xl font-semibold">Owner Agents</h1>
      <form className="space-y-4 rounded-xl surface-card p-6" onSubmit={async (event) => {
        event.preventDefault();
        if (busy) return;
        const question = String(new FormData(event.currentTarget).get("mission") ?? "").trim();
        if (question.length < 2) return;
        setBusy(true);
        setError("");
        setResult("");
        try {
          const response = await ask({ data: { agentId, question } });
          setResult(response.answer);
        } catch {
          setError("Apex AI could not complete this mission. Check the runtime in Apex AI Core.");
        } finally {
          setBusy(false);
        }
      }}>
        <label className="block">Agent
          <select disabled={busy} className="mt-2 block w-full rounded border border-white/20 bg-background p-2" value={agentId} onChange={(event) => select(event.target.value)}>
            {ownerAgents.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>
        <p className="text-sm text-silver-dim">{agent[2]}</p>
        <label className="block">Mission
          <textarea name="mission" required minLength={2} maxLength={8000} rows={4} className="mt-2 block w-full rounded border border-white/20 bg-background p-3" />
        </label>
        <button type="submit" disabled={busy} className="rounded-lg bg-primary px-4 py-2 font-semibold text-primary-foreground disabled:opacity-50">
          {busy ? "Running…" : "Run agent"}
        </button>
      </form>
      {error && <p role="alert">{error}</p>}
      {result && <article aria-live="polite" className="space-y-3 rounded-xl surface-card p-6"><ReactMarkdown>{result}</ReactMarkdown></article>}
    </section>
  );
}
