import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const sendAccountEmail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const i = input as { email?: string; redirectTo?: string; action?: string };
    if (!i?.email || !/.+@.+\..+/.test(i.email)) throw new Error("Enter a valid email address");
    if (!i.redirectTo || typeof i.redirectTo !== "string") throw new Error("Missing redirect target");
    const action = i.action === "temp_password" ? "temp_password" : "set_password";
    return { email: i.email.trim().toLowerCase(), redirectTo: i.redirectTo, action } as const;
  })
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const [{ data: isAdmin }, { data: isOwner }] = await Promise.all([
      supabase.rpc("has_role", { _user_id: userId, _role: "admin" }),
      supabase.rpc("is_platform_owner", { _user_id: userId }),
    ]);
    if (!isAdmin && !isOwner) throw new Error("Forbidden");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: list } = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    const match = list?.users?.find((u) => u.email?.toLowerCase() === data.email);

    if (data.action === "temp_password") {
      if (!match) throw new Error("No account exists with that email yet — send a password setup email first");
      const temp = process.env["DEFAULT_TEMP_PASSWORD"];
      if (!temp) throw new Error("No default temporary password is configured");
      const { error } = await supabaseAdmin.auth.admin.updateUserById(match.id, { password: temp });
      if (error) throw new Error(error.message);
      await supabaseAdmin.rpc("log_platform_action", {
        _action: "reset_to_temp_password",
        _target_type: "user",
        _target_id: match.id,
        _metadata: { email: data.email },
      });
      return { ok: true, mode: "temp_password" as const, existing: true };
    }

    if (match) {
      const { error } = await supabaseAdmin.auth.admin.generateLink({
        type: "recovery",
        email: data.email,
        options: { redirectTo: data.redirectTo },
      });
      if (error) throw new Error(error.message);
    } else {
      const { error } = await supabaseAdmin.auth.admin.inviteUserByEmail(data.email, {
        redirectTo: data.redirectTo,
      });
      if (error) throw new Error(error.message);
    }

    await supabaseAdmin.rpc("log_platform_action", {
      _action: match ? "send_password_reset" : "send_account_invite",
      _target_type: "user",
      _target_id: match?.id ?? data.email,
      _metadata: { email: data.email },
    });

    return { ok: true, mode: "set_password" as const, existing: !!match };
  });
