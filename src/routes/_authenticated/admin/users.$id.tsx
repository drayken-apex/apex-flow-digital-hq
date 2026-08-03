import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import {
  ArrowLeft,
  Check,
  Loader2,
  ShieldCheck,
  Building2,
  FolderKanban,
  BadgeCheck,
  X,
} from "lucide-react";
import {
  getPlatformUser,
  setUserOrganization,
  setUserPosition,
  setUserProject,
  setUserRole,
  type ManagedRole,
  type PlatformUserDetail,
} from "@/lib/admin-users.functions";
import { ACTION_PERMISSIONS, SECTION_PERMISSIONS } from "@/lib/permissions";
import { ALL_POSITIONS } from "@/lib/team-roles";
import { ROLE_LABEL, type AppRole } from "@/hooks/use-role";
import { AccountEmailControls } from "@/components/admin/AccountEmailControls";

export const Route = createFileRoute("/_authenticated/admin/users/$id")({
  ssr: false,
  beforeLoad: async () => {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) throw redirect({ to: "/auth" });
    const [{ data: isOwner }, { data: isAdmin }] = await Promise.all([
      supabase.rpc("am_i_platform_owner"),
      supabase.rpc("has_role", { _user_id: u.user.id, _role: "admin" }),
    ]);
    if (!isOwner && !isAdmin) throw redirect({ to: "/admin" });
  },
  head: () => ({
    meta: [{ title: "User access — Owner Console" }, { name: "robots", content: "noindex" }],
  }),
  component: UserDetailPage;
});

const ASSIGNABLE_ROLES: ManagedRole[] = ["admin", "manager", "employee", "partner", "customer"];
const OWNER_ONLY: ManagedRole[] = ["admin", "manager"];

function fmt(date: string | null) {
  if (!date) return "—";
  return new Date(date).toLocaleString();
}

