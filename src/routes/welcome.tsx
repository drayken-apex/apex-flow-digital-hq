import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { ArrowRight, Check, CheckCircle2, Circle, Loader2 } from "lucide-react";
import { PageHero, Section } from "@/components/site/Section";
import { useAuth } from "@/hooks/use-auth";
import { useRoles, ROLE_LABEL } from "@/hooks/use-role";

export const Route = createFileRoute("/welcome")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Welcome to Apex Flow Solutions" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: WelcomePage,
});

type Step = { id: string; title: string; body: string; to: string; cta: string };

const CUSTOMER_STEPS: Step[] = [
  {
    id: "workspace",
    title: "Open your organization workspace",
    body: "Your projects, roadmap, documents, and billing all live in one place.",
    to: "/portal",
    cta: "Go to my workspace",
  },
  {
    id: "discovery",
    title: "Review your discovery and roadmap",
    body: "See what we captured about your operations and what we're building first.",
    to: "/portal/discovery",
    cta: "Review discovery",
  },
  {
    id: "messages",
    title: "Message us directly",
    body: "Questions, context, files — send them straight to our team, no ticket queue.",
    to: "/portal/messages",
    cta: "Open messages",
  },
  {
    id: "documents",
    title: "Upload your key documents",
    body: "Contracts, process docs, and account details we need to build around your operations.",
    to: "/portal/documents",
    cta: "Add documents",
  },
  {
    id: "profile",
    title: "Confirm your contact details",
    body: "Make sure the right people get invoices, updates, and approval requests.",
    to: "/portal/settings",
    cta: "Review details",
  },
];

const EMPLOYEE_STEPS: Step[] = [
  {
    id: "team-home",
    title: "Start at your team home",
    body: "Your assigned work, milestones, and updates are gathered there.",
    to: "/employee",
    cta: "Go to team home",
  },
  {
    id: "projects",
    title: "Check your assigned projects",
    body: "Every project you're on, with the current milestone and what's next.",
    to: "/employee/projects",
    cta: "View my projects",
  },
  {
    id: "notifications",
    title: "Turn on your notifications",
    body: "Get pinged when work is assigned to you or a milestone moves.",
    to: "/employee/notifications",
    cta: "Open notifications",
  },
  {
    id: "messages",
    title: "Introduce yourself in messages",
    body: "Say hello on your active accounts so customers know who they're working with.",
    to: "/employee/messages",
    cta: "Open messages",
  },
];

const OWNER_STEPS: Step[] = [
  {
    id: "console",
    title: "Open the Owner Console",
    body: "Leads, organizations, projects, billing, and revenue in one control surface.",
    to: "/admin",
    cta: "Open Owner Console",
  },
  {
    id: "team",
    title: "Invite your team and customers",
    body: "Send password setup emails and designate who is a worker and who is a customer.",
    to: "/admin/team",
    cta: "Manage team roster",
  },
  {
    id: "prospects",
    title: "Fill the pipeline",
    body: "Sweep for organizations near you, enrich contacts, and send outreach.",
    to: "/admin/prospects",
    cta: "Open Prospect Finder",
  },
  {
    id: "permissions",
    title: "Set role permissions",
    body: "Decide exactly what admins, managers, and workers can see and change.",
    to: "/admin/permissions",
    cta: "Open permissions",
  },
  {
    id: "emails",
    title: "Review your email wording",
    body: "Preview and adjust the password setup and follow-up emails before they go out.",
    to: "/admin/emails",
    cta: "Open email wording",
  },
];

function WelcomePage() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { primary, isPlatformOwner, isAdmin, isManager, isEmployee, workspaceHome, loading } = useRoles();

  useEffect(() => {
    if (!authLoading && !user) navigate({ to: "/auth" });
  }, [authLoading, user, navigate]);

  const staff = isPlatformOwner || isAdmin || isManager;
  const steps = staff ? OWNER_STEPS : isEmployee ? EMPLOYEE_STEPS : CUSTOMER_STEPS;
  const audience = staff ? "your console" : isEmployee ? "your team workspace" : "your organization workspace";

  return (
    <>
      <PageHero
        eyebrow="You're all set"
        title={<>Welcome to Apex.</>}
        description={`Your account is active. Here's exactly where to go first in ${audience}.`}
      />
      <Section>
        <div className="mx-auto max-w-3xl space-y-6">
          <div className="rounded-2xl surface-card p-6 md:p-8">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
              <div>
                <p className="text-sm font-semibold text-silver-bright">Your password is set and your access is live.</p>
                <p className="mt-1 text-sm text-silver-dim">
                  Signed in as {user?.email ?? "your account"}
                  {loading ? null : primary ? ` · ${ROLE_LABEL[primary]}` : " · access pending assignment"}.
                </p>
                {!loading && !primary && (
                  <p className="mt-2 text-xs text-silver-dim">
                    We haven't assigned your role yet. You can still sign in — reach out and we'll finish setting up
                    your access.
                  </p>
                )}
              </div>
            </div>
            <Link
              to={workspaceHome}
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Continue to my workspace
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="space-y-3">
            {steps.map((s, i) => (
              <div key={s.to} className="rounded-2xl surface-card p-5 md:p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-xs uppercase tracking-wider text-silver-dim">Step {i + 1}</p>
                    <h2 className="mt-1 font-display text-base font-semibold text-silver-bright">{s.title}</h2>
                    <p className="mt-1 text-sm text-silver-dim">{s.body}</p>
                  </div>
                  <Link
                    to={s.to}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/10 px-4 py-2 text-xs font-semibold text-silver-bright transition-colors hover:border-primary/50 hover:text-primary"
                  >
                    {s.cta}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>

          <p className="text-center text-xs text-silver-dim">
            Need something that isn't here?{" "}
            <Link to="/contact" className="text-primary hover:underline">
              Tell us what you're trying to do
            </Link>
            .
          </p>
        </div>
      </Section>
    </>
  );
}
