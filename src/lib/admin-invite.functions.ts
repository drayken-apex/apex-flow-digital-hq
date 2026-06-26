import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

type InviteInput = {
  organizationId: string;
  email: string;
  fullName?: string;
  redirectTo: string;
};

function validate(input: unknown): InviteInput {
  const i = input as Partial<InviteInput>;
  if (!i || typeof i !== "object") throw new Error("Invalid input");
  if (!i.organizationId || typeof i.organizationId !== "string") throw new Error("organizationId required");
  if (!i.email || typeof i.email !== "string" || !/.+@.+\..+/.test(i.email)) throw new Error("Valid email required");
  if (!i.redirectTo || typeof i.redirectTo !== "string") throw new Error("redirectTo required");
  return {
    organizationId: i.organizationId,
    email: i.email.trim().toLowerCase(),
    fullName: i.fullName?.trim() || undefined,
    redirectTo: i.redirectTo,
  };
}

export const inviteOrganizationUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(validate)
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    // Only admins
    const { data: isAdmin } = await supabase.rpc("has_role", {
      _user_id: userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Forbidden");

    // Verify org exists
    const { data: org, error: orgErr } = await supabase
      .from("organizations")
      .select("id, name")
      .eq("id", data.organizationId)
      .maybeSingle();
    if (orgErr || !org) throw new Error("Organization not found");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Try to find existing user
    let invitedUserId: string | null = null;
    const { data: existing } = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 200 });
    const match = existing?.users?.find((u) => u.email?.toLowerCase() === data.email);
    if (match) {
      invitedUserId = match.id;
      // Send password reset link so they can set/reset their password
      await supabaseAdmin.auth.admin.generateLink({
        type: "recovery",
        email: data.email,
        options: { redirectTo: data.redirectTo },
      });
    } else {
      const { data: inv, error: invErr } = await supabaseAdmin.auth.admin.inviteUserByEmail(data.email, {
        redirectTo: data.redirectTo,
        data: data.fullName ? { full_name: data.fullName } : undefined,
      });
      if (invErr || !inv?.user) throw new Error(invErr?.message ?? "Failed to invite user");
      invitedUserId = inv.user.id;
    }

    if (!invitedUserId) throw new Error("Could not resolve invited user");

    // Link to organization (idempotent)
    await supabaseAdmin
      .from("organization_members")
      .upsert(
        { organization_id: data.organizationId, user_id: invitedUserId, member_role: "member" },
        { onConflict: "organization_id,user_id" },
      );

    // Ensure customer role
    await supabaseAdmin
      .from("user_roles")
      .upsert({ user_id: invitedUserId, role: "customer" }, { onConflict: "user_id,role" });

    // Timeline event
    await supabaseAdmin.from("organization_timeline").insert({
      organization_id: data.organizationId,
      actor_id: userId,
      event_type: "note_added",
      description: `Portal access created for ${data.email}`,
      metadata: { event: "portal_access_created", user_id: invitedUserId, email: data.email },
    });

    // Notify admins
    await supabaseAdmin.rpc("notify_admins", {
      _type: "new_message",
      _title: `Portal invite sent to ${data.email}`,
      _body: `Invited to ${org.name}`,
      _metadata: { user_id: invitedUserId, organization_id: data.organizationId },
      _organization_id: data.organizationId,
    });

    return { ok: true, userId: invitedUserId, existing: !!match };
  });
