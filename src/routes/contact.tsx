import { createFileRoute } from "@tanstack/react-router";
import { Mail, MapPin, Phone, Clock, Send } from "lucide-react";
import { useState } from "react";
import { saveVisitorDetails } from "@/lib/visitor-context";
import { z } from "zod";
import { PageHero, Section } from "@/components/site/Section";
import { ConfirmationCard } from "@/components/site/ConfirmationCard";
import { submitLead } from "@/lib/leads";
import { getCapabilityBySlug } from "@/lib/capabilities-catalog";
import { useFormStartTracking } from "@/lib/funnel";


const inquiries: Record<string, string> = {
  "individual-project": "Individual project",
  launchflex: "LaunchFlex startup support",
};

export const Route = createFileRoute("/contact")({
  validateSearch: (search: Record<string, unknown>) => {
    const service = typeof search.service === "string" ? search.service : "";
    const validService = Object.prototype.hasOwnProperty.call(inquiries, service) || getCapabilityBySlug(service);
    const from = typeof search.from === "string" && /^\/[a-z0-9/#-]{1,100}$/i.test(search.from)
      ? search.from
      : undefined;
    return { service: validService ? service : undefined, from };
  },
  head: () => ({
    meta: [
      { title: "Contact Apex Flow Solutions — Talk to the Team Building Your Platform" },
      {
        name: "description",
        content:
          "Reach Apex Flow Solutions directly. Call (417) 598-7587, email apex@apexflowsolutions.org, or send a message — real replies from real people, usually within a few hours during business days.",
      },
      { property: "og:title", content: "Contact — Apex Flow Solutions" },
      {
        property: "og:description",
        content:
          "Call, email, or message the team behind Apex Flow — the AI-powered operations platform for organizations. Real replies, usually within hours.",
      },
      { property: "og:url", content: "https://www.apexflowsolutions.org/contact" },
      { property: "og:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
      { name: "twitter:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
    ],
    links: [{ rel: "canonical", href: "https://www.apexflowsolutions.org/contact" }],
  }),
  component: ContactPage,
});

const schema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(100),
  business: z.string().trim().max(120).optional(),
  email: z.string().trim().email("Enter a valid email").max(255),
  phone: z.union([z.literal(""), z.string().trim().min(7, "Enter a valid phone").max(30)]),
  message: z.string().trim().min(10, "Tell us a bit more").max(2000),
});

function ContactPage() {
  const { service, from } = Route.useSearch();
  const inquiry = service ? (Object.prototype.hasOwnProperty.call(inquiries, service) ? inquiries[service] : getCapabilityBySlug(service)?.item.title) : undefined;
  const onFormFocus = useFormStartTracking("contact");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState<z.infer<typeof schema> | null>(null);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const parsed = schema.safeParse(Object.fromEntries(fd));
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
        source: "contact",
        full_name: parsed.data.name,
        email: parsed.data.email,
        phone: parsed.data.phone,
        business_name: parsed.data.business ?? null,
        message: parsed.data.message,
        metadata: { service, source_route: from },
      });
      saveVisitorDetails({
        name: parsed.data.name,
        email: parsed.data.email,
        phone: parsed.data.phone,
        organization: parsed.data.business ?? "",
        goal: parsed.data.message,
      });
      setSubmitted(parsed.data);
      setStatus("sent");
      form.reset();
    } catch {
      setStatus("error");
    }
  };


  return (
    <>
      <PageHero
        eyebrow="Contact"
        title={<>Tell us what you need.</>}
        description="Tell us what you want to build, improve, or connect. You can also call or email Apex directly."
      />

      <Section>
        <div className="grid gap-10 lg:grid-cols-[1.2fr_1fr]">
          {status === "sent" && submitted ? (
            <ConfirmationCard
              firstName={submitted.name}
              headline={`Message received, ${submitted.name.split(" ")[0]}.`}
              body={
                <>
                  <p>
                    Thanks for reaching out. I read every message that comes in here
                    personally — no autoresponder, no ticket queue.
                  </p>
                  <p>
                    I'll write you back at <span className="text-silver-bright">{submitted.email}</span>
                    {submitted.phone ? <> or give you a call at <span className="text-silver-bright">{submitted.phone}</span></> : null}{" "}
                    within one business day (usually much sooner).
                  </p>
                </>
              }
              echo={[
                { label: "Name", value: submitted.name },
                { label: "Organization", value: submitted.business ?? "" },
                { label: "Email", value: submitted.email },
                { label: "Phone", value: submitted.phone },
                { label: "Your message", value: submitted.message },
              ]}
              onReset={() => {
                setSubmitted(null);
                setStatus("idle");
              }}
              ctaLabel="Send another message"
            />
          ) : (
            <form
              onSubmit={submit} onFocusCapture={onFormFocus}
              noValidate
              className="rounded-2xl surface-card p-8 md:p-10"
            >
              <h2 className="font-display text-2xl font-semibold text-silver-bright">
                Send us a message
              </h2>
              <p className="mt-2 text-sm text-silver-dim">
                Share a few details so we can follow up about scope and next steps.
              </p>

              {inquiry && <p className="mt-4 text-sm font-semibold text-silver-bright">{inquiry}</p>}
              <div className="mt-8 grid gap-5 sm:grid-cols-2">
                <Field label="Your name" name="name" required error={errors.name} />
                <Field label="Organization (optional)" name="business" error={errors.business} />
                <Field label="Email" name="email" type="email" required error={errors.email} />
                <Field label="Phone (optional)" name="phone" type="tel" error={errors.phone} />
              </div>
              <div className="mt-5">
                <label className="mb-2 block text-xs font-medium uppercase tracking-[0.14em] text-silver-dim">
                  What's on your mind?
                </label>
                <textarea
                  name="message"
                  rows={5}
                  required
                  className="w-full rounded-lg border border-white/10 bg-white/[0.02] px-4 py-3 text-sm text-silver-bright placeholder:text-silver-dim/60 focus:border-primary/60 focus:outline-none focus:ring-2 focus:ring-primary/30"
                  placeholder="A few sentences on what you're working on, the outcome you're after, and any context that helps us come prepared."
                />
                {errors.message && (
                  <p className="mt-2 text-xs text-destructive">{errors.message}</p>
                )}
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="submit"
                  disabled={status === "sending"}
                  className="group inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-[0_0_30px_-8px_oklch(0.62_0.215_252_/_0.7)] transition-all hover:-translate-y-0.5 disabled:opacity-60"
                >
                  {status === "sending" ? "Sending…" : "Send message"}
                  <Send className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </button>
                {status === "error" && (
                  <p className="text-sm text-destructive">
                    We couldn't send your message. Please try again in a moment, or reach us directly at apex@apexflowsolutions.org or (417) 598-7587.
                  </p>
                )}
              </div>
            </form>
          )}


          <aside className="space-y-4">
            {[
              {
                icon: Phone,
                label: "Call us",
                value: "(417) 598-7587",
                href: "tel:+14175987587",
              },
              {
                icon: Mail,
                label: "Email us",
                value: "apex@apexflowsolutions.org",
                href: "mailto:apex@apexflowsolutions.org",
              },
              {
                icon: MapPin,
                label: "Headquarters",
                value: "Branson, Missouri · serving nationwide",
              },
              {
                icon: Clock,
                label: "Response time",
                value: "Within 1 business day",
              },
            ].map((c) => (
              <div
                key={c.label}
                className="flex gap-4 rounded-2xl surface-card p-6"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/12 text-primary">
                  <c.icon className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-xs uppercase tracking-[0.14em] text-silver-dim">
                    {c.label}
                  </div>
                  {c.href ? (
                    <a
                      href={c.href}
                      className="mt-1 block font-semibold text-silver-bright hover:text-primary"
                    >
                      {c.value}
                    </a>
                  ) : (
                    <div className="mt-1 font-semibold text-silver-bright">
                      {c.value}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </aside>
        </div>
      </Section>
    </>
  );
}

function Field({
  label,
  name,
  type = "text",
  required,
  error,
}: {
  label: string;
  name: string;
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
