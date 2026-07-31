import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { Lock, Mail, Loader2, Eye, EyeOff } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { PageHero, Section } from "@/components/site/Section";
import { workspaceHomeFor, type AppRole } from "@/hooks/use-role";


export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>): { next?: string } =>
    typeof s.next === "string" && s.next.startsWith("/") && !s.next.startsWith("//")
      ? { next: s.next }
      : {},

  head: () => ({
    meta: [
      { title: "Portal Sign-in — Apex Flow Solutions" },
      {
        name: "description",
        content:
          "Sign in to your Apex Flow Solutions portal. Accounts are created by Apex for organizations after Discovery, agreement, or activation.",
      },
      { name: "robots", content: "noindex" },
    ],
    links: [{ rel: "canonical", href: "https://www.apexflowsolutions.org/auth" }],
  }),
  component: AuthPage,
});

const emailSchema = z.string().trim().email("Enter a valid email").max(255);
const passwordSchema = z.string().min(8, "At least 8 characters").max(72, "Too long");

function AuthPage() {
  const navigate = useNavigate();
  const { next } = Route.useSearch();
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const goNext = async () => {
    if (next) {
      window.location.href = next;
      return;
    }
    // Route each account to its own workspace home: owners/admins land in the
    // operations console, everyone else in the customer workspace.
    const { data: u } = await supabase.auth.getUser();
    let home = "/portal";
    if (u.user) {
      const { data: roles } = await supabase.from("user_roles").select("role").eq("user_id", u.user.id);
      const list = (roles ?? []).map((r) => r.role as string);
      home = workspaceHomeFor(
        (["platform_owner", "admin", "manager", "employee", "partner", "customer"] as AppRole[]).find((r) =>
          list.includes(r),
        ) ?? null,
      );
    }
    navigate({ to: home });
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) void goNext();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);


  const handleEmailSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    const email = String(fd.get("email") ?? "");
    const password = String(fd.get("password") ?? "");

    const emailParsed = emailSchema.safeParse(email);
    const passParsed = passwordSchema.safeParse(password);
    if (!emailParsed.success) return setError(emailParsed.error.issues[0].message);
    if (!passParsed.success) return setError(passParsed.error.issues[0].message);

    setLoading(true);
    try {
      const { error: err } = await supabase.auth.signInWithPassword({
        email: emailParsed.data,
        password,
      });
      if (err) throw err;
      goNext();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setOauthLoading(true);
    try {
      const redirectTarget = next
        ? `${window.location.origin}${next}`
        : window.location.origin;
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: redirectTarget,
      });
      if (result.error) {
        setError(result.error.message ?? "Google sign-in failed");
        setOauthLoading(false);
        return;
      }
      if (result.redirected) return;
      goNext();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Google sign-in failed");
      setOauthLoading(false);
    }
  };

  return (
    <>
      <PageHero
        eyebrow="Portal Login"
        title={<>Welcome back.</>}
        description="Sign in to access your Apex Workspace. Apex is an invite-only platform — accounts are provisioned by our team after Discovery, agreement, or activation."
      />

      <Section>
        <div className="mx-auto max-w-md rounded-2xl surface-card p-8 md:p-10">
          <button
            type="button"
            onClick={handleGoogle}
            disabled={oauthLoading}
            className="flex w-full items-center justify-center gap-3 rounded-lg border border-white/10 bg-white/[0.04] px-4 py-3 text-sm font-semibold text-silver-bright transition-all hover:bg-white/[0.07] disabled:opacity-60"
          >
            {oauthLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <GoogleGlyph />}
            Continue with Google
          </button>

          <div className="my-6 flex items-center gap-3 text-xs uppercase tracking-[0.18em] text-silver-dim">
            <div className="h-px flex-1 bg-white/10" />
            or use email
            <div className="h-px flex-1 bg-white/10" />
          </div>

          <form onSubmit={handleEmailSubmit} className="space-y-4" noValidate>
            <Field icon={Mail} name="email" type="email" placeholder="you@company.com" autoComplete="email" required />
            <Field icon={Lock} name="password" type="password" placeholder="Enter your password" autoComplete="current-password" required />

            {error && (
              <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-[0_0_30px_-8px_oklch(0.62_0.215_252_/_0.7)] transition-all hover:-translate-y-0.5 disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              Sign in
            </button>

            <div className="flex items-center justify-between text-xs text-silver-dim">
              <Link to="/forgot-password" className="hover:text-silver-bright">Forgot password?</Link>
              <Link to="/contact" className="hover:text-silver-bright">Need access?</Link>
            </div>
          </form>

          <p className="mt-6 text-center text-xs text-silver-dim">
            Apex accounts are created by our team. To request access,{" "}
            <Link to="/contact" className="text-silver-bright underline-offset-4 hover:underline">start Discovery</Link>.
          </p>
        </div>
      </Section>
    </>
  );
}

function Field({
  icon: Icon,
  type,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & {
  icon: React.ComponentType<{ className?: string }>;
}) {
  const [reveal, setReveal] = useState(false);
  const isPassword = type === "password";
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-silver-dim" />
      <input
        {...props}
        type={isPassword && reveal ? "text" : type}
        className={`w-full rounded-lg border border-white/10 bg-white/[0.02] py-3 pl-10 text-sm text-silver-bright placeholder:text-silver-dim/60 focus:border-primary/60 focus:outline-none focus:ring-2 focus:ring-primary/30 ${isPassword ? "pr-11" : "pr-4"}`}
      />
      {isPassword && (
        <button
          type="button"
          onClick={() => setReveal((v) => !v)}
          aria-label={reveal ? "Hide password" : "Show password"}
          aria-pressed={reveal}
          className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-silver-dim transition-colors hover:text-silver-bright focus:outline-none focus:ring-2 focus:ring-primary/30"
        >
          {reveal ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      )}
    </div>
  );
}


function GoogleGlyph() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3c-1.7 4.7-6.2 8-11.3 8a12 12 0 1 1 0-24 12 12 0 0 1 8.5 3.5l5.7-5.7A20 20 0 1 0 44 24c0-1.2-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 16 19 13 24 13a12 12 0 0 1 8.5 3.5l5.7-5.7A20 20 0 0 0 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44a20 20 0 0 0 13.5-5.2l-6.2-5.2A12 12 0 0 1 12.8 28l-6.5 5A20 20 0 0 0 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3a12 12 0 0 1-4 5.6l6.2 5.2C41.2 35.6 44 30.3 44 24c0-1.2-.1-2.4-.4-3.5z" />
    </svg>
  );
}
