import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type ManagedRole = "platform_owner" | "admin" | "manager" | "employee" | "partner" | "customer";

const ASSIGNABLE: ManagedRole[] = ["admin", "manager", "employee", "partner", "customer"];
const OWNER_ONLY: ManagedRole[] = ["admin", "manager"];

export type PlatformUserRow = {
  id: string;
  email: string;
  fullName: string | null;
  position: string | null;
  lastSignInAt: string | null;
  createdAt: string | null;
  roles: ManagedRole[];
  organizations: { id: string; name: string }[];
};

async function assertConsoleAccess(context: { supabase: any; userId: string }) {
  const [{ data: isAdmin }, { data: isOwner }] = await Promise.all([
    context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" }),
    context.supabase.rpc("is_platform_owner", { _user_id: context.userId }),
  ]);
  if (!isAdmin && !isOwner) throw new Error("Forbidden");
  return { isOwner: !!isOwner };
}

async function loadAuthUsers() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const users: any[] = [];
  for (let page = 1; page <= 10; page++) {
    const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw new Error(error.message);
    users.push(...(data?.users ?? []));
    if (!data?.users || data.users.length < 200) break;
  }
  return { supabaseAdmin, users };
}

export const listPlatformUsers = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<PlatformUserRow[]> => {
    await assertConsoleAccess(context as any);
    const { supabaseAdmin, users } = await loadAuthUsers();

    const [{ data: roleRows }, { data: profiles }, { data: members }, { data: employees }, { data: orgs }] =
      await Promise.all([
        supabaseAdmin.from("user_roles").select("user_id, role"),
        supabaseAdmin.from("profiles").select("id, full_name"),
        supabaseAdmin.from("organization_members").select("organization_id, user_id"),
        supabaseAdmin.from("organization_employees").select("organization_id, user_id, role_label"),
        supabaseAdmin.from("organizations").select("id, name"),
      ]);

    const orgName = new Map((orgs ?? []).map((o: any) => [o.id, o.name as string]));
    const nameById = new Map((profiles ?? []).map((p: any) => [p.id, p.full_name as string | null]));
    const rolesById = new Map<string, ManagedRole[]>();
    for (const r of roleRows ?? []) {
      const list = rolesById.get((r as any).user_id) ?? [];
      list.push((r as any).role);
      rolesById.set((r as any).user_id, list);
    }
    const orgsById = new Map<string, { id: string; name: string }[]>();
    const push = (uid: string, oid: string) => {
      const list = orgsById.get(uid) ?? [];
      if (!list.some((o) => o.id === oid)) list.push({ id: oid, name: orgName.get(oid) ?? "Organization" });
      orgsById.set(uid, list);
    };
    for (const m of members ?? []) push((m as any).user_id, (m as any).organization_id);
    for (const e of employees ?? []) push((e as any).user_id, (e as any).organization_id);
    const labelById = new Map(
      (employees ?? []).map((e: any) => [e.user_id, (e.role_label as string | null) ?? null]),
    );

    return users
      .map((u) => ({
        id: u.id as string,
        email: (u.email as string) ?? "",
        fullName: nameById.get(u.id) ?? (u.user_metadata?.full_name as string | null) ?? null,
        position: (u.user_metadata?.job_title as string | null) ?? labelById.get(u.id) ?? null,
        lastSignInAt: (u.last_sign_in_at as string | null) ?? null,
        createdAt: (u.created_at as string | null) ?? null,
        roles: rolesById.get(u.id) ?? [],
        organizations: orgsById.get(u.id) ?? [],
      }))
      .sort((a, b) => (a.email > b.email ? 1 : -1));
  });

export type PlatformUserDetail = PlatformUserRow & {
  phone: string | null;
  projects: { id: string; name: string }[];
  allOrganizations: { id: string; name: string }[];
  allProjects: { id: string; name: string; organization_id: string | null }[];
  permissions: { role: ManagedRole; permission_key: string; allowed: boolean }[];
  callerIsOwner: boolean;
};

