// Agentic layer for Apex AI: real tools it can call against live platform data.
// Every call runs through the caller's own RLS-scoped Supabase client, so the
// assistant can never read or change anything the person could not do by hand.
// Read tools are always available. Action tools only run for owners/managers and
// only when the person explicitly turned on "let Apex act" for that message.

import {
  WEB_RESEARCH_DESCRIPTION,
  WEB_RESEARCH_PARAMETERS,
  webResearch,
} from "@/lib/web-research.server";

export type ToolRole = "owner" | "manager" | "employee" | "customer";

/**
 * Where a demand signal actually came from. Anything without hard public
 * evidence must never be described as a company asking Apex for work.
 */
function demandProvenance(r: Record<string, unknown>): string {
  const url = typeof r["source_url"] === "string" ? r["source_url"].trim() : "";
  const evidence = typeof r["evidence"] === "string" ? r["evidence"].trim() : "";
  const confidence = Number(r["confidence"] ?? 0);
  if (url && /rfp|request|hiring|seeking|looking for|quote|bid/i.test(evidence))
    return "DIRECT_PUBLIC_REQUEST";
  if (url) return "EXTERNAL_SIGNAL";
  if (evidence) return confidence >= 60 ? "INFERRED" : "GENERATED";
  return "UNKNOWN";
}

export type ToolSpec = {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
  /** Action tools mutate data and need role + explicit permission. */
  mutates?: boolean;
  run: (args: Record<string, unknown>, ctx: { supabase: any; userId: string }) => Promise<unknown>;
};

export type ToolActivity = {
  name: string;
  label: string;
  mutates: boolean;
  ok: boolean;
  /** JSON string of the arguments, kept serializable across the RPC boundary. */
  args: string;
  detail: string;
};

const str = (v: unknown, max = 200) =>
  typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null;
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
const limit = (v: unknown, fallback = 10) => Math.min(Math.max(num(v) ?? fallback, 1), 50);

const LEAD_STATUSES = ["new", "contacted", "qualified", "converted", "lost", "consultation_scheduled"];
const DEMAND_STATUSES = ["open", "pitched", "won", "lost", "ignored"];

const money = (cents: number) => `$${(cents / 100).toLocaleString("en-US", { maximumFractionDigits: 2 })}`;

function rows(res: { data: unknown; error: { message: string } | null }) {
  if (res.error) throw new Error(res.error.message);
  return (res.data ?? []) as Array<Record<string, unknown>>;
}

