import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarCheck2, MessageCircle, ClipboardList, Send } from "lucide-react";
import { useState } from "react";
import { saveVisitorDetails } from "@/lib/visitor-context";
import { z } from "zod";
import { CTAButton, PageHero, Section } from "@/components/site/Section";
import { ConfirmationCard } from "@/components/site/ConfirmationCard";
import { submitLead } from "@/lib/leads";
import { useFormStartTracking } from "@/lib/funnel";

export const Route = createFileRoute("/consultation")({
  head: () => ({
    meta: [
      { title: "Free Consultation — Apex Flow Solutions" },
      { name: "description", content: "Book a free 20-minute consultation. We'll map your fastest path to ROI and recommend the system to deploy first." },
      { property: "og:title", content: "Free Consultation — Apex Flow Solutions" },
      { property: "og:description", content: "A free 20-minute strategy call — no slides, no pressure." },
      { property: "og:url", content: "https://www.apexflowsolutions.org/consultation" },
      { property: "og:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
      { name: "twitter:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
    ],
    links: [{ rel: "canonical", href: "https://www.apexflowsolutions.org/consultation" }],
  }),
  component: Page,
});

const schema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(100),
  email: z.string().trim().email("Enter a valid email").max(255),
  phone: z.string().trim().min(7, "Enter a valid phone").max(30),
  when: z.string().trim().min(2, "Tell us when works").max(200),
  focus: z.string().trim().min(5, "A sentence or two is plenty").max(1500),
});

