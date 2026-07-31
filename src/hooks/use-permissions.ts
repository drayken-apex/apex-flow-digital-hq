import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useRoles } from "@/hooks/use-role";

/**
 * Resolves the effective permission set for the signed-in user from
 * public.role_permissions. Platform Owners always have everything.
 */
export function usePermissions() {
  const { roles, isPlatformOwner, loading: rolesLoading } = useRoles();
  const [allowed, setAllowed] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  const roleKey = [...roles].sort().join(",");

  useEffect(() => {
    if (rolesLoading) return;
    if (isPlatformOwner) {
      setAllowed(new Set());
      setLoading(false);
      return;
    }
    if (!roles.length) {
      setAllowed(new Set());
      setLoading(false);
      return;
    }
    let active = true;
    (async () => {
      // Server-computed so the effective set can't be spoofed client-side.
      const { data } = await supabase.rpc("my_permissions");
      if (!active) return;
      setAllowed(new Set((data ?? []) as string[]));
      setLoading(false);
    })();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roleKey, isPlatformOwner, rolesLoading]);

  const can = (key: string) => isPlatformOwner || allowed.has(key);

  return { can, allowed, isPlatformOwner, loading: loading || rolesLoading };
}