export const APEX_AI_TOOLS: ToolSpec[] = [
  {
    name: "pipeline_snapshot",
    description:
      "Live counts across the pipeline: leads by status, open demand requests, prospects not yet called, active projects, unpaid invoices. Use before answering anything about 'where do we stand'.",
    parameters: { type: "object", properties: {}, additionalProperties: false },
    run: async (_a, { supabase }) => {
      const [leads, signals, prospects, projects, invoices] = await Promise.all([
        supabase.from("leads").select("status"),
        supabase.from("prospect_demand_signals").select("status, confidence"),
        supabase.from("prospect_companies").select("call_status"),
        supabase.from("organization_projects").select("status"),
        supabase.from("invoices").select("status, total, amount_paid"),
      ]);
      const tally = (list: Array<Record<string, unknown>>, key: string) =>
        list.reduce<Record<string, number>>((acc, r) => {
          const k = String(r[key] ?? "unknown");
          acc[k] = (acc[k] ?? 0) + 1;
          return acc;
        }, {});
      const inv = rows(invoices);
      const outstanding = inv
        .filter((r) => r["status"] !== "paid" && r["status"] !== "void")
        .reduce((sum, r) => sum + (Number(r["total"] ?? 0) - Number(r["amount_paid"] ?? 0)), 0);
      const sig = rows(signals);
      return {
        leads_by_status: tally(rows(leads), "status"),
        demand_by_status: tally(sig, "status"),
        high_confidence_open: sig.filter(
          (r) => r["status"] === "open" && Number(r["confidence"] ?? 0) >= 70,
        ).length,
        prospects_by_call_status: tally(rows(prospects), "call_status"),
        projects_by_status: tally(rows(projects), "status"),
        invoices_by_status: tally(inv, "status"),
        outstanding_invoice_total: money(outstanding),
      };
    },
  },
  {
    name: "search_leads",
    description:
      "Find leads. Filter by status and/or a text query against name, business or email. Newest first.",
    parameters: {
      type: "object",
      properties: {
        status: { type: "string", enum: LEAD_STATUSES },
        query: { type: "string" },
        limit: { type: "number" },
      },
      additionalProperties: false,
    },
    run: async (a, { supabase }) => {
      let q = supabase
        .from("leads")
        .select("id, full_name, business_name, email, phone, status, source, created_at, message")
        .order("created_at", { ascending: false })
        .limit(limit(a["limit"]));
      const status = str(a["status"], 40);
      if (status && LEAD_STATUSES.includes(status)) q = q.eq("status", status);
      const text = str(a["query"], 80);
      if (text)
        q = q.or(
          `full_name.ilike.%${text}%,business_name.ilike.%${text}%,email.ilike.%${text}%`,
        );
      return rows(await q);
    },
  },
  {
    name: "web_research",
    description: WEB_RESEARCH_DESCRIPTION,
    parameters: WEB_RESEARCH_PARAMETERS as unknown as Record<string, unknown>,
    run: async (a) => webResearch(a as { query: string; focus?: string; max_results?: number }),
  },
  {
    name: "list_demand_requests",
    description:
      "Prospect demand/intent SIGNALS — inferred or generated indications that a company MIGHT want phone handling, a website, CRM, scheduling, email or automation. These are NOT customers asking Apex for anything. Only treat a signal as a real request when its provenance is DIRECT_PUBLIC_REQUEST with a source_url proving it. Filter by status, service or minimum confidence.",
    parameters: {
      type: "object",
      properties: {
        status: { type: "string", enum: DEMAND_STATUSES },
        service: { type: "string" },
        min_confidence: { type: "number" },
        limit: { type: "number" },
      },
      additionalProperties: false,
    },
    run: async (a, { supabase }) => {
      let q = supabase
        .from("prospect_demand_signals")
        .select(
          "id, prospect_id, service, summary, evidence, source_url, confidence, status, detected_at",
        )
        .order("confidence", { ascending: false })
        .limit(limit(a["limit"]));
      const status = str(a["status"], 40);
      if (status && DEMAND_STATUSES.includes(status)) q = q.eq("status", status);
      const service = str(a["service"], 60);
      if (service) q = q.eq("service", service);
      const min = num(a["min_confidence"]);
      if (min !== null) q = q.gte("confidence", min);
      const list = rows(await q);
      const ids = [...new Set(list.map((r) => r["prospect_id"]).filter(Boolean))];
      const names = new Map<string, string>();
      if (ids.length) {
        const companies = rows(
          await supabase.from("prospect_companies").select("id, name").in("id", ids),
        );
        for (const c of companies) names.set(String(c["id"]), String(c["name"]));
      }
      return list.map((r) => ({
        ...r,
        company: names.get(String(r["prospect_id"])) ?? null,
        provenance: demandProvenance(r),
        provenance_note:
          "Describe this as a demand SIGNAL unless provenance is DIRECT_PUBLIC_REQUEST.",
      }));
    },
  },
  {
    name: "search_prospects",
    description:
      "Prospect companies found by the finder, with contact details, fit score and call status. Filter by call status, niche, or a name/location query.",
    parameters: {
      type: "object",
      properties: {
        call_status: { type: "string" },
        niche: { type: "string" },
        query: { type: "string" },
        limit: { type: "number" },
      },
      additionalProperties: false,
    },
    run: async (a, { supabase }) => {
      let q = supabase
        .from("prospect_companies")
        .select(
          "id, name, industry, niche, location, phone, website, owner_name, owner_email, owner_phone, contact_email, fit_score, fit_reason, call_status, called_at, status",
        )
        .order("fit_score", { ascending: false, nullsFirst: false })
        .limit(limit(a["limit"]));
      const cs = str(a["call_status"], 40);
      if (cs) q = q.eq("call_status", cs);
      const niche = str(a["niche"], 60);
      if (niche) q = q.ilike("niche", `%${niche}%`);
      const text = str(a["query"], 80);
      if (text) q = q.or(`name.ilike.%${text}%,location.ilike.%${text}%,industry.ilike.%${text}%`);
      return rows(await q);
    },
  },
  {
    name: "list_projects",
    description: "Client projects with status, priority and dates.",
    parameters: {
      type: "object",
      properties: { status: { type: "string" }, limit: { type: "number" } },
      additionalProperties: false,
    },
    run: async (a, { supabase }) => {
      let q = supabase
        .from("organization_projects")
        .select("id, name, status, priority, project_type, start_date, target_date, created_at")
        .order("created_at", { ascending: false })
        .limit(limit(a["limit"]));
      const status = str(a["status"], 40);
      if (status) q = q.eq("status", status);
      return rows(await q);
    },
  },
  {
    name: "list_invoices",
    description: "Invoices with totals, amount paid and payment link status.",
    parameters: {
      type: "object",
      properties: { status: { type: "string" }, limit: { type: "number" } },
      additionalProperties: false,
    },
    run: async (a, { supabase }) => {
      let q = supabase
        .from("invoices")
        .select(
          "id, invoice_number, status, currency, subtotal, tax, total, amount_paid, due_date, issued_at, paid_at, payment_link_url",
        )
        .order("created_at", { ascending: false })
        .limit(limit(a["limit"]));
      const status = str(a["status"], 40);
      if (status) q = q.eq("status", status);
      return rows(await q).map((r) => ({
        ...r,
        total_display: money(Number(r["total"] ?? 0) * 100),
      }));
    },
  },
  {
    name: "revenue_summary",
    description:
      "Recorded revenue over the last N days (default 90), totalled and broken down by source.",
    parameters: {
      type: "object",
      properties: { days: { type: "number" } },
      additionalProperties: false,
    },
    run: async (a, { supabase }) => {
      const days = Math.min(Math.max(num(a["days"]) ?? 90, 1), 730);
      const since = new Date(Date.now() - days * 86400000).toISOString();
      const list = rows(
        await supabase
          .from("revenue_entries")
          .select("amount_cents, currency, source, status, occurred_at, customer_name, description")
          .gte("occurred_at", since)
          .order("occurred_at", { ascending: false })
          .limit(300),
      );
      const total = list.reduce((s, r) => s + Number(r["amount_cents"] ?? 0), 0);
      const bySource = list.reduce<Record<string, number>>((acc, r) => {
        const k = String(r["source"] ?? "other");
        acc[k] = (acc[k] ?? 0) + Number(r["amount_cents"] ?? 0);
        return acc;
      }, {});
      return {
        window_days: days,
        entries: list.length,
        total: money(total),
        by_source: Object.fromEntries(Object.entries(bySource).map(([k, v]) => [k, money(v)])),
        recent: list.slice(0, 10),
      };
    },
  },
  {
    name: "list_notifications",
    description: "Unread workspace notifications for the signed-in person.",
    parameters: {
      type: "object",
      properties: { limit: { type: "number" } },
      additionalProperties: false,
    },
    run: async (a, { supabase }) =>
      rows(
        await supabase
          .from("notifications")
          .select("id, type, title, body, read_at, created_at")
          .is("read_at", null)
          .order("created_at", { ascending: false })
          .limit(limit(a["limit"])),
      ),
  },

  // ---------- action tools ----------
  {
    name: "set_lead_status",
    description: "Move a lead to a new status. Use search_leads first to get the lead id.",
    mutates: true,
    parameters: {
      type: "object",
      properties: {
        lead_id: { type: "string" },
        status: { type: "string", enum: LEAD_STATUSES },
      },
      required: ["lead_id", "status"],
      additionalProperties: false,
    },
    run: async (a, { supabase }) => {
      const id = str(a["lead_id"], 60);
      const status = str(a["status"], 40);
      if (!id || !status || !LEAD_STATUSES.includes(status)) throw new Error("Bad lead update.");
      const { data, error } = await supabase
        .from("leads")
        .update({ status })
        .eq("id", id)
        .select("id, full_name, status")
        .maybeSingle();
      if (error) throw new Error(error.message);
      if (!data) throw new Error("Lead not found.");
      return data;
    },
  },
  {
    name: "set_demand_request_status",
    description:
      "Set the status of a demand request (open, pitched, won, lost, ignored). This also fires the routing workflows.",
    mutates: true,
    parameters: {
      type: "object",
      properties: {
        signal_id: { type: "string" },
        status: { type: "string", enum: DEMAND_STATUSES },
      },
      required: ["signal_id", "status"],
      additionalProperties: false,
    },
    run: async (a, { supabase }) => {
      const id = str(a["signal_id"], 60);
      const status = str(a["status"], 40);
      if (!id || !status || !DEMAND_STATUSES.includes(status)) throw new Error("Bad status update.");
      const { data, error } = await supabase
        .from("prospect_demand_signals")
        .update({ status })
        .eq("id", id)
        .select("id, service, status")
        .maybeSingle();
      if (error) throw new Error(error.message);
      if (!data) throw new Error("Demand request not found.");
      return data;
    },
  },
  {
    name: "log_prospect_call",
    description:
      "Record the outcome of a call to a prospect company: accepted, declined, called, or not_called, with optional notes.",
    mutates: true,
    parameters: {
      type: "object",
      properties: {
        prospect_id: { type: "string" },
        call_status: { type: "string", enum: ["not_called", "called", "accepted", "declined"] },
        notes: { type: "string" },
      },
      required: ["prospect_id", "call_status"],
      additionalProperties: false,
    },
    run: async (a, { supabase }) => {
      const id = str(a["prospect_id"], 60);
      const cs = str(a["call_status"], 40);
      if (!id || !cs) throw new Error("Bad call log.");
      const patch: Record<string, unknown> = { call_status: cs };
      const notes = str(a["notes"], 1200);
      if (notes) patch["call_notes"] = notes;
      if (cs !== "not_called") {
        patch["called_at"] = new Date().toISOString();
        patch["last_contacted_at"] = new Date().toISOString();
      }
      const { data, error } = await supabase
        .from("prospect_companies")
        .update(patch)
        .eq("id", id)
        .select("id, name, call_status")
        .maybeSingle();
      if (error) throw new Error(error.message);
      if (!data) throw new Error("Prospect not found.");
      return data;
    },
  },
  {
    name: "create_initiative",
    description:
      "Add an item to the owner's initiatives board (things Apex is tracking or planning).",
    mutates: true,
    parameters: {
      type: "object",
      properties: {
        title: { type: "string" },
        description: { type: "string" },
        category: { type: "string" },
        status: { type: "string" },
        target_date: { type: "string" },
      },
      required: ["title"],
      additionalProperties: false,
    },
    run: async (a, { supabase }) => {
      const title = str(a["title"], 160);
      if (!title) throw new Error("An initiative needs a title.");
      const { data, error } = await supabase
        .from("owner_initiatives")
        .insert({
          title,
          description: str(a["description"], 2000),
          category: str(a["category"], 60),
          status: str(a["status"], 40) ?? "idea",
          target_date: str(a["target_date"], 20),
        })
        .select("id, title, status")
        .single();
      if (error) throw new Error(error.message);
      return data;
    },
  },
  {
    name: "draft_site_update",
    description:
      "Write a site update as an AI draft. It lands unpublished in the owner approval queue and can never go live without the owner approving it.",
    mutates: true,
    parameters: {
      type: "object",
      properties: {
        title: { type: "string" },
        summary: { type: "string" },
        body: { type: "string" },
      },
      required: ["title", "body"],
      additionalProperties: false,
    },
    run: async (a, { supabase, userId }) => {
      const title = str(a["title"], 200);
      const body = str(a["body"], 20000);
      if (!title || !body) throw new Error("A draft needs a title and body.");
      const { data, error } = await supabase
        .from("site_updates")
        .insert({
          title,
          summary: str(a["summary"], 500),
          body,
          origin: "ai",
          review_status: "pending",
          published: false,
          author_id: userId,
        })
        .select("id, title, review_status")
        .single();
      if (error) throw new Error(error.message);
      return data;
    },
  },

  // ---- Memory tools. Apex AI owns its own long-term memory, so these are
  // always available: they only ever touch the signed-in person's own rows.
  {
    name: "remember",
    description:
      "Commit something to your permanent memory so you still know it in future conversations. Use for stable facts, preferences, decisions, people, projects, risks, and standing instructions ('always ...'). Do not store things you can look up live.",
    parameters: {
      type: "object",
      properties: {
        kind: {
          type: "string",
          enum: ["fact", "preference", "decision", "instruction", "person", "project", "risk"],
        },
        subject: { type: "string", description: "Short label, max 8 words." },
        content: { type: "string", description: "The detail worth keeping, max 40 words." },
        importance: { type: "number", description: "1-100." },
        pinned: { type: "boolean", description: "True only for standing instructions." },
      },
      required: ["subject", "content"],
      additionalProperties: false,
    },
    run: async (a, { supabase, userId }) => {
      const subject = str(a["subject"], 120);
      const content = str(a["content"], 500);
      if (!subject || !content) throw new Error("A memory needs a subject and content.");
      const { data, error } = await supabase
        .from("ai_memory")
        .insert({
          user_id: userId,
          kind: str(a["kind"], 40) ?? "fact",
          subject,
          content,
          importance: Math.min(Math.max(num(a["importance"]) ?? 60, 1), 100),
          pinned: a["pinned"] === true,
          source: "assistant",
        })
        .select("id, kind, subject, content, pinned")
        .single();
      if (error) throw new Error(error.message);
      return data;
    },
  },
  {
    name: "recall_memory",
    description:
      "Search your permanent memory by keyword. Use when the person refers to something from an earlier conversation and it is not already in your briefing.",
    parameters: {
      type: "object",
      properties: { query: { type: "string" }, limit: { type: "number" } },
      additionalProperties: false,
    },
    run: async (a, { supabase, userId }) => {
      const q = str(a["query"], 120);
      let builder = supabase
        .from("ai_memory")
        .select("id, kind, subject, content, importance, pinned, updated_at")
        .eq("user_id", userId);
      if (q) builder = builder.or(`subject.ilike.%${q}%,content.ilike.%${q}%`);
      return rows(
        await builder
          .order("pinned", { ascending: false })
          .order("importance", { ascending: false })
          .limit(limit(a["limit"], 15)),
      );
    },
  },
  {
    name: "update_memory",
    description:
      "Correct or replace something in your permanent memory when the person tells you it changed. Look up the id with recall_memory first.",
    parameters: {
      type: "object",
      properties: {
        id: { type: "string" },
        content: { type: "string" },
        importance: { type: "number" },
        pinned: { type: "boolean" },
      },
      required: ["id"],
      additionalProperties: false,
    },
    run: async (a, { supabase, userId }) => {
      const id = str(a["id"], 60);
      if (!id) throw new Error("Which memory?");
      const patch: Record<string, unknown> = {};
      const content = str(a["content"], 500);
      if (content) patch["content"] = content;
      if (num(a["importance"]) !== null) patch["importance"] = Math.min(Math.max(num(a["importance"])!, 1), 100);
      if (typeof a["pinned"] === "boolean") patch["pinned"] = a["pinned"];
      if (!Object.keys(patch).length) throw new Error("Nothing to change.");
      const { data, error } = await supabase
        .from("ai_memory")
        .update(patch)
        .eq("id", id)
        .eq("user_id", userId)
        .select("id, subject, content, pinned")
        .single();
      if (error) throw new Error(error.message);
      return data;
    },
  },
  {
    name: "forget_memory",
    description: "Delete something from your permanent memory, when asked to forget it or when it is proven wrong.",
    parameters: {
      type: "object",
      properties: { id: { type: "string" } },
      required: ["id"],
      additionalProperties: false,
    },
    run: async (a, { supabase, userId }) => {
      const id = str(a["id"], 60);
      if (!id) throw new Error("Which memory?");
      const { error } = await supabase.from("ai_memory").delete().eq("id", id).eq("user_id", userId);
      if (error) throw new Error(error.message);
      return { forgotten: id };
    },
  },
];


