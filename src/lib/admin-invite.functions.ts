import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

type PlatformRole = "customer" | "employee" | "manager" | "admin";

type InviteInput = {
  organizationId?: string;
  email: string;
  fullName?: string;
  platformRole: PlatformRole;
  position: string;
  redirectTo: string;
};

const ROLES: PlatformRole[] = ["customer", "employee", "manager", "admin"];

function validate(input: unknown): InviteInput {
  const i = input as Partial<InviteInput>;
  if (!i || typeof i !== "object") throw new Error("Invalid input");
  if (!i.email || typeof i.email !== "string" || !/.+@.+\..+/.test(i.email)) throw new Error("Valid email required");
  if (!i.redirectTo || typeof i.redirectTo !== "string") throw new Error("redirectTo required");
  if (!i.platformRole || !ROLES.includes(i.platformRole)) throw new Error("Select an access level");
  if (!i.position || typeof i.position !== "string" || i.position.trim().length < 2) throw new Error("Select a position or job title");
  if (i.position.length > 80) throw new Error("Position must be under 80 characters");
  if (i.platformRole === "customer" && !i.organizationId) throw new Error("Client contacts must be attached to an organization");
  return {
    organizationId: typeof i.organizationId === "string" && i.organizationId ? i.organizationId : undefined,
    email: i.email.trim().toLowerCase(),
    fullName: i.fullName?.trim() || undefined,
    platformRole: i.platformRole,
    position: i.position.trim(),
    redirectTo: i.redirectTo,
  };
}

export const inviteOrganizationUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(validate)
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    const [{ data: isAdmin }, { data: isOwner }] = await Promise.all([
      supabase.rpc("has_role", { _user_id: userId, _role: "admin" }),
      supabase.rpc("is_platform_owner", { _user_id: userId }),
    ]);
    if (!isAdmin && !isOwner) throw new Error("Forbidden");

    // Elevated roles can only be granted by the platform owner.
    if ((data.platformRole === "admin" || data.platformRole === "manager") && !isOwner) {
      throw new Error("Only the platform owner can grant manager or administrator access");
    }

    let orgName: string | null = null;
    if (data.organizationId) {
      const { data: org, error: orgErr } = await supabase
        .from("organizations")
        .select("id, name")
        .eq("id", data.organizationId)
        .maybeSingle();
      if (orgErr || !org) throw new Error("Organization not found");
      orgName = org.name;
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    let invitedUserId: string | null = null;
    const { data: existing } = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 200 });
    const match = existing?.users?.find((u) => u.email?.toLowerCase() === data.email);
    if (match) {
      invitedUserId = match.id;
      await supabaseAdmin.auth.admin.updateUserById(match.id, {
        user_metadata: {
          ...(match.user_metadata ?? {}),
          ...(data.fullName ? { full_name: data.fullName } : {}),
          job_title: data.position,
        },
      });
      await supabaseAdmin.auth.admin.generateLink({
        type: "recovery",
        email: data.email,
        options: { redirectTo: data.redirectTo },
      });
    } else {
      const { data: inv, error: invErr } = await supabaseAdmin.auth.admin.inviteUserByEmail(data.email, {
        redirectTo: data.redirectTo,
        data: {
          job_title: data.position,
          ...(data.fullName ? { full_name: data.fullName } : {}),
        },
      });
      if (invErr || !inv?.user) throw new Error(invErr?.message ?? "Failed to invite user");
      invitedUserId = inv.user.id;
    }

    if (!invitedUserId) throw new Error("Could not resolve invited user");

    if (data.fullName) {
      await supabaseAdmin
        .from("profiles")
        .update({ full_name: data.fullName })
        .eq("id", invitedUserId);
    }

    const isInternal = data.platformRole !== "customer";

    if (data.organizationId) {
      if (isInternal) {
        await supabaseAdmin
          .from("organization_employees")
          .upsert(
            { organization_id: data.organizationId, user_id: invitedUserId, role_label: data.position },
            { onConflict: "organization_id,user_id" },
          );
      } else {
        await supabaseAdmin
          .from("organization_members")
          .upsert(
            { organization_id: data.organizationId, user_id: invitedUserId, member_role: "member" },
            { onConflict: "organization_id,user_id" },
          );
      }
    }

    await supabaseAdmin
      .from("user_roles")
      .upsert({ user_id: invitedUserId, role: data.platformRole }, { onConflict: "user_id,role" });

    if (data.organizationId) {
      await supabaseAdmin.from("organization_timeline").insert({
        organization_id: data.organizationId,
        actor_id: userId,
        event_type: "note_added",
        description: `${data.position} access created for ${data.email}`,
        metadata: {
          event: "portal_access_created",
          user_id: invitedUserId,
          email: data.email,
          position: data.position,
          platform_role: data.platformRole,
        },
      });
    }

    await supabaseAdmin.rpc("log_platform_action", {
      _action: "invite_user",
      _target_type: "user",
      _target_id: invitedUserId,
      _metadata: {
        email: data.email,
        position: data.position,
        platform_role: data.platformRole,
        organization_id: data.organizationId ?? null,
      },
    });

    await supabaseAdmin.rpc("notify_admins", {
      _type: "new_message",
      _title: `${data.position} invite sent to ${data.email}`,
      _body: orgName ? `Invited to ${orgName} as ${data.platformRole}` : `Invited to the Apex team as ${data.platformRole}`,
      _metadata: { user_id: invitedUserId, organization_id: data.organizationId ?? null, position: data.position },
      ...(data.organizationId ? { _organization_id: data.organizationId } : {}),
    });

    return { ok: true, userId: invitedUserId, existing: !!match, position: data.position, platformRole: data.platformRole };
  });
