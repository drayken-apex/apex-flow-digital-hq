import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { Send } from "lucide-react";
import { PageHero, Section } from "@/components/site/Section";
import { ConfirmationCard } from "@/components/site/ConfirmationCard";
import { supabase } from "@/integrations/supabase/client";
import { trackFunnel, useFormStartTracking } from "@/lib/funnel";

export const Route = createFileRoute("/careers")({
  head: () => ({
    meta: [
      { title: "Careers at Apex Flow Solutions — Build the Operating Platform for Every Organization" },
      { name: "description", content: "Join the team building the AI-powered operations platform for businesses, nonprofits, churches, municipalities, healthcare, education, and manufacturers. Engineering, design, AI, and operations roles." },
      { property: "og:title", content: "Careers — Apex Flow Solutions" },
      { property: "og:description", content: "Help build the AI-powered operations platform for organizations of every kind. Engineering, design, AI, and operations." },
      { property: "og:url", content: "https://www.apexflowsolutions.org/careers" },
      { property: "og:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
      { name: "twitter:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
    ],
    links: [{ rel: "canonical", href: "https://www.apexflowsolutions.org/careers" }],
  }),
  component: CareersPage,
});

const schema = z.object({
  full_name: z.string().trim().min(2, "Enter your name").max(120),
  email: z.string().trim().email("Enter a valid email").max(255),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  location: z.string().trim().max(160).optional().or(z.literal("")),
  role_interest: z.string().trim().min(2, "What role are you applying for?").max(160),
  experience_years: z.string().trim().max(4).optional().or(z.literal("")),
  work_eligibility: z.string().trim().max(200).optional().or(z.literal("")),
  earliest_start: z.string().trim().max(120).optional().or(z.literal("")),
  desired_pay: z.string().trim().max(80).optional().or(z.literal("")),
  resume_url: z.string().trim().url("Enter a valid URL").max(500).optional().or(z.literal("")),
  portfolio_url: z.string().trim().url("Enter a valid URL").max(500).optional().or(z.literal("")),
  linkedin_url: z.string().trim().url("Enter a valid URL").max(500).optional().or(z.literal("")),
  referral_source: z.string().trim().max(200).optional().or(z.literal("")),
  cover_letter: z.string().trim().max(4000).optional().or(z.literal("")),
});

function CareersPage() {
  const onFormFocus = useFormStartTracking("careers");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [submitted, setSubmitted] = useState<z.infer<typeof schema> | null>(null);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const parsed = schema.safeParse(Object.fromEntries(fd));
    if (!parsed.success) {
      const map: Record<string, string> = {};
      for (const issue of parsed.error.issues) map[issue.path[0] as string] = issue.message;
      setErrors(map);
      return;
    }
    setErrors({});
    setStatus("sending");
    const d = parsed.data;
    const yearsNum = d.experience_years ? Number.parseInt(d.experience_years, 10) : null;
    const { error } = await (supabase as unknown as { from: (t: string) => { insert: (v: unknown) => Promise<{ error: unknown }> } })
      .from("job_applications")
      .insert({
        full_name: d.full_name,
        email: d.email.toLowerCase(),
        phone: d.phone || null,
        location: d.location || null,
        role_interest: d.role_interest,
        experience_years: Number.isFinite(yearsNum as number) ? yearsNum : null,
        work_eligibility: d.work_eligibility || null,
        earliest_start: d.earliest_start || null,
        desired_pay: d.desired_pay || null,
        resume_url: d.resume_url || null,
        portfolio_url: d.portfolio_url || null,
        linkedin_url: d.linkedin_url || null,
        referral_source: d.referral_source || null,
        cover_letter: d.cover_letter || null,
        user_agent: typeof navigator !== "undefined" ? navigator.userAgent : null,
        referrer_path: typeof window !== "undefined" ? window.location.pathname : null,
      });
    if (error) {
      console.error(error);
      setErrorMsg("We couldn't submit your application right now. Please try again in a moment, or email careers@apexflowsolutions.org.");
      setStatus("error");
      trackFunnel("form_error", "careers", { reason: "insert_failed" });
      return;
    }

    trackFunnel("form_submit", "careers");

    // Fire-and-forget admin notification email to drayken@apexflowsolutions.org
    try {
      void fetch("/lovable/email/transactional/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        keepalive: true,
        body: JSON.stringify({
          templateName: "admin-notification",
          recipientEmail: "drayken@apexflowsolutions.org",
          idempotencyKey: `career-${d.email}-${Date.now()}`,
          templateData: {
            source: "career_application",
            fullName: d.full_name,
            email: d.email,
            phone: d.phone ?? "",
            businessName: "",
            message: d.cover_letter ?? "",
            referrerPath: typeof window !== "undefined" ? window.location.pathname : "",
            submittedAt: new Date().toISOString(),
            metadataJson: JSON.stringify(
              {
                role: d.role_interest,
                location: d.location,
                experience_years: d.experience_years,
                work_eligibility: d.work_eligibility,
                earliest_start: d.earliest_start,
                desired_pay: d.desired_pay,
                resume_url: d.resume_url,
                portfolio_url: d.portfolio_url,
                linkedin_url: d.linkedin_url,
                referral_source: d.referral_source,
              },
              null,
              2,
            ),
          },
        }),
      }).catch((err) => console.warn("Admin notification failed", err));
    } catch (err) {
      console.warn("Admin notification failed to dispatch", err);
    }

    setSubmitted(d);
    setStatus("sent");
    form.reset();
  };

  return (
    <>
      <PageHero
        eyebrow="Careers"
        title={<>Build the operating system of the modern organization.</>}
        description="We're small, senior, and shipping. If your craft is uncommonly high, tell us about yourself — we read every application."
      />

      <Section className="pb-32">
        {status === "sent" && submitted ? (
          <div className="mx-auto max-w-3xl">
            <ConfirmationCard
              firstName={submitted.full_name}
              headline={`Application received, ${submitted.full_name.split(" ")[0]}.`}
              body={
                <>
                  <p>
                    Thanks for applying to join Apex Flow. Every application is read
                    personally — no black hole, no auto-reject bots.
                  </p>
                  <p>
                    If your background lines up with what we're building, I'll reach
                    out to <span className="text-silver-bright">{submitted.email}</span> to schedule a first conversation.
                  </p>
                </>
              }
              echo={[
                { label: "Name", value: submitted.full_name },
                { label: "Email", value: submitted.email },
                { label: "Role", value: submitted.role_interest },
                submitted.location ? { label: "Location", value: submitted.location } : null,
                submitted.experience_years ? { label: "Experience", value: `${submitted.experience_years} yrs` } : null,
                submitted.resume_url ? { label: "Résumé", value: submitted.resume_url } : null,
                submitted.portfolio_url ? { label: "Portfolio", value: submitted.portfolio_url } : null,
                submitted.linkedin_url ? { label: "LinkedIn", value: submitted.linkedin_url } : null,
              ].filter(Boolean) as { label: string; value: string }[]}
              nextSteps={
                <>
                  Expect to hear from me within a few business days at{" "}
                  <span className="text-silver-bright">{submitted.email}</span>. In the meantime, feel free to send anything
                  else you'd like us to see to <a href="mailto:drayken@apexflowsolutions.org" className="text-primary hover:underline">drayken@apexflowsolutions.org</a>.
                </>
              }
              onReset={() => {
                setSubmitted(null);
                setStatus("idle");
              }}
              ctaLabel="Submit another application"
            />
          </div>
        ) : (
          <form onSubmit={submit} onFocusCapture={onFormFocus} noValidate className="mx-auto max-w-3xl rounded-2xl surface-card p-8 md:p-10">
            <h2 className="font-display text-2xl font-semibold text-silver-bright">Apply to join Apex Flow</h2>
            <p className="mt-2 text-sm text-silver-dim">
              Takes about 5 minutes. Links (resume, portfolio, LinkedIn) are welcome — we'd rather see the work than read a template.
            </p>

            <div className="mt-8">
              <div className="text-xs uppercase tracking-[0.14em] text-silver-dim">About you</div>
              <div className="mt-3 grid gap-5 sm:grid-cols-2">
                <Field label="Full name" name="full_name" required error={errors.full_name} />
                <Field label="Email" name="email" type="email" required error={errors.email} />
                <Field label="Phone (optional)" name="phone" type="tel" error={errors.phone} />
                <Field label="Location (city, state)" name="location" error={errors.location} />
              </div>
            </div>

            <div className="mt-8">
              <div className="text-xs uppercase tracking-[0.14em] text-silver-dim">The role</div>
              <div className="mt-3 grid gap-5 sm:grid-cols-2">
                <Field label="Role you're applying for" name="role_interest" required error={errors.role_interest} full />
                <Field label="Years of relevant experience" name="experience_years" type="number" error={errors.experience_years} />
                <Field label="Desired compensation (optional)" name="desired_pay" error={errors.desired_pay} />
                <Field label="Work eligibility" name="work_eligibility" placeholder="e.g. US citizen, need sponsorship, contractor" error={errors.work_eligibility} full />
                <Field label="Earliest start date" name="earliest_start" placeholder="e.g. 2 weeks, immediate, June 1" error={errors.earliest_start} full />
              </div>
            </div>

            <div className="mt-8">
              <div className="text-xs uppercase tracking-[0.14em] text-silver-dim">Your work</div>
              <div className="mt-3 grid gap-5 sm:grid-cols-2">
                <Field label="Résumé link (Drive, Notion, PDF URL)" name="resume_url" type="url" placeholder="https://…" error={errors.resume_url} full />
                <Field label="Portfolio / GitHub" name="portfolio_url" type="url" placeholder="https://…" error={errors.portfolio_url} />
                <Field label="LinkedIn" name="linkedin_url" type="url" placeholder="https://…" error={errors.linkedin_url} />
                <Field label="How did you hear about us? (optional)" name="referral_source" error={errors.referral_source} full />
              </div>
              <div className="mt-5">
                <label className="mb-2 block text-xs font-medium uppercase tracking-[0.14em] text-silver-dim">
                  Cover letter — why Apex, and what you'd bring
                </label>
                <textarea
                  name="cover_letter"
                  rows={6}
                  className="w-full rounded-lg border border-white/10 bg-white/[0.02] px-4 py-3 text-sm text-silver-bright placeholder:text-silver-dim/60 focus:border-primary/60 focus:outline-none focus:ring-2 focus:ring-primary/30"
                  placeholder="A few paragraphs is plenty. Tell us how you think about the craft — not just what you've shipped."
                />
                {errors.cover_letter && <p className="mt-2 text-xs text-destructive">{errors.cover_letter}</p>}
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="submit"
                disabled={status === "sending"}
                className="group inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-[0_0_30px_-8px_oklch(0.62_0.215_252_/_0.7)] transition-all hover:-translate-y-0.5 disabled:opacity-60"
              >
                {status === "sending" ? "Submitting…" : "Submit application"}
                <Send className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </button>
              {status === "error" && <p className="text-sm text-destructive">{errorMsg}</p>}
            </div>
          </form>
        )}
      </Section>
    </>
  );
}

function Field({
  label, name, type = "text", required, error, full, placeholder,
}: {
  label: string; name: string; type?: string; required?: boolean; error?: string; full?: boolean; placeholder?: string;
}) {
  return (
    <div className={full ? "sm:col-span-2" : ""}>
      <label className="mb-2 block text-xs font-medium uppercase tracking-[0.14em] text-silver-dim">{label}</label>
      <input
        name={name}
        type={type}
        required={required}
        placeholder={placeholder}
        className="w-full rounded-lg border border-white/10 bg-white/[0.02] px-4 py-3 text-sm text-silver-bright placeholder:text-silver-dim/60 focus:border-primary/60 focus:outline-none focus:ring-2 focus:ring-primary/30"
      />
      {error && <p className="mt-2 text-xs text-destructive">{error}</p>}
    </div>
  );
}
