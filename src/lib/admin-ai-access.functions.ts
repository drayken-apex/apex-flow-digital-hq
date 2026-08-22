import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

function email(input: unknown): string {
  const value = typeof input === "string" ? input.trim().toLowerCase() : "";
  if (!/.+@.+\..+/.test(value)) throw new Error("Enter a valid email address");
  return value.slice(0, 200);
}

async function assertOwner(context: any) {
  const { data: isOwner } = await context.supabase.rpc("is_platform_owner", {
    _user_id: context.userId,
  });
  if (!isOwner) throw new Error("Forbidden");
}

/** Owner-only: authorizes one account for Apex AI builder (coding) mode. */
export const grantBuilderAccess = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const i = (input ?? {}) as Record<string, unknown>;
    return {
      email: email(i["email"]),
      tier: i["tier"] === "unrestricted" ? "unrestricted" : "standard",
      note: typeof i["note"] === "string" ? i["note"].trim().slice(0, 400) || null : null,
    };
  })
  .handler(async ({ data, context }) => {
    await assertOwner(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Find the auth account for that address.
    let userId: string | null = null;
    for (let page = 1; page <= 10 && !userId; page += 1) {
      const { data: list, error } = await supabaseAdmin.auth.admin.listUsers({ page, perPage: 200 });
      if (error) throw new Error(error.message);
      userId = list.users.find((u) => (u.email ?? "").toLowerCase() === data.email)?.id ?? null;
      if (list.users.length < 200) break;
    }
    if (!userId)
      throw new Error("No account uses that email yet — send them a password setup email first.");

    const { error } = await (supabaseAdmin.from("ai_builder_access") as any).upsert(
      {
        user_id: userId,
        email: data.email,
        enabled: true,
        tier: data.tier,
        note: data.note,
        granted_by: context.userId,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" },
    );
    if (error) throw new Error(error.message);
    return { ok: true, userId };
  });

/** Owner-only: turns builder mode on or off for an authorized account. */
export const setBuilderAccessEnabled = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const i = (input ?? {}) as Record<string, unknown>;
    const userId = typeof i["userId"] === "string" ? i["userId"] : "";
    if (!userId) throw new Error("Missing account");
    return { userId, enabled: i["enabled"] !== false };
  })
  .handler(async ({ data, context }) => {
    await assertOwner(context);
    const { error } = await (context.supabase.from("ai_builder_access") as any)
      .update({ enabled: data.enabled })
      .eq("user_id", data.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/** Owner-only: removes builder authorization entirely. */
export const revokeBuilderAccess = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const userId = typeof (input as any)?.userId === "string" ? (input as any).userId : "";
    if (!userId) throw new Error("Missing account");
    return { userId };
  })
  .handler(async ({ data, context }) => {
    await assertOwner(context);
    const { error } = await context.supabase
      .from("ai_builder_access")
      .delete()
      .eq("user_id", data.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export type AuditRow = {
  user_id: string;
  email: string | null;
  enabled: boolean;
  tier: string;
  note: string | null;
  created_at: string;
  updated_at: string | null;
  /** Verification */
  accountExists: boolean;
  accountEmail: string | null;
  emailMatches: boolean;
  emailConfirmed: boolean;
  lastSignInAt: string | null;
  /** Effective access */
  roles: string[];
  isOwner: boolean;
  isManager: boolean;
  effectiveMode: "builder" | "assistant";
  effectiveModel: string;
  permissions: Array<{ key: string; label: string; category: string }>;
  issues: string[];
};

/**
 * Owner-only: verifies every authorized builder account against the real auth
 * records and returns the permissions each one actually has today.
 */
export const auditBuilderAccess = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertOwner(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { resolveModel } = await import("@/lib/apex-ai.server");

    const { data: grants, error } = await (context.supabase.from("ai_builder_access") as any)
      .select("user_id, email, enabled, tier, note, created_at, updated_at")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    const rows = (grants ?? []) as Array<Record<string, any>>;
    if (rows.length === 0) return { rows: [] as AuditRow[], checkedAt: new Date().toISOString() };

    const ids = rows.map((r) => r.user_id as string);

    const [{ data: roleRows }, { data: permRows }] = await Promise.all([
      (context.supabase.from("user_roles") as any).select("user_id, role").in("user_id", ids),
      (context.supabase.from("role_permissions") as any)
        .select("role, permission_key, label, category, allowed")
        .eq("allowed", true),
    ]);

    const rolesByUser = new Map<string, string[]>();
    for (const r of (roleRows ?? []) as Array<Record<string, any>>) {
      const list = rolesByUser.get(r.user_id) ?? [];
      list.push(String(r.role));
      rolesByUser.set(r.user_id, list);
    }

    const permsByRole = new Map<string, Array<{ key: string; label: string; category: string }>>();
    for (const p of (permRows ?? []) as Array<Record<string, any>>) {
      const list = permsByRole.get(String(p.role)) ?? [];
      list.push({
        key: String(p.permission_key),
        label: String(p.label ?? p.permission_key),
        category: String(p.category ?? "general"),
      });
      permsByRole.set(String(p.role), list);
    }

    const authUsers = new Map<string, { email: string | null; confirmed: boolean; lastSignIn: string | null }>();
    for (const id of ids) {
      const { data: found } = await supabaseAdmin.auth.admin.getUserById(id);
      const user = found?.user;
      if (user) {
        authUsers.set(id, {
          email: user.email ?? null,
          confirmed: !!user.email_confirmed_at,
          lastSignIn: user.last_sign_in_at ?? null,
        });
      }
    }

    const audited: AuditRow[] = rows.map((r) => {
      const id = r.user_id as string;
      const auth = authUsers.get(id) ?? null;
      const roles = rolesByUser.get(id) ?? [];
      const isOwner = roles.includes("owner") || roles.includes("admin");
      const isManager = roles.includes("manager");
      const tier = r.tier === "unrestricted" ? "unrestricted" : "standard";
      const canBuild = !!r.enabled && !!auth;
      const resolved = resolveModel("builder", { canBuild, tier: tier as any });

      const permMap = new Map<string, { key: string; label: string; category: string }>();
      for (const role of roles) {
        for (const p of permsByRole.get(role) ?? []) permMap.set(p.key, p);
      }

      const issues: string[] = [];
      if (!auth) issues.push("No account exists for this record anymore — revoke it.");
      else {
        if (r.email && auth.email && r.email.toLowerCase() !== auth.email.toLowerCase())
          issues.push(`Email changed to ${auth.email} — re-authorize to keep records straight.`);
        if (!auth.confirmed) issues.push("They have not finished setting their password yet.");
        if (!auth.lastSignIn) issues.push("They have never signed in.");
      }
      if (!r.enabled) issues.push("Paused — builder mode is off for this account.");
      if (roles.length === 0) issues.push("No workspace role assigned yet.");

      return {
        user_id: id,
        email: (r.email as string | null) ?? null,
        enabled: !!r.enabled,
        tier,
        note: (r.note as string | null) ?? null,
        created_at: String(r.created_at),
        updated_at: (r.updated_at as string | null) ?? null,
        accountExists: !!auth,
        accountEmail: auth?.email ?? null,
        emailMatches: !!auth && (!r.email || (auth.email ?? "").toLowerCase() === String(r.email).toLowerCase()),
        emailConfirmed: !!auth?.confirmed,
        lastSignInAt: auth?.lastSignIn ?? null,
        roles,
        isOwner,
        isManager,
        effectiveMode: resolved.mode,
        effectiveModel: resolved.model,
        permissions: Array.from(permMap.values()).sort((a, b) =>
          a.category === b.category ? a.label.localeCompare(b.label) : a.category.localeCompare(b.category),
        ),
        issues,
      };
    });

    return { rows: audited, checkedAt: new Date().toISOString() };
  });

/** Owner-only: changes the builder depth (standard / unrestricted) for an account. */
export const setBuilderAccessTier = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const i = (input ?? {}) as Record<string, unknown>;
    const userId = typeof i["userId"] === "string" ? i["userId"] : "";
    if (!userId) throw new Error("Missing account");
    return { userId, tier: i["tier"] === "unrestricted" ? "unrestricted" : "standard" };
  })
  .handler(async ({ data, context }) => {
    await assertOwner(context);
    const { error } = await (context.supabase.from("ai_builder_access") as any)
      .update({ tier: data.tier, updated_at: new Date().toISOString() })
      .eq("user_id", data.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
