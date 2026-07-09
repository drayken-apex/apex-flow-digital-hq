import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { Send, CheckCircle2 } from "lucide-react";
import { PageHero, Section } from "@/components/site/Section";
import { submitLead } from "@/lib/leads";

export const Route = createFileRoute("/demo")({
  head: () => ({
    meta: [
      { title: "Book a Demo — Apex Flow Solutions" },
      {
        name: "description",
        content:
          "See Apex Flow in action. Book a 20-minute live demo and watch AI capture, qualify, and book a customer end-to-end.",
      },
      { property: "og:title", content: "Book a Demo — Apex Flow Solutions" },
      {
        property: "og:description",
        content:
          "Book a 20-minute live demo and watch AI capture, qualify, and book a customer end-to-end.",
      },
      { property: "og:url", content: "https://www.apexflowsolutions.org/demo" },
      { property: "og:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
      { name: "twitter:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
    ],
    links: [{ rel: "canonical", href: "https://www.apexflowsolutions.org/demo" }],
  }),
  component: DemoPage,
});

const schema = z.object({
  name: z.string().trim().min(2).max(100),
  business: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(255),
  phone: z.string().trim().min(7).max(30),
  volume: z.string().trim().min(1),
  smsConsent: z.literal("on", {
    message: "SMS consent is required to receive demo details.",
  }),
});

function DemoPage() {
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    const parsed = schema.safeParse(data);
    if (!parsed.success) {
      const map: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        map[issue.path[0] as string] = issue.message;
      }
      setErrors(map);
      return;
    }
    setErrors({});
    setStatus("sending");
    try {
      await submitLead({
        source: "demo",
        full_name: parsed.data.name,
        email: parsed.data.email,
        phone: parsed.data.phone,
        business_name: parsed.data.business,
        sms_consent: true,
        marketing_consent: !!(data as Record<string, string>).marketingConsent,
        metadata: { volume: parsed.data.volume },
      });
      setStatus("sent");
    } catch (err) {
      setErrors({ form: err instanceof Error ? err.message : "Failed" });
      setStatus("idle");
    }
  };

  return (
    <>
      <PageHero
        eyebrow="Book a demo"
        title={<>Watch AI book a customer — on your phone number.</>}
        description="Twenty minutes. No slides. We'll spin up a live AI agent for your organization and demonstrate the full missed-call recovery flow end-to-end."
      />

      <Section>
        <div className="grid gap-10 lg:grid-cols-[1.05fr_1fr]">
          <div className="rounded-2xl surface-card p-8 md:p-10">
            {status === "sent" ? (
              <div className="py-10 text-center">
                <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-full bg-primary/15 text-primary">
                  <CheckCircle2 className="h-7 w-7" />
                </div>
                <h2 className="font-display text-2xl font-semibold text-silver-bright">
                  We've got your request.
                </h2>
                <p className="mx-auto mt-3 max-w-md text-silver-dim">
                  A real team member — not an autoresponder — will reach out within one business day to confirm a demo time that works for you. Nothing is scheduled or billed until you say yes. In the meantime, <Link to="/how-it-works" className="text-primary hover:underline">here's exactly what happens after the demo</Link>, from Discovery through launch.
                </p>
              </div>
            ) : (
              <form onSubmit={onSubmit} noValidate>
                <h2 className="font-display text-2xl font-semibold text-silver-bright">
                  Request your Apex Flow demo
                </h2>
                <p className="mt-2 text-sm text-silver-dim">
                  Tell us a bit about your organization — we'll tailor the demo. No credit card, no obligation, no automated dialer follow-up. We use your details only to prepare and confirm the demo.
                </p>

                <div className="mt-8 grid gap-5 sm:grid-cols-2">
                  <Field name="name" label="Full name" required error={errors.name} />
                  <Field name="business" label="Organization name" required error={errors.business} />
                  <Field name="email" label="Email" type="email" required error={errors.email} />
                  <Field name="phone" label="Phone" type="tel" required error={errors.phone} />
                </div>

                <div className="mt-5">
                  <label className="mb-2 block text-xs font-medium uppercase tracking-[0.14em] text-silver-dim">
                    Estimated missed calls per month
                    <span className="text-primary"> *</span>
                  </label>
                  <select
                    name="volume"
                    required
                    defaultValue=""
                    className="w-full rounded-lg border border-white/10 bg-white/[0.02] px-4 py-3 text-sm text-silver-bright focus:border-primary/60 focus:outline-none focus:ring-2 focus:ring-primary/30"
                  >
                    <option value="" disabled>
                      Select an option
                    </option>
                    <option value="0-25">0 – 25</option>
                    <option value="25-100">25 – 100</option>
                    <option value="100-500">100 – 500</option>
                    <option value="500+">500+</option>
                  </select>
                  {errors.volume && (
                    <p className="mt-2 text-xs text-destructive">{errors.volume}</p>
                  )}
                </div>

                <label className="mt-6 flex items-start gap-3 rounded-lg border border-white/[0.06] bg-white/[0.02] p-4 text-sm text-silver-dim">
                  <input
                    type="checkbox"
                    name="smsConsent"
                    className="mt-1 h-4 w-4 accent-[oklch(0.62_0.215_252)]"
                  />
                  <span>
                    By checking this box, I consent to receive non-marketing
                    text messages from{" "}
                    <span className="text-silver-bright">Apex Flow Solutions LLC</span>{" "}
                    about my demo request and onboarding. Message frequency
                    varies, message & data rates may apply. Text HELP for
                    assistance, reply STOP to opt out.
                  </span>
                </label>
                {errors.smsConsent && (
                  <p className="mt-2 text-xs text-destructive">{errors.smsConsent}</p>
                )}

                <label className="mt-3 flex items-start gap-3 rounded-lg border border-white/[0.06] bg-white/[0.02] p-4 text-sm text-silver-dim">
                  <input
                    type="checkbox"
                    name="marketingConsent"
                    className="mt-1 h-4 w-4 accent-[oklch(0.62_0.215_252)]"
                  />
                  <span>
                    Optional: I'd also like to receive marketing messages from{" "}
                    <span className="text-silver-bright">Apex Flow Solutions LLC</span>{" "}
                    — product updates, occasional offers. Reply STOP to opt
                    out at any time.
                  </span>
                </label>

                <div className="mt-8">
                  <button
                    type="submit"
                    disabled={status === "sending"}
                    className="group inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-[0_0_30px_-8px_oklch(0.62_0.215_252_/_0.7)] transition-all hover:-translate-y-0.5 disabled:opacity-60"
                  >
                    {status === "sending" ? "Submitting…" : "Request demo"}
                    <Send className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </button>
                </div>
              </form>
            )}
          </div>

          <aside className="space-y-4">
            <div className="rounded-2xl surface-card p-6">
              <div className="text-xs uppercase tracking-[0.14em] text-silver-dim">
                What to expect
              </div>
              <ul className="mt-4 space-y-3 text-sm text-silver">
                {[
                  "20-minute Zoom or phone walkthrough",
                  "Live AI agent demo using your organization's details",
                  "Custom ROI estimate for your call volume",
                  "Honest answers — no high-pressure sales",
                ].map((b) => (
                  <li key={b} className="flex gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    {b}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl surface-card p-6">
              <div className="text-xs uppercase tracking-[0.14em] text-silver-dim">
                Prefer to talk now?
              </div>
              <a
                href="tel:+14175987587"
                className="mt-2 block font-display text-xl font-semibold text-silver-bright hover:text-primary"
              >
                (417) 598-7587
              </a>
              <p className="mt-1 text-sm text-silver-dim">
                We answer between 8 AM and 6 PM Central.
              </p>
            </div>
          </aside>
        </div>
      </Section>
    </>
  );
}

function Field({
  name,
  label,
  type = "text",
  required,
  error,
}: {
  name: string;
  label: string;
  type?: string;
  required?: boolean;
  error?: string;
}) {
  return (
    <div>
      <label
        htmlFor={name}
        className="mb-2 block text-xs font-medium uppercase tracking-[0.14em] text-silver-dim"
      >
        {label}
        {required && <span className="text-primary"> *</span>}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        required={required}
        className="w-full rounded-lg border border-white/10 bg-white/[0.02] px-4 py-3 text-sm text-silver-bright placeholder:text-silver-dim/60 focus:border-primary/60 focus:outline-none focus:ring-2 focus:ring-primary/30"
      />
      {error && <p className="mt-2 text-xs text-destructive">{error}</p>}
    </div>
  );
}
