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
