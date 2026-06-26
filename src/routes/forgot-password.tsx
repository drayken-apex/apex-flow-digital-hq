import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Mail, Loader2, ArrowLeft } from "lucide-react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { PageHero, Section } from "@/components/site/Section";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({
    meta: [
      { title: "Reset your password — Apex Flow Solutions" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ForgotPassword,
});

const emailSchema = z.string().trim().email("Enter a valid email").max(255);

function ForgotPassword() {
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    const email = String(fd.get("email") ?? "");
    const parsed = emailSchema.safeParse(email);
    if (!parsed.success) return setError(parsed.error.issues[0].message);
    setLoading(true);
    try {
      const { error: err } = await supabase.auth.resetPasswordForEmail(parsed.data, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (err) throw err;
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send reset email");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <PageHero
        eyebrow="Account access"
        title={<>Reset your password.</>}
        description="Enter the email associated with your Apex portal and we'll send a secure reset link."
      />
      <Section>
        <div className="mx-auto max-w-md rounded-2xl surface-card p-8 md:p-10">
          {sent ? (
            <div className="space-y-4 text-center">
              <p className="text-silver-bright">Check your inbox.</p>
              <p className="text-sm text-silver-dim">If an Apex account exists for that email, a reset link is on its way.</p>
              <Link to="/auth" className="inline-flex items-center gap-2 text-sm text-primary hover:text-silver-bright">
                <ArrowLeft className="h-4 w-4" /> Back to sign in
              </Link>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4" noValidate>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-silver-dim" />
                <input
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="you@business.com"
                  className="w-full rounded-lg border border-white/10 bg-white/[0.02] py-3 pl-10 pr-4 text-sm text-silver-bright placeholder:text-silver-dim/60 focus:border-primary/60 focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>
              {error && (
                <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">{error}</p>
              )}
              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                Send reset link
              </button>
              <div className="text-center text-xs text-silver-dim">
                <Link to="/auth" className="hover:text-silver-bright">Back to sign in</Link>
              </div>
            </form>
          )}
        </div>
      </Section>
    </>
  );
}
