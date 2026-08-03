import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const SITE_NAME = "Apex Flow Solutions";
// Sending on the verified subdomain keeps SPF/DKIM/DMARC aligned, which is what
// keeps outreach out of spam folders.
const SENDER_DOMAIN = "notify.apexflowsolutions.org";
const FROM_ADDRESS = `Dalton at ${SITE_NAME} <dalton@${SENDER_DOMAIN}>`;

async function assertOwner(context: { supabase: any; userId: string }) {
  const { data } = await context.supabase.rpc("is_platform_owner", { _user_id: context.userId });
  if (!data) throw new Error("Forbidden");
}

export type ProspectSuggestion = {
  name: string;
  website: string | null;
  industry: string | null;
  location: string | null;
  company_size: string | null;
  contact_email: string | null;
  contact_name: string | null;
  fit_score: number | null;
  fit_reason: string | null;
  latitude?: number | null;
  longitude?: number | null;
};

const num = (v: unknown): number | null => {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

/**
 * Builds a shortlist of companies that match a described profile, using the
 * Lovable AI gateway. Results are research leads to verify — never treated as
 * confirmed contact data.
 */
export const findProspectCompanies = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const i = input as {
      description?: string;
      niche?: string;
      location?: string;
      count?: number;
      originLat?: number;
      originLng?: number;
      radiusMiles?: number;
    };
    if (!i?.description || i.description.trim().length < 10) {
      throw new Error("Describe the kind of organization you want to find (at least a sentence).");
    }
    return {
      description: i.description.trim().slice(0, 2000),
      niche: typeof i.niche === "string" ? i.niche.trim().slice(0, 120) : "",
      location: typeof i.location === "string" ? i.location.trim().slice(0, 120) : "",
      count: Math.min(Math.max(Number(i.count) || 10, 1), 25),
      originLat: (() => {
        const n = num(i.originLat);
        return n !== null && n >= -90 && n <= 90 ? n : null;
      })(),
      originLng: (() => {
        const n = num(i.originLng);
        return n !== null && n >= -180 && n <= 180 ? n : null;
      })(),
      radiusMiles: (() => {
        const n = num(i.radiusMiles);
        return n !== null ? Math.min(Math.max(n, 1), 3000) : null;
      })(),
    };
  })
  .handler(async ({ data, context }): Promise<{ saved: number; suggestions: ProspectSuggestion[] }> => {
    await assertOwner(context as any);
    const apiKey = process.env["LOVABLE_API_KEY"];
    if (!apiKey) throw new Error("AI research is not configured on this project yet");

    const prompt = [
      `Find up to ${data.count} real organizations that match this profile.`,
      data.niche ? `Niche: ${data.niche}` : "",
      data.location ? `Geography: ${data.location}` : "",
      data.originLat !== null && data.originLng !== null
        ? `Only include organizations physically located within ${Math.round(data.radiusMiles ?? 50)} miles of latitude ${data.originLat.toFixed(4)}, longitude ${data.originLng.toFixed(4)}. Order them nearest first.`
        : "",
      `Profile: ${data.description}`,
      "",
      "Return strict JSON only, shaped as:",
      '{"companies":[{"name":"","website":"","industry":"","location":"","company_size":"","contact_email":"","contact_name":"","fit_score":0,"fit_reason":"","latitude":0,"longitude":0}]}',
      "latitude/longitude are decimal degrees for the organization's main address (city-level is acceptable); use null if genuinely unknown.",
      "Rules: only include organizations you are confident exist. Use the public website domain.",
      "Use a general public inbox (like info@domain) for contact_email, or null if unknown. Never invent a personal email.",
      "fit_score is 0-100 for how well they match the profile.",
    ]
      .filter(Boolean)
      .join("\n");

    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          {
            role: "system",
            content:
              "You are a B2B research assistant. You output only valid JSON, no commentary, no markdown fences.",
          },
          { role: "user", content: prompt },
        ],
      }),
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      throw new Error(res.status === 429 ? "AI research is rate limited — try again in a minute" : `Research failed: ${detail.slice(0, 200)}`);
    }
    const payload = (await res.json()) as any;
    const raw = String(payload?.choices?.[0]?.message?.content ?? "");
    const cleaned = raw.replace(/```json|```/g, "").trim();
    let suggestions: ProspectSuggestion[] = [];
    try {
      const parsed = JSON.parse(cleaned);
      suggestions = Array.isArray(parsed?.companies) ? parsed.companies : [];
    } catch {
      throw new Error("The research result came back unreadable — try rephrasing the description");
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const rows = suggestions
      .filter((s) => s && typeof s.name === "string" && s.name.trim())
      .map((s) => ({
        name: String(s.name).slice(0, 200),
        website: s.website ? String(s.website).slice(0, 300) : null,
        industry: s.industry ? String(s.industry).slice(0, 120) : null,
        niche: data.niche || null,
        location: s.location ? String(s.location).slice(0, 160) : null,
        company_size: s.company_size ? String(s.company_size).slice(0, 80) : null,
        contact_name: s.contact_name ? String(s.contact_name).slice(0, 120) : null,
        contact_email: s.contact_email && /.+@.+\..+/.test(String(s.contact_email)) ? String(s.contact_email).toLowerCase() : null,
        fit_score: typeof s.fit_score === "number" ? Math.max(0, Math.min(100, Math.round(s.fit_score))) : null,
        fit_reason: s.fit_reason ? String(s.fit_reason).slice(0, 500) : null,
        latitude: num(s.latitude),
        longitude: num(s.longitude),
        search_origin_miles: data.radiusMiles,
        source: "ai_research",
        status: "new",
      }));

    if (rows.length) {
      const { error } = await (supabaseAdmin.from("prospect_companies") as any).insert(rows);
      if (error) throw new Error(error.message);
    }

    return { saved: rows.length, suggestions };
  });