function UserDetailPage() {
  const { id } = Route.useParams();
  const fetchUser = useServerFn(getPlatformUser);
  const saveRole = useServerFn(setUserRole);
  const savePosition = useServerFn(setUserPosition);
  const saveOrg = useServerFn(setUserOrganization);
  const saveProject = useServerFn(setUserProject);

  const [user, setUser] = useState<PlatformUserDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [position, setPositionValue] = useState("");
  const [orgPick, setOrgPick] = useState("");
  const [orgInternal, setOrgInternal] = useState(false);
  const [projectPick, setProjectPick] = useState("");

  const reload = async () => {
    try {
      const data = await fetchUser({ data: { userId: id } });
      setUser(data);
      setPositionValue(data.position ?? "");
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load this account");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const run = async (key: string, fn: () => Promise<unknown>, okMessage: string) => {
    setBusy(key);
    setNotice(null);
    try {
      await fn();
      await reload();
      setNotice(okMessage);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "That change didn't save");
    } finally {
      setBusy(null);
    }
  };

  const effective = useMemo(() => {
    if (!user) return { isOwner: false, allowed: new Set<string>() };
    const isOwner = user.roles.includes("platform_owner");
    const allowed = new Set<string>();
    for (const p of user.permissions) {
      if (p.allowed && user.roles.includes(p.role)) allowed.add(p.permission_key);
    }
    return { isOwner, allowed };
  }, [user]);

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-silver-dim">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading account…
      </div>
    );
  }

  if (!user) {
    return (
      <div className="space-y-4">
        <div className="rounded-2xl border border-red-500/25 bg-red-500/[0.06] p-4 text-sm text-red-200">
          {error ?? "This account could not be found."}
        </div>
        <Link to="/admin/users" className="text-sm text-silver-dim hover:text-primary">
          Back to users
        </Link>
      </div>
    );
  }

  const availableOrgs = user.allOrganizations.filter((o) => !user.organizations.some((x) => x.id === o.id));
  const availableProjects = user.allProjects.filter((p) => !user.projects.some((x) => x.id === p.id));

  return (
    <div className="space-y-8">
      <div>
        <Link
          to="/admin/users"
          className="inline-flex items-center gap-2 text-sm text-silver-dim transition-colors hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" /> All users
        </Link>
        <h1 className="mt-3 font-display text-3xl font-semibold text-silver-bright">
          {user.fullName ?? "Unnamed account"}
        </h1>
        <p className="mt-1 text-sm text-silver-dim">{user.email}</p>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-500/25 bg-red-500/[0.06] p-4 text-sm text-red-200">{error}</div>
      )}
      {notice && (
        <div className="rounded-2xl border border-primary/25 bg-primary/[0.07] p-4 text-sm text-primary">{notice}</div>
      )}

      <section className="rounded-2xl surface-card p-6">
        <h2 className="font-display text-lg font-semibold text-silver-bright">Identity</h2>
        <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["Email", user.email],
            ["Phone", user.phone ?? "—"],
            ["Account created", fmt(user.createdAt)],
            ["Last sign-in", fmt(user.lastSignInAt)],
          ].map(([label, value]) => (
            <div key={label as string}>
              <dt className="text-xs uppercase tracking-[0.14em] text-silver-dim">{label}</dt>
              <dd className="mt-1 text-silver-bright">{value}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:items-end">
          <label className="flex-1 space-y-1">
            <span className="text-xs uppercase tracking-[0.14em] text-silver-dim">Position / job title</span>
            <input
              list="apex-positions"
              value={position}
              onChange={(e) => setPositionValue(e.target.value)}
              placeholder="Operations Manager"
              className="w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none focus:border-primary/50"
            />
            <datalist id="apex-positions">
              {ALL_POSITIONS.map((p) => (
                <option key={p} value={p} />
              ))}
            </datalist>
          </label>
          <button
            type="button"
            disabled={busy === "position"}
            onClick={() => void run("position", () => savePosition({ data: { userId: id, position } }), "Position updated.")}
            className="inline-flex items-center gap-2 rounded-full border border-primary/40 bg-primary/15 px-4 py-2 text-sm text-primary transition-colors hover:bg-primary/25 disabled:opacity-50"
          >
            {busy === "position" ? <Loader2 className="h-4 w-4 animate-spin" /> : <BadgeCheck className="h-4 w-4" />}
            Save position
          </button>
        </div>
      </section>

      <section className="rounded-2xl surface-card p-6">
        <h2 className="font-display text-lg font-semibold text-silver-bright">Roles</h2>
        <p className="mt-1 text-sm text-silver-dim">
          Roles decide which workspace this person lands in and what the Permissions page unlocks for them.
          {!user.callerIsOwner && " Only the Platform Owner can grant Manager or Administrator access."}
        </p>
        {effective.isOwner && (
          <p className="mt-3 rounded-xl border border-primary/25 bg-primary/[0.06] p-3 text-xs text-primary">
            This account is the Platform Owner and always keeps full access. That role can't be removed here.
          </p>
        )}
        <div className="mt-4 flex flex-wrap gap-2">
          {ASSIGNABLE_ROLES.map((role) => {
            const on = user.roles.includes(role);
            const locked = OWNER_ONLY.includes(role) && !user.callerIsOwner;
            const key = `role:${role}`;
            return (
              <button
                key={role}
                type="button"
                disabled={busy === key || locked}
                aria-pressed={on}
                onClick={() =>
                  void run(
                    key,
                    () => saveRole({ data: { userId: id, role, grant: !on } }),
                    `${ROLE_LABEL[role as AppRole]} ${on ? "removed" : "granted"}.`,
                  )
                }
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm transition-colors disabled:opacity-50 ${
                  on
                    ? "border-primary/40 bg-primary/15 text-primary"
                    : "border-white/10 text-silver-dim hover:border-white/25 hover:text-silver-bright"
                }`}
              >
                {busy === key ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : on ? (
                  <Check className="h-4 w-4" />
                ) : (
                  <X className="h-4 w-4" />
                )}
                {ROLE_LABEL[role as AppRole]}
              </button>
            );
          })}
        </div>
      </section>

      <section className="rounded-2xl surface-card p-6">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-primary" />
          <h2 className="font-display text-lg font-semibold text-silver-bright">Effective permissions</h2>
        </div>
        <p className="mt-1 text-sm text-silver-dim">
          What this person can reach right now, based on their roles.{" "}
          <Link to="/admin/permissions" className="text-primary hover:underline">
            Change what each role unlocks
          </Link>
          .
        </p>
        <div className="mt-5 grid gap-6 lg:grid-cols-2">
          {[
            { title: "Console sections", items: SECTION_PERMISSIONS },
            { title: "Workspace actions", items: ACTION_PERMISSIONS },
          ].map((group) => (
            <div key={group.title}>
              <h3 className="text-xs uppercase tracking-[0.14em] text-silver-dim">{group.title}</h3>
              <ul className="mt-3 space-y-1.5">
                {group.items.map((p) => {
                  const on = effective.isOwner || effective.allowed.has(p.key);
                  return (
                    <li key={p.key} className="flex items-start gap-2 text-sm">
                      <span
                        className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                          on ? "border-primary/40 bg-primary/15 text-primary" : "border-white/10 text-silver-dim"
                        }`}
                      >
                        {on ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
                      </span>
                      <span>
                        <span className={on ? "text-silver-bright" : "text-silver-dim"}>{p.label}</span>
                        <span className="block text-xs text-silver-dim">{p.description}</span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl surface-card p-6">
        <div className="flex items-center gap-2">
          <Building2 className="h-4 w-4 text-primary" />
          <h2 className="font-display text-lg font-semibold text-silver-bright">Organization assignments</h2>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {user.organizations.length === 0 && (
            <span className="text-sm text-silver-dim">Not attached to any organization yet.</span>
          )}
          {user.organizations.map((o) => {
            const key = `org:${o.id}`;
            return (
              <button
                key={o.id}
                type="button"
                disabled={busy === key}
                onClick={() =>
                  void run(
                    key,
                    () => saveOrg({ data: { userId: id, organizationId: o.id, attach: false } }),
                    `Removed from ${o.name}.`,
                  )
                }
                className="inline-flex items-center gap-2 rounded-full border border-white/10 px-3 py-1.5 text-sm text-silver-dim transition-colors hover:border-red-400/40 hover:text-red-200 disabled:opacity-50"
              >
                {busy === key ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <X className="h-3.5 w-3.5" />}
                {o.name}
              </button>
            );
          })}
        </div>
        <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:items-center">
          <select
            value={orgPick}
            onChange={(e) => setOrgPick(e.target.value)}
            className="flex-1 rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none focus:border-primary/50"
          >
            <option value="">Select an organization…</option>
            {availableOrgs.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </select>
          <label className="flex items-center gap-2 text-xs text-silver-dim">
            <input type="checkbox" checked={orgInternal} onChange={(e) => setOrgInternal(e.target.checked)} />
            Attach as internal team member
          </label>
          <button
            type="button"
            disabled={!orgPick || busy === "org-add"}
            onClick={() =>
              void run(
                "org-add",
                () => saveOrg({ data: { userId: id, organizationId: orgPick, attach: true, internal: orgInternal } }),
                "Organization assigned.",
              )
            }
            className="inline-flex items-center gap-2 rounded-full border border-primary/40 bg-primary/15 px-4 py-2 text-sm text-primary transition-colors hover:bg-primary/25 disabled:opacity-50"
          >
            {busy === "org-add" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
            Assign
          </button>
        </div>
      </section>

      <section className="rounded-2xl surface-card p-6">
        <div className="flex items-center gap-2">
          <FolderKanban className="h-4 w-4 text-primary" />
          <h2 className="font-display text-lg font-semibold text-silver-bright">Project assignments</h2>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {user.projects.length === 0 && (
            <span className="text-sm text-silver-dim">Not assigned to any project work yet.</span>
          )}
          {user.projects.map((p) => {
            const key = `proj:${p.id}`;
            return (
              <button
                key={p.id}
                type="button"
                disabled={busy === key}
                onClick={() =>
                  void run(
                    key,
                    () => saveProject({ data: { userId: id, projectId: p.id, assign: false } }),
                    `Unassigned from ${p.name}.`,
                  )
                }
                className="inline-flex items-center gap-2 rounded-full border border-white/10 px-3 py-1.5 text-sm text-silver-dim transition-colors hover:border-red-400/40 hover:text-red-200 disabled:opacity-50"
              >
                {busy === key ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <X className="h-3.5 w-3.5" />}
                {p.name}
              </button>
            );
          })}
        </div>
        <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:items-center">
          <select
            value={projectPick}
            onChange={(e) => setProjectPick(e.target.value)}
            className="flex-1 rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none focus:border-primary/50"
          >
            <option value="">Select a project…</option>
            {availableProjects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={!projectPick || busy === "proj-add"}
            onClick={() =>
              void run(
                "proj-add",
                () =>
                  saveProject({
                    data: { userId: id, projectId: projectPick, assign: true, roleLabel: position || "Team Member" },
                  }),
                "Project assigned.",
              )
            }
            className="inline-flex items-center gap-2 rounded-full border border-primary/40 bg-primary/15 px-4 py-2 text-sm text-primary transition-colors hover:bg-primary/25 disabled:opacity-50"
          >
            {busy === "proj-add" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
            Assign
          </button>
        </div>
      </section>

      <section className="rounded-2xl surface-card p-6">
        <h2 className="font-display text-lg font-semibold text-silver-bright">Account emails</h2>
        <p className="mt-1 text-sm text-silver-dim">
          Send this person a password setup email, or reset them to the default temporary password.
        </p>
        <div className="mt-4">
          <AccountEmailControls />
        </div>
      </section>
    </div>
  );
}
