import { supabase } from "@/integrations/supabase/client";
export type GoogleSignInResult = { redirected?: boolean; error?: { message?: string } | null };
/** Authenticate directly with the configured backend. */
export async function signInWithGoogle(redirectTarget: string): Promise<GoogleSignInResult> {
  const { error } = await supabase.auth.signInWithOAuth({provider: "google", options: {redirectTo: redirectTarget}});
  return error ? {error: {message: error.message}} : {redirected: true};
}
