import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { discoverProspects, validateDiscoveryInput } from "@/lib/prospect-discovery.server";
export type { ProspectSuggestion } from "@/lib/prospect-discovery.server";


const SITE_NAME = "Apex Flow Solutions";
// Sending on the verified subdomain keeps SPF/DKIM/DMARC aligned, which is what
// keeps outreach out of spam folders.
const SENDER_DOMAIN = "notify.apexflowsolutions.org";
const FROM_ADDRESS = `Drayken at ${SITE_NAME} <drayken@${SENDER_DOMAIN}>`;

async function assertOwner(context: { supabase: any; userId: string }) {
  const { data } = await context.supabase.rpc("is_platform_owner", { _user_id: context.userId });
  if (!data) throw new Error("Forbidden");
}

/**
 * Builds a shortlist of companies that match a described profile. The research
 * itself lives in prospect-discovery.server so the scheduled autopilot runs the
 * identical sweep.
 */
export const findProspectCompanies = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(validateDiscoveryInput)
  .handler(async ({ data, context }) => {
    await assertOwner(context as any);
    const { saved, removedDuplicates, suggestions } = await discoverProspects(data);
    return { saved, removedDuplicates, suggestions };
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
Drayken · ${SITE_NAME} · apexflowsolutions.org<br />${escapeHtml(args.unsubNote)}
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
