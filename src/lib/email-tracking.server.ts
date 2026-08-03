/**
 * Delivery + engagement instrumentation for account emails.
 *
 * Every tracked send gets a 1x1 open pixel and its links rewritten through a
 * click endpoint so the owner can see who received the message and who acted
 * on it. Both endpoints live under /api/public/email/* and identify the send
 * only by its unguessable message id.
 */

const DEFAULT_SITE_URL = "https://www.apexflowsolutions.org";

/** Hosts a tracked link is allowed to redirect to (prevents open redirects). */
const ALLOWED_REDIRECT_SUFFIXES = [
  "apexflowsolutions.org",
  "lovable.app",
  "supabase.co",
];

export function trackingBaseUrl(): string {
  const raw = process.env["SITE_URL"] || process.env["VITE_SITE_URL"] || DEFAULT_SITE_URL;
  return raw.replace(/\/+$/, "");
}

export function isAllowedTrackedRedirect(rawUrl: string): boolean {
  try {
    const url = new URL(rawUrl);
    if (url.protocol !== "https:" && url.protocol !== "http:") return false;
    const host = url.hostname.toLowerCase();
    return ALLOWED_REDIRECT_SUFFIXES.some((s) => host === s || host.endsWith(`.${s}`));
  } catch {
    return false;
  }
}

function openPixelUrl(messageId: string): string {
  return `${trackingBaseUrl()}/api/public/email/open?m=${encodeURIComponent(messageId)}`;
}

function clickUrl(messageId: string, target: string): string {
  return `${trackingBaseUrl()}/api/public/email/click?m=${encodeURIComponent(
    messageId,
  )}&u=${encodeURIComponent(target)}`;
}

/**
 * Rewrites trackable links and appends the open pixel to a rendered email.
 * Unsubscribe and mailto links are deliberately left untouched.
 */
export function instrumentTrackedEmail(html: string, messageId: string): string {
  const rewritten = html.replace(/href="([^"]+)"/g, (match, href: string) => {
    const target = String(href).replace(/&amp;/g, "&");
    if (!isAllowedTrackedRedirect(target)) return match;
    if (/unsubscribe/i.test(target)) return match;
    return `href="${clickUrl(messageId, target).replace(/&/g, "&amp;")}"`;
  });

  const pixel = `<img src="${openPixelUrl(messageId).replace(
    /&/g,
    "&amp;",
  )}" width="1" height="1" alt="" style="display:block;width:1px;height:1px;border:0;opacity:0" />`;

  return rewritten.includes("</body>")
    ? rewritten.replace("</body>", `${pixel}</body>`)
    : `${rewritten}${pixel}`;
}

/** Records an open/click against a send. Never throws — tracking is best effort. */
export async function recordEngagementEvent(args: {
  messageId: string;
  eventType: "open" | "click";
  targetUrl?: string | null;
  userAgent?: string | null;
}): Promise<void> {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: log } = await (supabaseAdmin.from("email_send_log") as any)
      .select("recipient_email, template_name")
      .eq("message_id", args.messageId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    const ua = args.userAgent ?? "";
    const clientHint = /iphone|android|mobile/i.test(ua)
      ? "mobile"
      : /googleimageproxy|proxy|bot/i.test(ua)
        ? "mail-proxy"
        : ua
          ? "desktop"
          : "unknown";

    await (supabaseAdmin.from("email_engagement_events") as any).insert({
      message_id: args.messageId,
      recipient_email: log?.recipient_email ?? null,
      template_name: log?.template_name ?? null,
      event_type: args.eventType,
      target_url: args.targetUrl ?? null,
      user_agent: ua ? ua.slice(0, 400) : null,
      client_hint: clientHint,
    });
  } catch {
    // Tracking failures must never break the recipient's experience.
  }
}
