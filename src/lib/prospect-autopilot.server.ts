import { withOwnedJobLease } from "@/lib/owned-job-lease.server";
import { inferenceFetch } from "@/lib/inference.server";
// The prospect autopilot: one bounded run that researches new organizations,
// fills in their published contact details, detects which of our services they
// appear to be shopping for, and queues the first personal outreach email from
// the verified sending domain.
//
// Guards: a database lease keeps two runs from overlapping, every stage is
// capped, the same company is never emailed twice, unsubscribed addresses are
// skipped, and a daily cap limits total sending.

import { DEMAND_SERVICES } from "@/lib/demand-signals";
import { buildLearningReport, type LearningReport } from "@/lib/prospect-learning.server";
import { segmentAdjustment } from "@/lib/prospect-outcomes";

const JOB_NAME = "prospect_autopilot";

const SERVICE_LABEL: Record<string, string> = Object.fromEntries(
  DEMAND_SERVICES.map((s) => [s.value as string, s.label]),
);

export type AutopilotRunResult = {
  ran: boolean;
  reason?: string;
  discovered: number;
  duplicatesRemoved: number;
  enriched: number;
  emailsFound: number;
  signalsAdded: number;
  outreachQueued: number;
  skipped: number;
  note?: string;
};

const EMPTY: AutopilotRunResult = {
  ran: false,
  discovered: 0,
  duplicatesRemoved: 0,
  enriched: 0,
  emailsFound: 0,
  signalsAdded: 0,
  outreachQueued: 0,
  skipped: 0,
};

function fill(template: string, vars: Record<string, string>) {
  return template.replace(/\{\{(company|contact|service|summary)\}\}/g, (_, key: string) => vars[key] ?? "");
}

/** Writes a short, specific opener for one company. Falls back to the template. */
async function personalize(args: {
  company: string;
  contact: string | null;
  service: string;
  summary: string | null;
  fitReason: string | null;
  fallback: string;
  learningBrief?: string | null;
}): Promise<string> {
  try {
    const res = await inferenceFetch({
        model: "google/gemini-2.5-flash",
        messages: [
          {
            role: "system",
            content:
              "You write short cold outreach emails for Drayken at Apex Flow Solutions, an AI operations company that sets up phones, booking, follow-up, reviews and customer records for local organizations. Plain text only, no subject line, no markdown, no placeholders, no invented facts, no fake compliments about specific projects. 90 words maximum, ending with the sign-off '— Drayken'.",
          },
          {
            role: "user",
            content: [
              `Company: ${args.company}`,
              args.contact ? `Contact person: ${args.contact}` : "",
              `What they appear to be shopping for: ${args.service}`,
              args.summary ? `Detail: ${args.summary}` : "",
              args.fitReason ? `Why they fit us: ${args.fitReason}` : "",
              args.learningBrief
                ? `\nWhat our own labeled outreach results show — lean into the shapes that earned replies and avoid the ones that were ignored:\n${args.learningBrief}`
                : "",
              "",
              "Write the email body. Open by naming what they seem to be working on, say in one line how Apex handles it, and ask for a 15 minute call this week.",
            ]
              .filter(Boolean)
              .join("\n"),
          },
        ],
      });
    if (!res.ok) return args.fallback;
    const payload = (await res.json()) as any;
    const body = String(payload?.choices?.[0]?.message?.content ?? "").trim();
    return body.length > 60 ? body.slice(0, 3000) : args.fallback;
  } catch {
    return args.fallback;
  }
}

export async function runProspectAutopilot(options?: { triggerSource?: string }): Promise<AutopilotRunResult> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const result = await withOwnedJobLease(supabaseAdmin, JOB_NAME, (assertActive) => runAutopilotCycle(options, assertActive));
  return result ?? { ...EMPTY, reason: "Another run is in progress, or autopilot is paused" };
}

