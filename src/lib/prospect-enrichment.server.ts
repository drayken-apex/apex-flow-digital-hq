type OwnerContext = { supabase: any; userId: string };

type ProspectRow = {
  id: string;
  name: string;
  website: string | null;
  contact_email: string | null;
  phone: string | null;
  owner_email: string | null;
  owner_phone: string | null;
};

const BLOCKED_HOSTS = new Set(["localhost", "localhost.localdomain", "metadata.google.internal"]);
const CONTACT_WORDS = /contact|about|team|staff|leadership|people|directory/i;
const EMAIL_PATTERN = /[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+/gi;
const PHONE_PATTERN = /(?:\+?1[\s.()-]*)?(?:\(?\d{3}\)?[\s.()-]*)\d{3}[\s.-]*\d{4}(?:\s*(?:x|ext\.?|extension)\s*\d{1,6})?/gi;

function publicUrl(value: string): URL | null {
  try {
    const normalized = /^https?:\/\//i.test(value) ? value : `https://${value}`;
    const url = new URL(normalized);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    const host = url.hostname.toLowerCase().replace(/\.$/, "");
    if (BLOCKED_HOSTS.has(host) || host.endsWith(".local") || host.endsWith(".internal")) return null;
    if (/^(?:0|10|127|169\.254|192\.168)\./.test(host)) return null;
    if (/^172\.(?:1[6-9]|2\d|3[01])\./.test(host)) return null;
    if (host === "::1" || host === "[::1]" || host.startsWith("fc") || host.startsWith("fd")) return null;
    url.username = "";
    url.password = "";
    url.hash = "";
    return url;
  } catch {
    return null;
  }
}

async function fetchPublicHtml(start: URL): Promise<{ html: string; finalUrl: URL } | null> {
  let current = start;
  for (let redirects = 0; redirects <= 4; redirects += 1) {
    const response = await fetch(current, {
      redirect: "manual",
      signal: AbortSignal.timeout(9000),
      headers: {
        Accept: "text/html,application/xhtml+xml",
        "User-Agent": "ApexFlowSolutions/1.0 (public business contact research)",
      },
    });
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      if (!location) return null;
      const next = publicUrl(new URL(location, current).toString());
      if (!next) return null;
      current = next;
      continue;
    }
    if (!response.ok || !(response.headers.get("content-type") ?? "").toLowerCase().includes("text/html")) return null;
    const html = (await response.text()).slice(0, 1_500_000);
    return { html, finalUrl: current };
  }
  return null;
}

function decodeHtml(value: string) {
  return value
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n: string) => String.fromCharCode(Number.parseInt(n, 16)))
    .replace(/&commat;|&#64;/gi, "@")
    .replace(/&period;|&#46;/gi, ".")
    .replace(/&amp;/gi, "&");
}

function cleanEmail(value: string, host: string): string | null {
  const email = decodeURIComponent(value).split("?")[0]?.trim().toLowerCase() ?? "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  if (/\.(?:png|jpe?g|gif|svg|webp|css|js)$/i.test(email)) return null;
  if (/^(?:noreply|no-reply|donotreply)@/i.test(email)) return null;
  const domain = host.replace(/^www\./, "");
  return email.endsWith(`@${domain}`) || email.split("@")[1]?.endsWith(`.${domain}`) ? email : null;
}

function cleanPhone(value: string): string | null {
  const phone = decodeURIComponent(value).replace(/^tel:/i, "").trim();
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 10 || digits.length > 15) return null;
  return phone.slice(0, 40);
}

