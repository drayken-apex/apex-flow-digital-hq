import { createFileRoute, redirect } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { ShieldCheck, Check, X, RotateCcw, Loader2 } from "lucide-react";
import {
  ACTION_PERMISSIONS,
  CONFIGURABLE_ROLES,
  ROLE_COLUMN_LABEL,
  SECTION_PERMISSIONS,
  type ConfigurableRole,
  type PermissionDef,
} from "@/lib/permissions";

export const Route = createFileRoute("/_authenticated/admin/permissions")({
  ssr: false,
  beforeLoad: async () => {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) throw redirect({ to: "/auth" });
    const { data: isOwner } = await supabase.rpc("am_i_platform_owner");
    if (!isOwner) throw redirect({ to: "/admin" });
  },
  head: () => ({
    meta: [{ title: "Permissions — Owner Console" }, { name: "robots", content: "noindex" }],
  }),
  component: PermissionsPage,
});

type Row = { role: ConfigurableRole; permission_key: string; allowed: boolean };

function keyOf(role: string, permission: string) {
  return `${role}::${permission}`;
}

function PermissionsPage() {
  const [map, setMap] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    const { data, error: err } = await supabase
      .from("role_permissions")
      .select("role, permission_key, allowed");
    if (err) {
      setError("Couldn't load permissions. Refresh to try again.");
      setLoading(false);
      return;
    }
    const next: Record<string, boolean> = {};
    for (const r of (data ?? []) as Row[]) next[keyOf(r.role, r.permission_key)] = r.allowed;
    setMap(next);
    setError(null);
    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, []);

  const setPermission = async (role: ConfigurableRole, perm: PermissionDef, allowed: boolean) => {
    const cell = keyOf(role, perm.key);
    setPending(cell);
    setMap((m) => ({ ...m, [cell]: allowed })); // optimistic
    const { error: err } = await supabase.from("role_permissions").upsert(
      {
        role,
        permission_key: perm.key,
        allowed,
        category: perm.category,
        label: perm.label,
        description: perm.description,
      },
      { onConflict: "role,permission_key" },
    );
    if (err) {
      setMap((m) => ({ ...m, [cell]: !allowed }));
      setError("That change didn't save. Only the Platform Owner can edit permissions.");
    } else {
      setError(null);
    }
    setPending(null);
  };

  const setRowForAllRoles = async (perm: PermissionDef, allowed: boolean) => {
    for (const role of CONFIGURABLE_ROLES) {
      await setPermission(role, perm, allowed);
    }
  };

  const groups = useMemo(
    () => [
      { title: "Admin sections", hint: "Controls which console sections a role can open.", items: SECTION_PERMISSIONS },
      { title: "Workspace actions", hint: "Controls what a role can change, not just view.", items: ACTION_PERMISSIONS },
    ],
    [],
  );

  return (
    <div className="space-y-8">
      <div>
        <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-silver-dim">
          <ShieldCheck className="h-4 w-4 text-primary" /> Owner-only
        </div>
        <h1 className="mt-2 font-display text-3xl font-semibold text-silver-bright">Permissions</h1>
        <p className="mt-2 max-w-2xl text-sm text-silver-dim">
          Decide exactly which console sections and workspace actions each role can reach. Changes apply the
          next time that person loads their workspace. As Platform Owner you always keep full access — your own
          permissions can't be removed here.
        </p>
        <p className="mt-3 max-w-2xl rounded-xl border border-white/[0.08] bg-white/[0.02] p-3 text-xs text-silver-dim">
          <span className="font-medium text-silver-bright">Manager</span> sits between Administrator and Team
          Member: managers can open the operations console, review leads, organizations, projects, discovery,
          roadmaps, workforce and content, and update those records — but they can't reach billing, agreements,
          automations, integrations or security, and they can't delete platform records. Adjust any of it below.
        </p>

      </div>

      {error && (
        <div className="rounded-2xl border border-red-500/25 bg-red-500/[0.06] p-4 text-sm text-red-200">{error}</div>
      )}

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-silver-dim">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading permissions…
        </div>
      ) : (
        groups.map((g) => (
          <section key={g.title} className="rounded-2xl surface-card p-6">
            <div className="mb-4">
              <h2 className="font-display text-lg font-semibold text-silver-bright">{g.title}</h2>
              <p className="text-sm text-silver-dim">{g.hint}</p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-white/[0.08] text-left text-xs uppercase tracking-[0.12em] text-silver-dim">
                    <th className="py-3 pr-4 font-medium">Permission</th>
                    {CONFIGURABLE_ROLES.map((r) => (
                      <th key={r} className="px-3 py-3 text-center font-medium">
                        {ROLE_COLUMN_LABEL[r]}
                      </th>
                    ))}
                    <th className="py-3 pl-3 text-right font-medium">All</th>
                  </tr>
                </thead>
                <tbody>
                  {g.items.map((perm) => (
                    <tr key={perm.key} className="border-b border-white/[0.05] last:border-0">
                      <td className="py-3 pr-4">
                        <div className="font-medium text-silver-bright">{perm.label}</div>
                        <div className="text-xs text-silver-dim">{perm.description}</div>
                      </td>
                      {CONFIGURABLE_ROLES.map((role) => {
                        const cell = keyOf(role, perm.key);
                        const on = !!map[cell];
                        return (
                          <td key={role} className="px-3 py-3 text-center">
                            <button
                              type="button"
                              aria-label={`${on ? "Revoke" : "Grant"} ${perm.label} for ${ROLE_COLUMN_LABEL[role]}`}
                              aria-pressed={on}
                              disabled={pending === cell}
                              onClick={() => void setPermission(role, perm, !on)}
                              className={`inline-flex h-8 w-8 items-center justify-center rounded-full border transition-colors disabled:opacity-50 ${
                                on
                                  ? "border-primary/40 bg-primary/15 text-primary"
                                  : "border-white/10 text-silver-dim hover:border-white/25 hover:text-silver-bright"
                              }`}
                            >
                              {pending === cell ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : on ? (
                                <Check className="h-4 w-4" />
                              ) : (
                                <X className="h-4 w-4" />
                              )}
                            </button>
                          </td>
                        );
                      })}
                      <td className="py-3 pl-3 text-right">
                        <div className="inline-flex gap-1">
                          <button
                            type="button"
                            onClick={() => void setRowForAllRoles(perm, true)}
                            className="rounded-full border border-white/10 px-2.5 py-1 text-xs text-silver-dim transition-colors hover:text-primary"
                          >
                            Grant
                          </button>
                          <button
                            type="button"
                            onClick={() => void setRowForAllRoles(perm, false)}
                            className="rounded-full border border-white/10 px-2.5 py-1 text-xs text-silver-dim transition-colors hover:text-silver-bright"
                          >
                            Revoke
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ))
      )}

      <button
        type="button"
        onClick={() => void load()}
        className="inline-flex items-center gap-2 rounded-full border border-white/10 px-4 py-2 text-sm text-silver-dim transition-colors hover:text-silver-bright"
      >
        <RotateCcw className="h-4 w-4" /> Reload from database
      </button>
    </div>
  );
}
