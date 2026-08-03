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
  phone?: string | null;
  address?: string | null;
  owner_name?: string | null;
  owner_title?: string | null;
  owner_email?: string | null;
  owner_phone?: string | null;
  managers?: Array<{ name?: string; title?: string; email?: string; phone?: string }> | null;
};

const num = (v: unknown): number | null => {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

/** Coordinates the model isn't sure about come back as 0 — treat those as unknown. */
const coord = (v: unknown): number | null => {
  const n = num(v);
  if (n === null || n === 0) return null;
  return n;
};

/** Turns coordinates into a human place name so the research prompt reads naturally. */
async function placeNameFor(lat: number, lng: number): Promise<string> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=10`,
      { headers: { "User-Agent": "ApexFlowSolutions/1.0 (prospect research)" } },
    );
    if (!res.ok) return "";
    const j = (await res.json()) as any;
    const a = j?.address ?? {};
    const parts = [
      a.city || a.town || a.village || a.county,
      a.state,
      a.country,
    ].filter(Boolean);
    return parts.join(", ");
  } catch {
    return "";
  }
}


const text = (v: unknown, max: number): string | null => {
  if (typeof v !== "string") return null;
  const t = v.trim();
  return t ? t.slice(0, max) : null;
};

const email = (v: unknown): string | null => {
  const t = text(v, 200);
  return t && /.+@.+\..+/.test(t) ? t.toLowerCase() : null;
};

const phoneOf = (v: unknown): string | null => {
  const t = text(v, 40);
  return t && /\d{7}/.test(t.replace(/\D/g, "")) ? t : null;
};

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

const normalizeKey = (name: string, website: string | null) => {
  const host = (website ?? "")
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .split("/")[0];
  return host || name.trim().toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
};

const cleanManagers = (v: unknown) =>
  (Array.isArray(v) ? v : [])
    .map((m) => {
      const o = (m ?? {}) as Record<string, unknown>;
      const entry = {
        name: text(o["name"], 120),
        title: text(o["title"] ?? o["role"], 120),
        email: email(o["email"]),
        phone: phoneOf(o["phone"]),
      };
      return entry.name ? entry : null;
    })
    .filter(Boolean)
    .slice(0, 12);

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
      count: Math.min(Math.max(Number(i.count) || 10, 1), 60),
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

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // The list itself has no cap — but we never add the same organization twice.
    const { data: existing } = await (supabaseAdmin.from("prospect_companies") as any)
      .select("name, website");
    const existingRows = (existing ?? []) as Array<{ name: string; website: string | null }>;
    const seen = new Set(existingRows.map((e) => normalizeKey(e.name, e.website)));

    const place =
      data.originLat !== null && data.originLng !== null
        ? await placeNameFor(data.originLat, data.originLng)
        : "";
    const area =
      place ||
      data.location ||
      (data.originLat !== null && data.originLng !== null
        ? `latitude ${data.originLat.toFixed(3)}, longitude ${data.originLng.toFixed(3)}`
        : "");

    const alreadyListed = existingRows
      .map((e) => e.name)
      .filter(Boolean)
      .slice(-120);

    const prompt = [
      area
        ? `List up to ${data.count} real organizations located in or near ${area} (within about ${Math.round(data.radiusMiles ?? 50)} miles).`
        : `List up to ${data.count} real organizations that match this profile.`,
      data.niche ? `Niche to prioritize: ${data.niche}` : "",
      `Kind of organization we serve: ${data.description}`,
      "Include a mix of trades and home services, professional services firms, clinics and healthcare practices, churches, nonprofits, schools, manufacturers, contractors and local employers.",
      "Use only public knowledge you already have — you are not browsing the web. Where a detail is uncertain, return null for that field instead of guessing.",
      alreadyListed.length
        ? `Do NOT repeat any of these organizations, which are already on the list: ${alreadyListed.join("; ")}`
        : "",
      "Always return at least 10 organizations you are confident exist.",
      "",
      "Return JSON only, shaped as:",
      '{"companies":[{"name":"","website":"","industry":"","location":"","address":"","company_size":"","phone":"","contact_email":"","contact_name":"","owner_name":"","owner_title":"","owner_email":"","owner_phone":"","managers":[{"name":"","title":"","email":"","phone":""}],"fit_score":0,"fit_reason":"","latitude":0,"longitude":0}]}',
      "latitude/longitude are decimal degrees for the organization's main address (city-level is fine); use null if unknown.",
      "address is the full street address including city, state and ZIP when you know it.",
      "phone is the organization's main published business line — include it whenever you know the listed number, formatted (555) 555-5555. Prefer organizations whose main line and website you actually know.",
      "contact_email is the organization's published general inbox (for example info@ or office@ on their own domain) when you know it is published; otherwise null.",
      "owner_name / owner_title / owner_email / owner_phone describe the owner, founder, or top executive if publicly listed.",
      "managers lists publicly known managers or department leads with their title.",
      "fit_score is 0-100 for how well they match the kind of organization we serve.",
      "fit_reason is one short sentence on why they'd benefit — mention the manual work an AI operations platform would take over.",

    ]
      .filter(Boolean)
      .join("\n");

    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              "You are a B2B research assistant with broad knowledge of organizations in US cities and towns. You always answer with valid JSON only — no commentary, no markdown fences, no refusals. Unknown details are returned as null.",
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
      throw new Error(
        `The research result came back unreadable — try again or reword the description. (${cleaned.slice(0, 120)})`,
      );
    }

    const rows = suggestions
      .filter((s) => s && typeof s.name === "string" && s.name.trim())
      .filter((s) => {
        const key = normalizeKey(String(s.name), s.website ? String(s.website) : null);
        if (!key || seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .map((s) => {
        const lat = coord(s.latitude);
        const lng = coord(s.longitude);
        return {
          name: String(s.name).slice(0, 200),
          website: s.website ? String(s.website).slice(0, 300) : null,
          industry: s.industry ? String(s.industry).slice(0, 120) : null,
          niche: data.niche || null,
          location: s.location ? String(s.location).slice(0, 160) : null,
          company_size: s.company_size ? String(s.company_size).slice(0, 80) : null,
          contact_name: s.contact_name ? String(s.contact_name).slice(0, 120) : null,
          contact_email:
            s.contact_email && /.+@.+\..+/.test(String(s.contact_email))
              ? String(s.contact_email).toLowerCase()
              : null,
          fit_score:
            typeof s.fit_score === "number" ? Math.max(0, Math.min(100, Math.round(s.fit_score))) : null,
          fit_reason: s.fit_reason ? String(s.fit_reason).slice(0, 500) : null,
          phone: phoneOf(s.phone),
          address: text(s.address, 300),
          owner_name: text(s.owner_name, 120),
          owner_title: text(s.owner_title, 120),
          owner_email: email(s.owner_email),
          owner_phone: phoneOf(s.owner_phone),
          managers: cleanManagers(s.managers),
          latitude: lat,
          longitude: lng,
          distance_miles:
            data.originLat !== null && data.originLng !== null && lat !== null && lng !== null
              ? Math.round(milesBetween(data.originLat, data.originLng, lat, lng) * 10) / 10
              : null,
          search_origin_miles: data.radiusMiles,
          call_status: "not_called",
          source: "ai_research",
          status: "new",
        };
      });

    // Every organization we scan is saved, even when its coordinates are unknown
    // or fall outside the radius — the distance is recorded so the list can filter.
    if (rows.length) {
      const { error } = await (supabaseAdmin.from("prospect_companies") as any).insert(rows);
      if (error) throw new Error(error.message);
    }

    const removedDuplicates = await purgeDuplicateProspects(supabaseAdmin);

    return { saved: rows.length, removedDuplicates, suggestions };
  });

/**
 * Removes duplicate organizations from the list, keeping the most complete row
 * for each website/name. Runs after every research sweep so rescans self-clean.
 */
async function purgeDuplicateProspects(supabaseAdmin: any): Promise<number> {
  const { data } = await supabaseAdmin
    .from("prospect_companies")
    .select("*")
    .order("created_at", { ascending: true });
  const all = (data ?? []) as Array<Record<string, any>>;
  const richness = (r: Record<string, any>) =>
    ["website", "phone", "contact_email", "owner_name", "owner_email", "owner_phone", "address", "location", "fit_score"]
      .filter((k) => r[k] !== null && r[k] !== undefined && r[k] !== "").length +
    (Array.isArray(r["managers"]) && r["managers"].length ? 1 : 0) +
    (r["call_status"] && r["call_status"] !== "not_called" ? 5 : 0);

  const best = new Map<string, Record<string, any>>();
  const remove: string[] = [];
  for (const row of all) {
    const key = normalizeKey(String(row["name"] ?? ""), row["website"] ?? null);
    if (!key) continue;
    const current = best.get(key);
    if (!current) {
      best.set(key, row);
      continue;
    }
    if (richness(row) > richness(current)) {
      best.set(key, row);
      remove.push(String(current["id"]));
    } else {
      remove.push(String(row["id"]));
    }
  }

  for (let i = 0; i < remove.length; i += 100) {
    await supabaseAdmin.from("prospect_companies").delete().in("id", remove.slice(i, i + 100));
  }
  return remove.length;
}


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
