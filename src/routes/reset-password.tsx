import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Lock, Loader2, Eye, EyeOff } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PageHero, Section } from "@/components/site/Section";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Set your password — Apex Flow Solutions" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResetPassword,
});

function ResetPassword() {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    // Supabase parses the recovery hash automatically and emits PASSWORD_RECOVERY
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") setReady(true);
    });
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) setReady(true);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    const fd = new FormData(e.currentTarget);
    const password = String(fd.get("password") ?? "");
    const confirm = String(fd.get("confirm") ?? "");
    if (password.length < 8) return setError("Password must be at least 8 characters");
    if (password !== confirm) return setError("Passwords do not match");
    setLoading(true);
    try {
      const { error: err } = await supabase.auth.updateUser({ password });
      if (err) throw err;
      setNotice("Password updated. Redirecting to your workspace…");
      setTimeout(() => navigate({ to: "/portal" }), 900);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <PageHero
        eyebrow="Set your password"
        title={<>Activate your Apex portal.</>}
        description="Choose a strong password to finish setting up access to your organization's workspace."
      />
      <Section>
        <div className="mx-auto max-w-md rounded-2xl surface-card p-8 md:p-10">
          {!ready ? (
            <p className="text-sm text-silver-dim">Verifying your reset link…</p>
          ) : (
            <form onSubmit={submit} className="space-y-4" noValidate>
              <Field name="password" placeholder="New password (at least 8 characters)" />
              <Field name="confirm" placeholder="Confirm new password" />
              {error && (
                <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">{error}</p>
              )}
              {notice && (
                <p className="rounded-md border border-primary/30 bg-primary/10 px-3 py-2 text-xs text-primary">{notice}</p>
              )}
              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                Set password
              </button>
            </form>
          )}
        </div>
      </Section>
    </>
  );
}

function Field({ name, placeholder }: { name: string; placeholder: string }) {
  const [reveal, setReveal] = useState(false);
  return (
    <div className="relative">
      <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-silver-dim" />
      <input
        name={name}
        type={reveal ? "text" : "password"}
        required
        autoComplete="new-password"
        placeholder={placeholder}
        className="w-full rounded-lg border border-white/10 bg-white/[0.02] py-3 pl-10 pr-11 text-sm text-silver-bright placeholder:text-silver-dim/60 focus:border-primary/60 focus:outline-none focus:ring-2 focus:ring-primary/30"
      />
      <button
        type="button"
        onClick={() => setReveal((v) => !v)}
        aria-label={reveal ? "Hide password" : "Show password"}
        aria-pressed={reveal}
        className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-silver-dim transition-colors hover:text-silver-bright focus:outline-none focus:ring-2 focus:ring-primary/30"
      >
        {reveal ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