function extractContacts(html: string, host: string) {
  const decoded = decodeHtml(html);
  const emails = new Set<string>();
  const phones = new Set<string>();
  for (const match of decoded.matchAll(/href=["']mailto:([^"'#]+)["']/gi)) {
    const found = cleanEmail(match[1] ?? "", host);
    if (found) emails.add(found);
  }
  for (const match of decoded.matchAll(EMAIL_PATTERN)) {
    const found = cleanEmail(match[0], host);
    if (found) emails.add(found);
  }
  for (const match of decoded.matchAll(/href=["'](tel:[^"']+)["']/gi)) {
    const found = cleanPhone(match[1] ?? "");
    if (found) phones.add(found);
  }
  for (const match of decoded.replace(/<script[\s\S]*?<\/script>/gi, " ").matchAll(PHONE_PATTERN)) {
    const found = cleanPhone(match[0]);
    if (found) phones.add(found);
  }
  return { emails: [...emails], phones: [...phones] };
}

function contactLinks(html: string, base: URL): URL[] {
  const links: URL[] = [];
  for (const match of html.matchAll(/<a\b[^>]*href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    const href = match[1] ?? "";
    const label = (match[2] ?? "").replace(/<[^>]+>/g, " ");
    if (!CONTACT_WORDS.test(`${href} ${label}`)) continue;
    const url = publicUrl(new URL(href, base).toString());
    if (url && url.hostname === base.hostname && !links.some((item) => item.href === url.href)) links.push(url);
    if (links.length === 4) break;
  }
  return links;
}

async function enrichOne(row: ProspectRow) {
  if (!row.website || (row.contact_email && row.phone)) return null;
  const start = publicUrl(row.website);
  if (!start) return null;
  try {
    const home = await fetchPublicHtml(start);
    if (!home) return null;
    const host = home.finalUrl.hostname.toLowerCase().replace(/^www\./, "");
    const found = extractContacts(home.html, host);
    const pages = contactLinks(home.html, home.finalUrl);
    for (const page of pages) {
      if (found.emails.length && found.phones.length) break;
      const result = await fetchPublicHtml(page).catch(() => null);
      if (!result) continue;
      const next = extractContacts(result.html, host);
      next.emails.forEach((value) => found.emails.push(value));
      next.phones.forEach((value) => found.phones.push(value));
    }
    const contactEmail = row.contact_email ?? found.emails[0] ?? null;
    const phone = row.phone ?? found.phones[0] ?? null;
    if (contactEmail === row.contact_email && phone === row.phone) return null;
    return { id: row.id, changes: { contact_email: contactEmail, phone }, foundEmail: !row.contact_email && Boolean(contactEmail), foundPhone: !row.phone && Boolean(phone) };
  } catch {
    return null;
  }
}

export function validateProspectEnrichmentInput(input: unknown) {
  const value = input as { prospectIds?: unknown; limit?: unknown };
  const prospectIds = Array.isArray(value?.prospectIds)
    ? value.prospectIds.filter((id): id is string => typeof id === "string").slice(0, 100)
    : [];
  const limit = Math.min(Math.max(Number(value?.limit) || 25, 1), 100);
  return { prospectIds, limit };
}

type LookupRow = ProspectRow & { location: string | null; address: string | null };

/**
 * Organizations added without a website can't be scanned, so we first ask the AI
 * for their official domain (plus any published main line / general inbox it
 * knows) and save that before the website scan runs.
 */
async function lookupMissingWebsites(rows: LookupRow[], supabaseAdmin: any) {
  const apiKey = process.env["LOVABLE_API_KEY"];
  const needing = rows.filter((row) => !row.website);
  if (!apiKey || !needing.length) return { rows, resolved: 0 };

  let resolved = 0;
  for (let index = 0; index < needing.length; index += 12) {
    const batch = needing.slice(index, index + 12);
    const prompt = [
      "For each organization below, return its official website domain and, only when you are confident it is publicly published, its main business phone line and general contact email address.",
      'Reply with JSON exactly like {"organizations":[{"name":"","website":"","phone":"","contact_email":""}]}.',
      "Use null for anything you are not confident about. Never invent a domain, phone number, or email address.",
      "Organizations:",
      ...batch.map((row) => `- ${row.name}${row.address || row.location ? ` (${row.address ?? row.location})` : ""}`),
    ].join("\n");

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              "You are a business directory assistant. You answer with valid JSON only — no commentary, no markdown fences, no refusals. Unknown details are returned as null.",
          },
          { role: "user", content: prompt },
        ],
      }),
    }).catch(() => null);
    if (!response?.ok) continue;

    let found: Array<Record<string, unknown>> = [];
    try {
      const payload = (await response.json()) as any;
      const parsed = JSON.parse(String(payload?.choices?.[0]?.message?.content ?? "").replace(/```json|```/g, "").trim());
      found = Array.isArray(parsed?.organizations) ? parsed.organizations : [];
    } catch {
      continue;
    }

    for (const entry of found) {
      const name = typeof entry["name"] === "string" ? entry["name"].trim().toLowerCase() : "";
      const target = batch.find((row) => row.name.trim().toLowerCase() === name);
      if (!target) continue;
      const site = typeof entry["website"] === "string" ? publicUrl(entry["website"].trim()) : null;
      const phone = typeof entry["phone"] === "string" ? cleanPhone(entry["phone"]) : null;
      const emailValue = typeof entry["contact_email"] === "string" ? entry["contact_email"].trim().toLowerCase() : "";
      const contactEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailValue) ? emailValue : null;

      const changes: Record<string, string> = {};
      if (site) changes["website"] = site.origin;
      if (!target.phone && phone) changes["phone"] = phone;
      if (!target.contact_email && contactEmail) changes["contact_email"] = contactEmail;
      if (!Object.keys(changes).length) continue;

      const { error } = await (supabaseAdmin.from("prospect_companies") as any).update(changes).eq("id", target.id);
      if (error) continue;
      if (site) {
        target.website = site.origin;
        resolved += 1;
      }
      if (changes["phone"]) target.phone = changes["phone"];
      if (changes["contact_email"]) target.contact_email = changes["contact_email"];
    }
  }
  return { rows, resolved };
}

