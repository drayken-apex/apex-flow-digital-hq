import { supabase } from "@/integrations/supabase/client";

/**
 * True when the app is running on infrastructure you own rather than on
 * Lovable's hosting. Set VITE_SELF_HOSTED=true in the environment of your
 * own server; leave it unset on the Lovable preview and published site.
 */
export const isSelfHosted = String(import.meta.env["VITE_SELF_HOSTED"] ?? "") === "true";

export type GoogleSignInResult = {
  redirected?: boolean;
  error?: { message?: string } | null;
};

/**
 * Starts Google sign-in through whichever path fits the environment.
 *
 * On your own server the browser talks straight to your auth backend's OAuth
 * endpoint, so nothing about sign-in depends on Lovable. Inside the Lovable
 * preview the broker is used instead, because the preview runs in an iframe
 * that a plain redirect flow cannot escape.
 */
export async function signInWithGoogle(redirectTarget: string): Promise<GoogleSignInResult> {
  if (isSelfHosted) {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: redirectTarget },
    });
    if (error) return { error: { message: error.message } };
    // supabase-js navigates the tab to the provider itself.
    return { redirected: true };
  }

  const { lovable } = await import("@/integrations/lovable/index");
  return (await lovable.auth.signInWithOAuth("google", {
    redirect_uri: redirectTarget,
  })) as GoogleSignInResult;
}