export const getPlatformUser = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const id = (input as { userId?: string })?.userId;
    if (!id || typeof id !== "string") throw new Error("userId required");
    return { userId: id };
  })
  .handler(async ({ data, context }): Promise<PlatformUserDetail> => {
    const { isOwner } = await assertConsoleAccess(context as any);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: authUser, error: authErr } = await supabaseAdmin.auth.admin.getUserById(data.userId);
    if (authErr || !authUser?.user) throw new Error("User not found");
    const u = authUser.user;

    const [
      { data: profile },
      { data: roleRows },
      { data: members },
      { data: employees },
      { data: projEmployees },
      { data: orgs },
      { data: projects },
      { data: perms },
    ] = await Promise.all([
      supabaseAdmin.from("profiles").select("full_name, phone").eq("id", data.userId).maybeSingle(),
      supabaseAdmin.from("user_roles").select("role").eq("user_id", data.userId),
      supabaseAdmin.from("organization_members").select("organization_id").eq("user_id", data.userId),
      supabaseAdmin
        .from("organization_employees")
        .select("organization_id, role_label")
        .eq("user_id", data.userId),
      supabaseAdmin.from("project_employees").select("project_id").eq("user_id", data.userId),
      supabaseAdmin.from("organizations").select("id, name").order("name"),
      supabaseAdmin.from("organization_projects").select("id, name, organization_id").order("name"),
      supabaseAdmin.from("role_permissions").select("role, permission_key, allowed"),
    ]);

    const orgName = new Map((orgs ?? []).map((o: any) => [o.id, o.name as string]));
    const orgIds = new Set<string>();
    for (const m of members ?? []) orgIds.add((m as any).organization_id);
    for (const e of employees ?? []) orgIds.add((e as any).organization_id);
    const projName = new Map((projects ?? []).map((p: any) => [p.id, p.name as string]));
    const projIds = (projEmployees ?? []).map((p: any) => p.project_id as string);

    return {
      id: u.id,
      email: u.email ?? "",
      fullName: (profile as any)?.full_name ?? (u.user_metadata?.full_name as string | null) ?? null,
      phone: (profile as any)?.phone ?? null,
      position:
        (u.user_metadata?.job_title as string | null) ??
        ((employees ?? [])[0] as any)?.role_label ??
        null,
      lastSignInAt: u.last_sign_in_at ?? null,
      createdAt: u.created_at ?? null,
      roles: ((roleRows ?? []) as any[]).map((r) => r.role as ManagedRole),
      organizations: [...orgIds].map((id) => ({ id, name: orgName.get(id) ?? "Organization" })),
      projects: projIds.map((id) => ({ id, name: projName.get(id) ?? "Project" })),
      allOrganizations: ((orgs ?? []) as any[]).map((o) => ({ id: o.id, name: o.name })),
      allProjects: ((projects ?? []) as any[]).map((p) => ({
        id: p.id,
        name: p.name,
        organization_id: p.organization_id ?? null,
      })),
      permissions: ((perms ?? []) as any[]).map((p) => ({
        role: p.role as ManagedRole,
        permission_key: p.permission_key as string,
        allowed: !!p.allowed,
      })),
      callerIsOwner: isOwner,
    };
  });

