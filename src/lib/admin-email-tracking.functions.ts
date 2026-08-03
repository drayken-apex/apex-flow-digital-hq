import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

async function assertOwner(context: { supabase: any; userId: string }) {
  const { data } = await context.supabase.rpc("is_platform_owner", { _user_id: context.userId });
  if (!data) throw new Error("Forbidden");
}

export type EmailTrackingRow = {
  messageId: string;
  recipient: string;
  template: string;
  kind: "live" | "test";
  status: string;
  errorMessage: string | null;
  sentAt: string | null;
  fullName: string | null;
  position: string | null;
  roles: string[];
  firstOpenAt: string | null;
  lastOpenAt: string | null;
  openCount: number;
  firstClickAt: string | null;
  lastClickAt: string | null;
  clickCount: number;
};

/**
 * Delivery and engagement history for every password setup email, joined to who
 * the recipient is on the platform so the owner can tell workers from clients.
 */
export const listEmailTracking = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<EmailTrackingRow[]> => {
    await assertOwner(context as any);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const [{ data: logs }, { data: events }] = await Promise.all([
      (supabaseAdmin.from("email_send_log") as any)
        .select("message_id, template_name, recipient_email, status, error_message, created_at")
        .in("template_name", ["password-setup", "password-setup-test"])
        .order("created_at", { ascending: false })
        .limit(4000),
      (supabaseAdmin.from("email_engagement_events") as any)
        .select("message_id, event_type, created_at")
        .order("created_at", { ascending: true })
        .limit(8000),
    ]);

    // Latest status per message id — one email produces several log rows.
    const latest = new Map<string, any>();
    for (const row of (logs ?? []) as any[]) {
      const existing = latest.get(row.message_id);
      if (!existing) {
        latest.set(row.message_id, row);
        continue;
      }
      // Rows arrive newest-first, so keep the first one but prefer a terminal status.
      if (existing.status === "pending" && row.status !== "pending") {
        latest.set(row.message_id, { ...row, created_at: existing.created_at });
      }
    }

    type Agg = { opens: string[]; clicks: string[] };
    const agg = new Map<string, Agg>();
    for (const e of (events ?? []) as any[]) {
      const bucket = agg.get(e.message_id) ?? { opens: [], clicks: [] };
      if (e.event_type === "open") bucket.opens.push(e.created_at);
      else bucket.clicks.push(e.created_at);
      agg.set(e.message_id, bucket);
    }

    const emails = new Set(
      [...latest.values()].map((r) => String(r.recipient_email ?? "").toLowerCase()),
    );

    const users: any[] = [];
    for (let page = 1; page <= 20; page++) {
      const { data } = await supabaseAdmin.auth.admin.listUsers({ page, perPage: 200 });
      users.push(...(data?.users ?? []));
      if (!data?.users || data.users.length < 200) break;
    }
    const relevant = users.filter((u) => emails.has(String(u.email ?? "").toLowerCase()));

    const [{ data: roleRows }, { data: profiles }] = await Promise.all([
      supabaseAdmin.from("user_roles").select("user_id, role"),
      supabaseAdmin.from("profiles").select("id, full_name"),
    ]);
    const rolesById = new Map<string, string[]>();
    for (const r of (roleRows ?? []) as any[]) {
      const list = rolesById.get(r.user_id) ?? [];
      list.push(r.role as string);
      rolesById.set(r.user_id, list);
    }
    const nameById = new Map((profiles ?? []).map((p: any) => [p.id, p.full_name as string | null]));

    const byEmail = new Map<string, { fullName: string | null; position: string | null; roles: string[] }>();
    for (const u of relevant) {
      byEmail.set(String(u.email).toLowerCase(), {
        fullName: nameById.get(u.id) ?? (u.user_metadata?.full_name as string | null) ?? null,
        position: (u.user_metadata?.job_title as string | null) ?? null,
        roles: rolesById.get(u.id) ?? [],
      });
    }

    return [...latest.values()]
      .map((row): EmailTrackingRow => {
        const person = byEmail.get(String(row.recipient_email ?? "").toLowerCase());
        const bucket = agg.get(row.message_id) ?? { opens: [], clicks: [] };
        return {
          messageId: row.message_id,
          recipient: row.recipient_email ?? "—",
          template: row.template_name,
          kind: row.template_name === "password-setup-test" ? "test" : "live",
          status: row.status,
          errorMessage: row.error_message ?? null,
          sentAt: row.created_at ?? null,
          fullName: person?.fullName ?? null,
          position: person?.position ?? null,
          roles: person?.roles ?? [],
          firstOpenAt: bucket.opens[0] ?? null,
          lastOpenAt: bucket.opens[bucket.opens.length - 1] ?? null,
          openCount: bucket.opens.length,
          firstClickAt: bucket.clicks[0] ?? null,
          lastClickAt: bucket.clicks[bucket.clicks.length - 1] ?? null,
          clickCount: bucket.clicks.length,
        };
      })
      .sort((a, b) => (b.sentAt ?? "").localeCompare(a.sentAt ?? ""));
  });