const TOOLS_BY_NAME = new Map(APEX_AI_TOOLS.map((t) => [t.name, t]));

/** Tools this person is allowed to use for this message. */
export function toolsFor(role: ToolRole, allowActions: boolean): ToolSpec[] {
  const canAct = allowActions && role === "owner";
  return APEX_AI_TOOLS.filter((t) => (t.mutates ? canAct : true));
}

export function toolSchemas(tools: ToolSpec[]) {
  return tools.map((t) => ({
    type: "function" as const,
    function: { name: t.name, description: t.description, parameters: t.parameters },
  }));
}

export function toolBriefing(tools: ToolSpec[], canAct: boolean): string {
  const reads = tools.filter((t) => !t.mutates).map((t) => t.name);
  const acts = tools.filter((t) => t.mutates).map((t) => t.name);
  return [
    "YOU HAVE LIVE TOOLS. Never guess at numbers, names, statuses or amounts — call a tool and answer from the result.",
    `Read tools: ${reads.join(", ")}.`,
    acts.length
      ? `Action tools (enabled right now, use them when the person asks you to do something, then confirm exactly what changed): ${acts.join(", ")}.`
      : canAct
        ? "Action tools are not available to this account."
        : "Action tools are OFF for this message. If they ask you to change something, tell them to switch on 'Let Apex act' and you'll do it.",
    "Chain tools when needed (e.g. search first to get an id, then act). Cite concrete records — names, ids, amounts, dates — in your answer.",
  ].join("\n");
}

export async function runTool(
  name: string,
  args: Record<string, unknown>,
  ctx: { supabase: any; userId: string },
): Promise<{ result: unknown; activity: ToolActivity }> {
  const spec = TOOLS_BY_NAME.get(name);
  if (!spec) {
    return {
      result: { error: `Unknown tool ${name}` },
      activity: {
        name,
        label: name,
        mutates: false,
        ok: false,
        args: JSON.stringify(args),
        detail: "Unknown tool",
      },
    };
  }
  try {
    const result = await spec.run(args, ctx);
    const count = Array.isArray(result) ? `${result.length} record(s)` : "ok";
    return {
      result,
      activity: {
        name,
        label: name.replace(/_/g, " "),
        mutates: !!spec.mutates,
        ok: true,
        args: JSON.stringify(args),
        detail: spec.mutates ? "applied" : count,
      },
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      result: { error: message },
      activity: {
        name,
        label: name.replace(/_/g, " "),
        mutates: !!spec.mutates,
        ok: false,
        args: JSON.stringify(args),
        detail: message.slice(0, 200),
      },
    };
  }
}