async function runAutopilotCycle(options: { triggerSource?: string } | undefined, assertActive: () => void): Promise<AutopilotRunResult> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const admin = supabaseAdmin as any;

  const { data: settingsRow } = await admin
    .from("prospect_autopilot_settings")
    .select("*")
    .eq("id", "default")
    .maybeSingle();
  const s = (settingsRow ?? {}) as Record<string, any>;

  if (!s["enabled"]) return { ...EMPTY, reason: "Autopilot is switched off" };
  const profile = String(s["profile"] ?? "").trim();
  if (profile.length < 10) {
    return { ...EMPTY, reason: "Add a description of the organizations to look for first" };
  }

  const { data: runRow } = await admin
    .from("prospect_autopilot_runs")
    .insert({ trigger_source: options?.triggerSource ?? "schedule" })
    .select("id")
    .single();
  const runId = (runRow as any)?.id as string | undefined;

  const result: AutopilotRunResult = { ...EMPTY, ran: true };
  const notes: string[] = [];

  try {
    assertActive();
    // 1. Research new organizations that match the profile.
    try {
      if (Number(s["discover_count"] ?? 12) > 0) {
      const { discoverProspects } = await import("@/lib/prospect-discovery.server");
      const found = await discoverProspects({
        description: profile,
        niche: String(s["niche"] ?? ""),
        location: String(s["location"] ?? ""),
        count: Number(s["discover_count"] ?? 12),
        originLat: s["origin_lat"] ?? null,
        originLng: s["origin_lng"] ?? null,
        radiusMiles: Number(s["radius_miles"] ?? 50),
      });
      result.discovered = found.saved;
      result.duplicatesRemoved = found.removedDuplicates;
      }
    } catch (err) {
      notes.push(`Research: ${String(err instanceof Error ? err.message : err).slice(0, 200)}`);
    }

    assertActive();
    // 2. Fill in published phone numbers and inboxes.
    try {
      if (Number(s["enrich_limit"] ?? 25) > 0) {
      const { enrichProspectContacts } = await import("@/lib/prospect-enrichment.server");
      const enriched = await enrichProspectContacts({
        prospectIds: [],
        limit: Number(s["enrich_limit"] ?? 25),
      });
      result.enriched = enriched.updated;
      result.emailsFound = enriched.emailsFound;
      }
    } catch (err) {
      notes.push(`Contacts: ${String(err instanceof Error ? err.message : err).slice(0, 200)}`);
    }

    assertActive();
    // 3. Detect what the newest organizations are shopping for.
    try {
      if (Number(s["scan_limit"] ?? 12) > 0) {
      const { scanProspectDemand } = await import("@/lib/prospect-demand.server");
      const scanned = await scanProspectDemand({
        prospectIds: [],
        limit: Number(s["scan_limit"] ?? 12),
      });
      result.signalsAdded = scanned.added;
      }
    } catch (err) {
      notes.push(`Requests: ${String(err instanceof Error ? err.message : err).slice(0, 200)}`);
    }

    assertActive();
    // 4. Queue the first outreach email for qualified, never-contacted companies.
    if (s["outreach_enabled"]) {
      const dayStart = new Date(Date.now() - 24 * 3600_000).toISOString();
      const { count: sentToday } = await admin
        .from("prospect_signal_emails")
        .select("id", { count: "exact", head: true })
        .eq("trigger_status", "autopilot")
        .gte("created_at", dayStart);
      const dailyCap = Number(s["daily_outreach_cap"] ?? 40);
      const remainingToday = Math.max(0, dailyCap - Number(sentToday ?? 0));
      const perRun = Math.min(Number(s["max_outreach_per_run"] ?? 8), remainingToday);

      if (perRun <= 0) {
        notes.push("Daily outreach cap reached — holding the rest for tomorrow");
      } else {
        const minConfidence = Number(s["min_confidence"] ?? 60);
        const minFit = Number(s["min_fit_score"] ?? 0);

        // What past labeled outcomes say about which segments actually answer.
        let learning: LearningReport | null = null;
        try {
          learning = await buildLearningReport();
        } catch {
          learning = null;
        }

        const { data: signals } = await admin
          .from("prospect_demand_signals")
          .select(
            "id, prospect_id, service, summary, confidence, status, source, source_url, prospect_companies(id, name, niche, industry, contact_email, contact_name, owner_name, fit_score, fit_reason, last_contacted_at, outcome)",
          )
          .eq("status", "open")
          .gte("confidence", minConfidence)
          .order("confidence", { ascending: false })
          .limit(120);

        const eligible: Array<{ row: Record<string, any>; rank: number }> = [];
        const usedProspects = new Set<string>();
        for (const row of (signals ?? []) as Array<Record<string, any>>) {
          const company = row["prospect_companies"];
          if (!company) continue;
          // Model guesses are opportunities to review, not verified buyer requests.
          if (row["source"] === "ai_scan" || !/^https?:\/\//.test(String(row["source_url"] ?? ""))) { result.skipped += 1; continue; }
          if (usedProspects.has(String(row["prospect_id"]))) continue;
          if (!company["contact_email"]) {
            result.skipped += 1;
            continue;
          }
          if (company["last_contacted_at"]) continue;
          // Never re-approach an address that bounced or opted out.
          if (["bounced", "unsubscribed", "declined"].includes(String(company["outcome"] ?? ""))) {
            result.skipped += 1;
            continue;
          }
          if (minFit > 0 && Number(company["fit_score"] ?? 0) < minFit) continue;
          usedProspects.add(String(row["prospect_id"]));

          // Rank by confidence, fit, and how this segment has answered before.
          const nudge = learning
            ? segmentAdjustment(learning, {
                niche: company["niche"] ?? null,
                industry: company["industry"] ?? null,
                services: [String(row["service"] ?? "")],
              }).points
            : 0;
          const rank = Number(row["confidence"] ?? 0) + Number(company["fit_score"] ?? 0) / 4 + nudge * 2;
          eligible.push({ row, rank });
        }

        eligible.sort((a, b) => b.rank - a.rank);
        const candidates: Array<Record<string, any>> = eligible.slice(0, perRun).map((e) => e.row);

        if (candidates.length) {
          const emails = candidates.map((c) => String(c["prospect_companies"]["contact_email"]).toLowerCase());
          const { data: blockedRows } = await admin.from("suppressed_emails").select("email").in("email", emails);
          const blocked = new Set(((blockedRows ?? []) as Array<any>).map((b) => String(b.email).toLowerCase()));

          const { data: alreadyQueued } = await admin
            .from("prospect_signal_emails")
            .select("prospect_id")
            .in(
              "prospect_id",
              candidates.map((c) => String(c["prospect_id"])),
            );
          const queued = new Set(((alreadyQueued ?? []) as Array<any>).map((q) => String(q.prospect_id)));

          const delayMs = Math.max(0, Number(s["send_delay_hours"] ?? 0)) * 3600_000;

          for (const c of candidates) {
            const company = c["prospect_companies"] as Record<string, any>;
            const recipient = String(company["contact_email"]).toLowerCase();
            if (blocked.has(recipient) || queued.has(String(c["prospect_id"]))) {
              result.skipped += 1;
              continue;
            }

            const vars = {
              company: String(company["name"] ?? "your team"),
              contact: String(company["contact_name"] ?? company["owner_name"] ?? "there"),
              service: SERVICE_LABEL[String(c["service"])] ?? "operations help",
              summary: String(c["summary"] ?? ""),
            };
            const fallback = fill(String(s["outreach_body"] ?? ""), vars);
            const body = s["personalize_with_ai"]
              ? await personalize({
                  company: vars.company,
                  contact: company["contact_name"] ?? company["owner_name"] ?? null,
                  service: vars.service,
                  summary: c["summary"] ?? null,
                  fitReason: company["fit_reason"] ?? null,
                  fallback,
                  learningBrief: learning?.brief || null,
                })
              : fallback;

            assertActive();
            const { error: insertErr } = await admin.from("prospect_signal_emails").insert({
              prospect_id: c["prospect_id"],
              signal_id: c["id"],
              trigger_status: "autopilot",
              to_email: recipient,
              subject: fill(String(s["outreach_subject"] ?? "Quick idea for {{company}}"), vars).slice(0, 200),
              body,
              send_after: new Date(Date.now() + delayMs).toISOString(),
              status: "pending",
            });
            if (insertErr) {
              result.skipped += 1;
              continue;
            }
            result.outreachQueued += 1;
            queued.add(String(c["prospect_id"]));
          }
        }
      }
    }

    await admin
      .from("prospect_autopilot_settings")
      .update({ last_run_at: new Date().toISOString() })
      .eq("id", "default");

    if (runId) {
      await admin
        .from("prospect_autopilot_runs")
        .update({
          finished_at: new Date().toISOString(),
          ok: notes.length === 0,
          discovered: result.discovered,
          duplicates_removed: result.duplicatesRemoved,
          enriched: result.enriched,
          emails_found: result.emailsFound,
          signals_added: result.signalsAdded,
          outreach_queued: result.outreachQueued,
          skipped: result.skipped,
          note: notes.length ? notes.join(" · ").slice(0, 800) : null,
        })
        .eq("id", runId);
    }



    if (notes.length) result.note = notes.join(" · ");
    return result;
  } catch (err) {
    const message = String(err instanceof Error ? err.message : err).slice(0, 600);
    if (runId) {
      await admin
        .from("prospect_autopilot_runs")
        .update({ finished_at: new Date().toISOString(), ok: false, error: message })
        .eq("id", runId);
    }

    return { ...result, reason: message };
  }
}