export async function enrichProspectContactsHandler({ data, context }: { data: { prospectIds: string[]; limit: number }; context: OwnerContext }) {
  const { data: isOwner } = await context.supabase.rpc("is_platform_owner", { _user_id: context.userId });
  if (!isOwner) throw new Error("Forbidden");
  return enrichProspectContacts(data);
}

/** Contact enrichment core — shared by the owner console and the autopilot. */
export async function enrichProspectContacts(data: { prospectIds: string[]; limit: number }) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

  let query = (supabaseAdmin.from("prospect_companies") as any)
    .select("id, name, website, contact_email, phone, owner_email, owner_phone, location, address")
    .or("contact_email.is.null,phone.is.null")
    .order("created_at", { ascending: false })
    .limit(data.limit);
  if (data.prospectIds.length) query = query.in("id", data.prospectIds);
  const { data: records, error } = await query;
  if (error) throw new Error(error.message);
  const rows = ((records ?? []) as LookupRow[]).filter((row) => !row.contact_email || !row.phone);

  const { resolved: websitesFound } = await lookupMissingWebsites(rows, supabaseAdmin);

  let checked = 0;
  let updated = 0;
  let emailsFound = 0;
  let phonesFound = 0;
  const scannable = rows.filter((row) => row.website && (!row.contact_email || !row.phone));
  for (let index = 0; index < scannable.length; index += 4) {
    const results = await Promise.all(scannable.slice(index, index + 4).map(enrichOne));
    checked += results.length;
    for (const result of results) {
      if (!result) continue;
      const { error: updateError } = await (supabaseAdmin.from("prospect_companies") as any)
        .update(result.changes)
        .eq("id", result.id);
      if (!updateError) {
        updated += 1;
        if (result.foundEmail) emailsFound += 1;
        if (result.foundPhone) phonesFound += 1;
      }
    }
  }
  return { checked, updated, emailsFound, phonesFound, websitesFound };
}