export const setUserRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const i = input as { userId?: string; role?: ManagedRole; grant?: boolean };
    if (!i?.userId) throw new Error("userId required");
    if (!i.role || !ASSIGNABLE.includes(i.role)) throw new Error("That role can't be changed here");
    return { userId: i.userId, role: i.role, grant: !!i.grant };
  })
  .handler(async ({ data, context }) => {
    const { isOwner } = await assertConsoleAccess(context as any);
    if (OWNER_ONLY.includes(data.role) && !isOwner) {
      throw new Error("Only the platform owner can grant manager or administrator access");
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    if (data.grant) {
      const { error } = await supabaseAdmin
        .from("user_roles")
        .upsert({ user_id: data.userId, role: data.role }, { onConflict: "user_id,role" });
      if (error) throw new Error(error.message);
    } else {
      const { error } = await supabaseAdmin
        .from("user_roles")
        .delete()
        .eq("user_id", data.userId)
        .eq("role", data.role);
      if (error) throw new Error(error.message);
    }

    await supabaseAdmin.rpc("log_platform_action", {
      _action: data.grant ? "grant_role" : "revoke_role",
      _target_type: "user",
      _target_id: data.userId,
      _metadata: { role: data.role },
    });
    return { ok: true };
  });

export const setUserPosition = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const i = input as { userId?: string; position?: string };
    if (!i?.userId) throw new Error("userId required");
    const position = (i.position ?? "").trim();
    if (position.length < 2 || position.length > 80) throw new Error("Enter a position between 2 and 80 characters");
    return { userId: i.userId, position };
  })
  .handler(async ({ data, context }) => {
    await assertConsoleAccess(context as any);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: existing } = await supabaseAdmin.auth.admin.getUserById(data.userId);
    await supabaseAdmin.auth.admin.updateUserById(data.userId, {
      user_metadata: { ...(existing?.user?.user_metadata ?? {}), job_title: data.position },
    });
    await supabaseAdmin
      .from("organization_employees")
      .update({ role_label: data.position })
      .eq("user_id", data.userId);

    await supabaseAdmin.rpc("log_platform_action", {
      _action: "update_user_position",
      _target_type: "user",
      _target_id: data.userId,
      _metadata: { position: data.position },
    });
    return { ok: true, position: data.position };
  });

export const setUserOrganization = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const i = input as { userId?: string; organizationId?: string; attach?: boolean; internal?: boolean };
    if (!i?.userId || !i.organizationId) throw new Error("userId and organizationId required");
    return {
      userId: i.userId,
      organizationId: i.organizationId,
      attach: !!i.attach,
      internal: !!i.internal,
    };
  })
  .handler(async ({ data, context }) => {
    await assertConsoleAccess(context as any);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const table = data.internal ? "organization_employees" : "organization_members";

    if (data.attach) {
      const row = data.internal
        ? { organization_id: data.organizationId, user_id: data.userId, role_label: "Team Member" }
        : { organization_id: data.organizationId, user_id: data.userId, member_role: "member" };
      const { error } = await supabaseAdmin
        .from(table)
        .upsert(row as any, { onConflict: "organization_id,user_id" });
      if (error) throw new Error(error.message);
    } else {
      await supabaseAdmin
        .from("organization_employees")
        .delete()
        .eq("user_id", data.userId)
        .eq("organization_id", data.organizationId);
      await supabaseAdmin
        .from("organization_members")
        .delete()
        .eq("user_id", data.userId)
        .eq("organization_id", data.organizationId);
    }

    await supabaseAdmin.rpc("log_platform_action", {
      _action: data.attach ? "attach_user_organization" : "detach_user_organization",
      _target_type: "user",
      _target_id: data.userId,
      _metadata: { organization_id: data.organizationId, internal: data.internal },
    });
    return { ok: true };
  });

export const setUserProject = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const i = input as { userId?: string; projectId?: string; assign?: boolean; roleLabel?: string };
    if (!i?.userId || !i.projectId) throw new Error("userId and projectId required");
    return {
      userId: i.userId,
      projectId: i.projectId,
      assign: !!i.assign,
      roleLabel: (i.roleLabel ?? "Team Member").trim().slice(0, 80),
    };
  })
  .handler(async ({ data, context }) => {
    await assertConsoleAccess(context as any);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    if (data.assign) {
      const { error } = await supabaseAdmin
        .from("project_employees")
        .upsert(
          { project_id: data.projectId, user_id: data.userId, role_label: data.roleLabel },
          { onConflict: "project_id,user_id" },
        );
      if (error) throw new Error(error.message);
    } else {
      const { error } = await supabaseAdmin
        .from("project_employees")
        .delete()
        .eq("user_id", data.userId)
        .eq("project_id", data.projectId);
      if (error) throw new Error(error.message);
    }

    await supabaseAdmin.rpc("log_platform_action", {
      _action: data.assign ? "assign_user_project" : "unassign_user_project",
      _target_type: "user",
      _target_id: data.userId,
      _metadata: { project_id: data.projectId },
    });
    return { ok: true };
  });
