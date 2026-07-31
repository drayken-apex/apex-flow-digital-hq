import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";

export type AppRole = "platform_owner" | "admin" | "manager" | "employee" | "customer" | "partner";

const RANK: Record<AppRole, number> = {
  platform_owner: 60,
  admin: 50,
  manager: 45,
  employee: 40,
  partner: 30,
  customer: 20,
};

export const ROLE_LABEL: Record<AppRole, string> = {
  platform_owner: "Founder & Platform Owner",
  admin: "Administrator",
  manager: "Manager",
  employee: "Team Member",
  partner: "Partner",
  customer: "Organization Owner",
};

const WORKSPACE_KEY = "apex.lastWorkspace";

export function getLastWorkspacePath(fallback = "/portal"): string {
  if (typeof window === "undefined") return fallback;
  try {
    const v = window.localStorage.getItem(WORKSPACE_KEY);
    return v && v.startsWith("/") ? v : fallback;
  } catch {
    return fallback;
  }
}

export function rememberWorkspacePath(path: string) {
  if (typeof window === "undefined") return;
  if (!path.startsWith("/")) return;
  try {
    window.localStorage.setItem(WORKSPACE_KEY, path);
  } catch {
    /* ignore */
  }
}

export function workspaceHomeFor(role: AppRole | null): string {
  switch (role) {
    case "platform_owner":
    case "admin":
    case "manager":
      return "/admin";
    case "employee":
      return "/employee";
    case "partner":
      return "/partner";
    default:
      return "/portal";
  }
}

export function useRoles() {
  const { user, loading: authLoading } = useAuth();
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setRoles([]);
      setLoading(false);
      return;
    }
    let active = true;
    (async () => {
      const { data } = await supabase.from("user_roles").select("role").eq("user_id", user.id);
      if (!active) return;
      setRoles(((data ?? []).map((r) => r.role) as AppRole[]) ?? []);
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [user, authLoading]);

  const primary: AppRole | null = roles.length
    ? [...roles].sort((a, b) => (RANK[b] ?? 0) - (RANK[a] ?? 0))[0]
    : null;

  return {
    roles,
    primary,
    label: primary ? ROLE_LABEL[primary] : null,
    isPlatformOwner: roles.includes("platform_owner"),
    isAdmin: roles.includes("admin") || roles.includes("platform_owner"),
    isManager: roles.includes("manager"),
    isEmployee: roles.includes("employee"),
    isPartner: roles.includes("partner"),
    workspaceHome: workspaceHomeFor(primary),
    loading,
  };
}