function Page() {
  const onFormFocus = useFormStartTracking("consultation");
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
      for (const issue of parsed.error.issues) map[issue.path[0] as string] = issue.message;
      setErrors(map);
      return;
    }
    setErrors({});
    setStatus("sending");
    try {
      const d = parsed.data;
      await submitLead({
        source: "other",
        full_name: d.name,
        email: d.email,
        phone: d.phone,
        message: `Requesting a free consultation.\n\nBest times: ${d.when}\n\nWhat's on their mind:\n${d.focus}`,
        metadata: {
          kind: "consultation_request",
          availability: d.when,
          focus: d.focus,
        },
      });
      saveVisitorDetails({ name: d.name, email: d.email, phone: d.phone, goal: d.focus });
      setSubmitted(d);
      setStatus("sent");
      form.reset();
    } catch {
      setStatus("error");
    }
  };

  return (
    <>
      <PageHero
        eyebrow="Free consultation"
        title={<>Twenty minutes that could change your operation.</>}
        description="No slides. No pressure. A real conversation about what you're trying to fix — and exactly what we'd build to make it easier."
      >
        <div className="flex flex-wrap gap-3">
          <CTAButton href="tel:+14175987587">Call (417) 598-7587</CTAButton>
          <CTAButton href="#request" variant="ghost">Request a slot</CTAButton>
        </div>
      </PageHero>

      <Section>
        <div className="grid gap-5 md:grid-cols-3">
          {[
            { icon: ClipboardList, t: "Discovery", b: "We learn about you, your team, and how you work today. No pitch — just questions." },
            { icon: MessageCircle, t: "Diagnosis", b: "We identify the biggest leverage points for your goals and flag anything that doesn't need us at all." },
            { icon: CalendarCheck2, t: "Recommendation", b: "A clear, prioritized plan — yours to keep, act on with anyone, or ignore. No commitment either way." },
          ].map((f) => (
            <div key={f.t} className="rounded-2xl surface-card p-7">
              <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-primary/30 bg-primary/10 text-primary"><f.icon className="h-5 w-5" /></div>
              <div className="font-display text-lg font-semibold text-silver-bright">{f.t}</div>
              <p className="mt-2 text-sm text-silver-dim">{f.b}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section id="request" className="pb-32">
        {status === "sent" && submitted ? (
          <div className="mx-auto max-w-3xl">
            <ConfirmationCard
              firstName={submitted.name}
              headline={`You're on my calendar list, ${submitted.name.split(" ")[0]}.`}
              body={
                <>
                  <p>
                    Thanks for asking for a slot. I do these calls personally — it's
                    twenty focused minutes, just you and me.
                  </p>
                  <p>
                    I'll look at the times you shared and reply to <span className="text-silver-bright">{submitted.email}</span>{" "}
                    within one business day with two or three specific options that fit.
                  </p>
                </>
              }
              echo={[
                { label: "Name", value: submitted.name },
                { label: "Email", value: submitted.email },
                { label: "Phone", value: submitted.phone },
                { label: "When works for you", value: submitted.when },
                { label: "What's on your mind", value: submitted.focus },
              ]}
              nextSteps={
                <>
                  You'll get a confirmation from me at <span className="text-silver-bright">{submitted.email}</span> with the
                  proposed times. Once we lock one in, I'll send a calendar invite with a dial-in number.
                  Prefer to grab a spot right now? Call me at{" "}
                  <a href="tel:+14175987587" className="text-primary hover:underline">(417) 598-7587</a>.
                </>
              }
              onReset={() => {
                setSubmitted(null);
                setStatus("idle");
              }}
              ctaLabel="Request another time"
            />
          </div>
        ) : (
          <form onSubmit={submit} onFocusCapture={onFormFocus} noValidate className="mx-auto max-w-3xl rounded-2xl surface-card p-8 md:p-10">
            <h2 className="font-display text-2xl font-semibold text-silver-bright">Request a slot</h2>
            <p className="mt-2 text-sm text-silver-dim">
              Tell me a bit about you and when works. I reply personally with a couple of times that fit — no auto-scheduler, no sales sequence, no obligation. Whatever you share stays with us; we don't sell or share your information. Curious what happens after this? <Link to="/how-it-works" className="text-primary hover:underline">See the six stages, step by step</Link>.
            </p>

            <div className="mt-8 grid gap-5 sm:grid-cols-2">
              <Field label="Your name" name="name" required error={errors.name} />
              <Field label="Email" name="email" type="email" required error={errors.email} />
              <Field label="Phone" name="phone" type="tel" required error={errors.phone} />
              <Field label="Best times (e.g. Tue/Thu afternoon CT)" name="when" required error={errors.when} />
            </div>

            <div className="mt-5">
              <label className="mb-2 block text-xs font-medium uppercase tracking-[0.14em] text-silver-dim">
                What's on your mind?
              </label>
              <textarea
                name="focus"
                rows={5}
                required
                className="w-full rounded-lg border border-white/10 bg-white/[0.02] px-4 py-3 text-sm text-silver-bright placeholder:text-silver-dim/60 focus:border-primary/60 focus:outline-none focus:ring-2 focus:ring-primary/30"
                placeholder="What are you trying to fix, build, or figure out? A few sentences is plenty — we'll come to the call prepared."
              />
              {errors.focus && <p className="mt-2 text-xs text-destructive">{errors.focus}</p>}
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="submit"
                disabled={status === "sending"}
                className="group inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-[0_0_30px_-8px_oklch(0.62_0.215_252_/_0.7)] transition-all hover:-translate-y-0.5 disabled:opacity-60"
              >
                {status === "sending" ? "Sending…" : "Request my slot"}
                <Send className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </button>
              {status === "error" && (
                <p className="text-sm text-destructive">
                  We couldn't submit your request. Please try again in a moment, or call us at (417) 598-7587.
                </p>
              )}
            </div>
          </form>
        )}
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
      <label className="mb-2 block text-xs font-medium uppercase tracking-[0.14em] text-silver-dim">
        {label}
        {required && <span className="text-primary"> *</span>}
      </label>
      <input
        name={name}
        type={type}
        required={required}
        className="w-full rounded-lg border border-white/10 bg-white/[0.02] px-4 py-3 text-sm text-silver-bright placeholder:text-silver-dim/60 focus:border-primary/60 focus:outline-none focus:ring-2 focus:ring-primary/30"
      />
      {error && <p className="mt-2 text-xs text-destructive">{error}</p>}
    </div>
  );
}
