import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

async function assertOwner(context: { supabase: any; userId: string }) {
  const { data } = await context.supabase.rpc("is_platform_owner", { _user_id: context.userId });
  if (!data) throw new Error("Forbidden");
}

export type AccountEmailRow = {
  id: string;
  email: string;
  fullName: string | null;
  position: string | null;
  roles: string[];
  providers: string[];
  createdAt: string | null;
  lastSignInAt: string | null;
  emailConfirmedAt: string | null;
  passwordSet: boolean;
  lastEmailAt: string | null;
  lastEmailAction: string | null;
};

/**
 * Every account that exists on the platform — including ones that were invited
 * but never named or assigned a role yet.
 */
export const listAccountEmails = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<AccountEmailRow[]> => {
    await assertOwner(context as any);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const users: any[] = [];
    for (let page = 1; page <= 20; page++) {
      const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page, perPage: 200 });
      if (error) throw new Error(error.message);
      users.push(...(data?.users ?? []));
      if (!data?.users || data.users.length < 200) break;
    }

    const [{ data: roleRows }, { data: profiles }, { data: logs }] = await Promise.all([
      supabaseAdmin.from("user_roles").select("user_id, role"),
      supabaseAdmin.from("profiles").select("id, full_name"),
      supabaseAdmin
        .from("platform_audit_logs")
        .select("action, target_id, created_at")
        .in("action", ["send_account_invite", "send_password_reset", "reset_to_temp_password"])
        .order("created_at", { ascending: false })
        .limit(2000),
    ]);

    const rolesById = new Map<string, string[]>();
    for (const r of (roleRows ?? []) as any[]) {
      const list = rolesById.get(r.user_id) ?? [];
      list.push(r.role as string);
      rolesById.set(r.user_id, list);
    }
    const nameById = new Map((profiles ?? []).map((p: any) => [p.id, p.full_name as string | null]));
    const lastEmail = new Map<string, { at: string; action: string }>();
    for (const l of (logs ?? []) as any[]) {
      const key = String(l.target_id ?? "").toLowerCase();
      if (!key || lastEmail.has(key)) continue;
      lastEmail.set(key, { at: l.created_at as string, action: l.action as string });
    }

    return users
      .map((u) => {
        const hit = lastEmail.get(u.id) ?? lastEmail.get((u.email ?? "").toLowerCase());
        return {
          id: u.id as string,
          email: (u.email as string) ?? "",
          fullName: nameById.get(u.id) ?? (u.user_metadata?.full_name as string | null) ?? null,
          position: (u.user_metadata?.job_title as string | null) ?? null,
          roles: rolesById.get(u.id) ?? [],
          providers: ((u.identities ?? []) as any[]).map((i) => i.provider as string),
          createdAt: (u.created_at as string | null) ?? null,
          lastSignInAt: (u.last_sign_in_at as string | null) ?? null,
          emailConfirmedAt: (u.email_confirmed_at as string | null) ?? null,
          passwordSet: !!u.last_sign_in_at,
          lastEmailAt: hit?.at ?? null,
          lastEmailAction: hit?.action ?? null,
        };
      })
      .sort((a, b) => (a.email > b.email ? 1 : -1));
  });

/** Sends a branded password reset link to an existing account. */
export const sendPasswordResetEmail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const i = input as { email?: string; redirectTo?: string };
    if (!i?.email || !/.+@.+\..+/.test(i.email)) throw new Error("Enter a valid email address");
    if (!i.redirectTo) throw new Error("Missing redirect target");
    return { email: i.email.trim().toLowerCase(), redirectTo: i.redirectTo };
  })
  .handler(async ({ data, context }) => {
    await assertOwner(context as any);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: link, error } = await supabaseAdmin.auth.admin.generateLink({
      type: "recovery",
      email: data.email,
      options: { redirectTo: data.redirectTo },
    });
    if (error) throw new Error(error.message);
    const actionUrl = link?.properties?.action_link ?? null;
    if (!actionUrl) throw new Error("Could not generate a reset link for that account");

    const { data: roleRows } = await supabaseAdmin
      .from("user_roles")
      .select("role")
      .eq("user_id", link?.user?.id ?? "");
    const roles = ((roleRows ?? []) as any[]).map((r) => r.role as string);
    const role = roles.includes("customer") ? "customer" : roles[0] ?? "employee";

    const { sendAccountSetupEmail } = await import("./account-email-send.server");
    const result = await sendAccountSetupEmail({
      email: data.email,
      fullName: (link?.user?.user_metadata?.full_name as string | null) ?? null,
      role,
      position: (link?.user?.user_metadata?.job_title as string | null) ?? null,
      actionUrl,
    });

    await supabaseAdmin.rpc("log_platform_action", {
      _action: "send_password_reset",
      _target_type: "user",
      _target_id: link?.user?.id ?? data.email,
      _metadata: { email: data.email, queued: result.queued },
    });

    if (!result.queued) throw new Error(result.reason ?? "Could not queue that reset email");
    return { ok: true };
  });