function renderOutreachHtml(args: { subject: string; body: string; companyName: string; unsubNote: string }) {
  const paragraphs = args.body
    .split(/\n{2,}/)
    .map((p) => `<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#1f2430">${escapeHtml(p).replace(/\n/g, "<br />")}</p>`)
    .join("");
  return `<!doctype html><html><body style="margin:0;background:#ffffff;font-family:Arial,Helvetica,sans-serif">
<div style="max-width:560px;margin:0 auto;padding:28px 24px">
${paragraphs}
<div style="margin-top:28px;border-top:1px solid #e6e8ee;padding-top:16px;font-size:12px;line-height:1.6;color:#6b7280">
Dalton · ${SITE_NAME} · apexflowsolutions.org<br />${escapeHtml(args.unsubNote)}
</div></div></body></html>`;
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Sends one campaign to the selected prospects. Each recipient gets an
 * individually queued email from the verified sending domain.
 */
export const sendOutreachCampaign = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const i = input as { name?: string; subject?: string; body?: string; prospectIds?: string[]; niche?: string };
    if (!i?.subject || i.subject.trim().length < 3) throw new Error("Add a subject line");
    if (!i?.body || i.body.trim().length < 20) throw new Error("Write the message body");
    const ids = Array.isArray(i.prospectIds) ? i.prospectIds.filter((x) => typeof x === "string") : [];
    if (!ids.length) throw new Error("Select at least one company");
    if (ids.length > 200) throw new Error("Send to 200 companies or fewer at a time");
    return {
      name: (i.name && i.name.trim()) || i.subject.trim().slice(0, 120),
      subject: i.subject.trim().slice(0, 200),
      body: i.body.trim().slice(0, 8000),
      niche: typeof i.niche === "string" ? i.niche.trim().slice(0, 120) : null,
      prospectIds: ids,
    };
  })
  .handler(async ({ data, context }) => {
    await assertOwner(context as any);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: prospects, error: loadErr } = await (supabaseAdmin.from("prospect_companies") as any)
      .select("id, name, contact_email, contact_name")
      .in("id", data.prospectIds);
    if (loadErr) throw new Error(loadErr.message);

    const targets = ((prospects ?? []) as any[]).filter((p) => p.contact_email);
    if (!targets.length) throw new Error("None of the selected companies have an email address yet");

    const { data: suppressed } = await (supabaseAdmin.from("suppressed_emails") as any)
      .select("email")
      .in("email", targets.map((t) => String(t.contact_email).toLowerCase()));
    const blocked = new Set(((suppressed ?? []) as any[]).map((s) => String(s.email).toLowerCase()));

    const { data: campaign, error: campErr } = await (supabaseAdmin.from("outreach_campaigns") as any)
      .insert({
        name: data.name,
        subject: data.subject,
        body: data.body,
        niche: data.niche,
        status: "sending",
        recipient_count: targets.length,
      })
      .select("id")
      .single();
    if (campErr) throw new Error(campErr.message);
    const campaignId = (campaign as any).id as string;

    let sent = 0;
    let failed = 0;
    for (const t of targets) {
      const recipient = String(t.contact_email).toLowerCase();
      if (blocked.has(recipient)) {
        failed++;
        await (supabaseAdmin.from("outreach_sends") as any).insert({
          campaign_id: campaignId,
          prospect_id: t.id,
          recipient_email: recipient,
          status: "suppressed",
          error_message: "Recipient previously unsubscribed or bounced",
        });
        continue;
      }

      const greeting = t.contact_name ? `Hi ${t.contact_name},` : `Hi ${t.name} team,`;
      const body = `${greeting}\n\n${data.body}`;
      const html = renderOutreachHtml({
        subject: data.subject,
        body,
        companyName: t.name,
        unsubNote: "Reply with \"stop\" and I won't email you again.",
      });
      const messageId = crypto.randomUUID();

      await (supabaseAdmin.from("email_send_log") as any).insert({
        message_id: messageId,
        template_name: "outreach",
        recipient_email: recipient,
        status: "pending",
      });

      const { error } = await supabaseAdmin.rpc("enqueue_email" as any, {
        queue_name: "transactional_emails",
        payload: {
          message_id: messageId,
          to: recipient,
          from: FROM_ADDRESS,
          sender_domain: SENDER_DOMAIN,
          subject: data.subject,
          html,
          text: body,
          purpose: "transactional",
          label: "outreach",
          idempotency_key: `${campaignId}-${t.id}`,
          queued_at: new Date().toISOString(),
        },
      } as any);

      if (error) {
        failed++;
        await (supabaseAdmin.from("outreach_sends") as any).insert({
          campaign_id: campaignId,
          prospect_id: t.id,
          recipient_email: recipient,
          status: "failed",
          error_message: "Could not queue this email",
        });
      } else {
        sent++;
        await (supabaseAdmin.from("outreach_sends") as any).insert({
          campaign_id: campaignId,
          prospect_id: t.id,
          recipient_email: recipient,
          status: "queued",
        });
        await (supabaseAdmin.from("prospect_companies") as any)
          .update({ status: "contacted", last_contacted_at: new Date().toISOString() })
          .eq("id", t.id);
      }
    }

    await (supabaseAdmin.from("outreach_campaigns") as any)
      .update({ status: "sent", sent_count: sent, failed_count: failed, sent_at: new Date().toISOString() })
      .eq("id", campaignId);

    await supabaseAdmin.rpc("log_platform_action", {
      _action: "send_outreach_campaign",
      _target_type: "outreach_campaign",
      _target_id: campaignId,
      _metadata: { sent, failed, subject: data.subject },
    });

    return { campaignId, sent, failed };
  });
