import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const ROLES = ["admin", "manager", "employee", "partner", "customer"] as const;
export type AccountRole = (typeof ROLES)[number];
const OWNER_ONLY: AccountRole[] = ["admin", "manager"];

export const sendAccountEmail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const i = input as {
      email?: string;
      redirectTo?: string;
      action?: string;
      role?: string;
      position?: string;
      fullName?: string;
    };
    if (!i?.email || !/.+@.+\..+/.test(i.email)) throw new Error("Enter a valid email address");
    if (!i.redirectTo || typeof i.redirectTo !== "string") throw new Error("Missing redirect target");
    const action = i.action === "temp_password" ? "temp_password" : "set_password";
    const role = ROLES.includes(i.role as AccountRole) ? (i.role as AccountRole) : null;
    if (!role) throw new Error("Choose whether this account is a team member or a customer");
    return {
      email: i.email.trim().toLowerCase(),
      redirectTo: i.redirectTo,
      action,
      role,
      position: typeof i.position === "string" && i.position.trim() ? i.position.trim().slice(0, 120) : null,
      fullName: typeof i.fullName === "string" && i.fullName.trim() ? i.fullName.trim().slice(0, 120) : null,
    } as const;
  })
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const [{ data: isAdmin }, { data: isOwner }] = await Promise.all([
      supabase.rpc("has_role", { _user_id: userId, _role: "admin" }),
      supabase.rpc("is_platform_owner", { _user_id: userId }),
    ]);
    if (!isAdmin && !isOwner) throw new Error("Forbidden");
    if (OWNER_ONLY.includes(data.role) && !isOwner) {
      throw new Error("Only the platform owner can create manager or administrator accounts");
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: list } = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    const match = list?.users?.find((u) => u.email?.toLowerCase() === data.email);

    // Applies the chosen account type + position to the account so nobody lands
    // in the wrong workspace after they set their password.
    const applyProfile = async (targetId: string) => {
      const metadata: Record<string, string> = {};
      if (data.position) metadata["job_title"] = data.position;
      if (data.fullName) metadata["full_name"] = data.fullName;
      if (Object.keys(metadata).length) {
        await supabaseAdmin.auth.admin.updateUserById(targetId, { user_metadata: metadata });
      }
      await supabaseAdmin
        .from("user_roles")
        .upsert({ user_id: targetId, role: data.role }, { onConflict: "user_id,role" });
      // A person is either internal or a client, never both.
      const opposites: AccountRole[] =
        data.role === "customer" ? ["employee", "manager", "admin", "partner"] : ["customer"];
      await supabaseAdmin.from("user_roles").delete().eq("user_id", targetId).in("role", opposites);
      if (data.fullName) {
        await supabaseAdmin
          .from("profiles")
          .upsert({ id: targetId, full_name: data.fullName }, { onConflict: "id" });
      }
    };

    if (data.action === "temp_password") {
      if (!match) throw new Error("No account exists with that email yet — send a password setup email first");
      const temp = process.env["DEFAULT_TEMP_PASSWORD"];
      if (!temp) throw new Error("No default temporary password is configured");
      const { error } = await supabaseAdmin.auth.admin.updateUserById(match.id, { password: temp });
      if (error) throw new Error(error.message);
      await applyProfile(match.id);
      await supabaseAdmin.rpc("log_platform_action", {
        _action: "reset_to_temp_password",
        _target_type: "user",
        _target_id: match.id,
        _metadata: { email: data.email, role: data.role, position: data.position },
      });
      return { ok: true, mode: "temp_password" as const, existing: true };
    }

    let targetId = match?.id ?? null;

    // A single-use action link is generated here and delivered through our own
    // branded template, so the owner preview matches what recipients receive.
    let actionLink: string | null = null;
    if (match) {
      const { data: link, error } = await supabaseAdmin.auth.admin.generateLink({
        type: "recovery",
        email: data.email,
        options: { redirectTo: data.redirectTo },
      });
      if (error) throw new Error(error.message);
      actionLink = link?.properties?.action_link ?? null;
    } else {
      const { data: link, error } = await supabaseAdmin.auth.admin.generateLink({
        type: "invite",
        email: data.email,
        options: {
          redirectTo: data.redirectTo,
          data: {
            ...(data.position ? { job_title: data.position } : {}),
            ...(data.fullName ? { full_name: data.fullName } : {}),
          },
        },
      });
      if (error) throw new Error(error.message);
      actionLink = link?.properties?.action_link ?? null;
      targetId = link?.user?.id ?? null;
    }

    if (targetId) await applyProfile(targetId);

    if (actionLink) {
      const { sendAccountSetupEmail } = await import("./account-email-send.server");
      await sendAccountSetupEmail({
        email: data.email,
        fullName: data.fullName,
        role: data.role,
        position: data.position,
        actionUrl: actionLink,
      });
    }

    await supabaseAdmin.rpc("log_platform_action", {
      _action: match ? "send_password_reset" : "send_account_invite",
      _target_type: "user",
      _target_id: targetId ?? data.email,
      _metadata: { email: data.email, role: data.role, position: data.position },
    });

    return { ok: true, mode: "set_password" as const, existing: !!match };
  });

export type TeamAccountRow = {
  id: string;
  email: string;
  fullName: string | null;
  position: string | null;
  roles: string[];
  lastSignInAt: string | null;
  createdAt: string | null;
  lastEmailAt: string | null;
  lastEmailAction: string | null;
};

/** Roster of every account with the last setup/reset email we sent them. */
export const listTeamAccounts = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<TeamAccountRow[]> => {
    const { supabase, userId } = context;
    const [{ data: isAdmin }, { data: isOwner }] = await Promise.all([
      supabase.rpc("has_role", { _user_id: userId, _role: "admin" }),
      supabase.rpc("is_platform_owner", { _user_id: userId }),
    ]);
    if (!isAdmin && !isOwner) throw new Error("Forbidden");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const users: any[] = [];
    for (let page = 1; page <= 10; page++) {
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
          lastSignInAt: (u.last_sign_in_at as string | null) ?? null,
          createdAt: (u.created_at as string | null) ?? null,
          lastEmailAt: hit?.at ?? null,
          lastEmailAction: hit?.action ?? null,
        };
      })
      .sort((a, b) => (a.email > b.email ? 1 : -1));
  });
