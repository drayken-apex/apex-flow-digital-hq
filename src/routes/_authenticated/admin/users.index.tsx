import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { Users, Search, Loader2, ChevronRight } from "lucide-react";
import { listPlatformUsers, type PlatformUserRow } from "@/lib/admin-users.functions";
import { ROLE_LABEL, type AppRole } from "@/hooks/use-role";

export const Route = createFileRoute("/_authenticated/admin/users/")({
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
    meta: [{ title: "Users & Access — Owner Console" }, { name: "robots", content: "noindex" }],
  }),
  component: UsersPage,
});

const ROLE_FILTERS: { value: string; label: string }[] = [
  { value: "all", label: "Everyone" },
  { value: "platform_owner", label: "Platform Owner" },
  { value: "admin", label: "Administrator" },
  { value: "manager", label: "Manager" },
  { value: "employee", label: "Team Member" },
  { value: "partner", label: "Partner" },
  { value: "customer", label: "Organization Owner" },
  { value: "none", label: "No role assigned" },
];

function UsersPage() {
  const load = useServerFn(listPlatformUsers);
  const [rows, setRows] = useState<PlatformUserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [role, setRole] = useState("all");

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await load({});
        if (active) setRows(data);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Could not load users");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return rows.filter((r) => {
      if (role === "none" && r.roles.length) return false;
      if (role !== "all" && role !== "none" && !r.roles.includes(role as never)) return false;
      if (!term) return true;
      return (
        r.email.toLowerCase().includes(term) ||
        (r.fullName ?? "").toLowerCase().includes(term) ||
        (r.position ?? "").toLowerCase().includes(term)
      );
    });
  }, [rows, q, role]);

  return (
    <div className="space-y-8">
      <div>
        <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-silver-dim">
          <Users className="h-4 w-4 text-primary" /> Users &amp; Access
        </div>
        <h1 className="mt-2 font-display text-3xl font-semibold text-silver-bright">Users</h1>
        <p className="mt-2 max-w-2xl text-sm text-silver-dim">
          Everyone with an account on the platform. Open a person to review exactly what their role unlocks, change
          their roles, set their position, and manage the organizations and projects they're assigned to.
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-silver-dim" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by name, email or position"
            className="w-full rounded-full border border-white/10 bg-white/[0.02] py-2 pl-9 pr-3 text-sm text-silver-bright outline-none focus:border-primary/50"
          />
        </label>
        <div className="flex flex-wrap gap-1">
          {ROLE_FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => setRole(f.value)}
              className={`rounded-full border px-3 py-1.5 text-xs transition-colors ${
                role === f.value
                  ? "border-primary/40 bg-primary/15 text-primary"
                  : "border-white/10 text-silver-dim hover:text-silver-bright"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-500/25 bg-red-500/[0.06] p-4 text-sm text-red-200">{error}</div>
      )}

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-silver-dim">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading accounts…
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl surface-card p-6 text-sm text-silver-dim">
          No accounts match that search yet.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl surface-card">
          <table className="w-full min-w-[760px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-white/[0.08] text-left text-xs uppercase tracking-[0.12em] text-silver-dim">
                <th className="px-5 py-3 font-medium">Person</th>
                <th className="px-3 py-3 font-medium">Position</th>
                <th className="px-3 py-3 font-medium">Roles</th>
                <th className="px-3 py-3 font-medium">Organizations</th>
                <th className="px-5 py-3 text-right font-medium">Manage</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((u) => (
                <tr key={u.id} className="border-b border-white/[0.05] last:border-0">
                  <td className="px-5 py-3">
                    <div className="font-medium text-silver-bright">{u.fullName ?? "Unnamed account"}</div>
                    <div className="text-xs text-silver-dim">{u.email}</div>
                  </td>
                  <td className="px-3 py-3 text-silver-dim">{u.position ?? "—"}</td>
                  <td className="px-3 py-3">
                    {u.roles.length ? (
                      <div className="flex flex-wrap gap-1">
                        {u.roles.map((r) => (
                          <span
                            key={r}
                            className="rounded-full border border-white/10 px-2 py-0.5 text-xs text-silver-dim"
                          >
                            {ROLE_LABEL[r as AppRole] ?? r}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-xs text-silver-dim">No role assigned</span>
                    )}
                  </td>
                  <td className="px-3 py-3 text-xs text-silver-dim">
                    {u.organizations.length ? u.organizations.map((o) => o.name).join(", ") : "—"}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <Link
                      to="/admin/users/$id"
                      params={{ id: u.id }}
                      className="inline-flex items-center gap-1 rounded-full border border-white/10 px-3 py-1.5 text-xs text-silver-dim transition-colors hover:border-primary/40 hover:text-primary"
                    >
                      Review access <ChevronRight className="h-3.5 w-3.5" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
