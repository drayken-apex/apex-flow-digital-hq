/** Duplicate cleanup for the prospect list — server-only. */

const normalizeKey = (name: string, website: string | null) => {
  const host = (website ?? "")
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .split("/")[0];
  return host || name.trim().toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
};

const richness = (r: Record<string, any>) =>
  [
    "website",
    "phone",
    "contact_email",
    "owner_name",
    "owner_email",
    "owner_phone",
    "address",
    "location",
    "fit_score",
  ].filter((k) => r[k] !== null && r[k] !== undefined && r[k] !== "").length +
  (Array.isArray(r["managers"]) && r["managers"].length ? 1 : 0) +
  (r["call_status"] && r["call_status"] !== "not_called" ? 5 : 0) +
  (r["notes"] ? 2 : 0);

/**
 * Removes duplicate organizations, keeping the most complete row for each
 * website/name. Runs after every research sweep so rescans self-clean.
 */
export async function purgeDuplicateProspects(supabaseAdmin: any): Promise<number> {
  const { data } = await supabaseAdmin
    .from("prospect_companies")
    .select("*")
    .order("created_at", { ascending: true });
  const all = (data ?? []) as Array<Record<string, any>>;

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
