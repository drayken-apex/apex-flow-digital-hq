import { createFileRoute } from "@tanstack/react-router";
import { Gift, DollarSign, Users, Send } from "lucide-react";
import { useState } from "react";
import { z } from "zod";
import { PageHero, Section } from "@/components/site/Section";
import { ConfirmationCard } from "@/components/site/ConfirmationCard";
import { submitLead } from "@/lib/leads";
import { useFormStartTracking } from "@/lib/funnel";


export const Route = createFileRoute("/referrals")({
  head: () => ({
    meta: [
      { title: "Refer a Friend — Apex Flow Solutions" },
      { name: "description", content: "Know someone who'd benefit from Apex Flow? Send us their name and we'll thank you personally when they sign on." },
      { property: "og:title", content: "Refer a Friend — Apex Flow Solutions" },
      { property: "og:description", content: "Refer someone to Apex Flow and earn a personal thank-you." },
      { property: "og:url", content: "https://www.apexflowsolutions.org/referrals" },
      { property: "og:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
      { name: "twitter:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
    ],
    links: [{ rel: "canonical", href: "https://www.apexflowsolutions.org/referrals" }],
  }),
  component: ReferralsPage,
});

const schema = z.object({
  your_name: z.string().trim().min(2, "Please enter your name").max(100),
  your_email: z.string().trim().email("Enter a valid email").max(255),
  your_phone: z.string().trim().max(30).optional().or(z.literal("")),
  referral_name: z.string().trim().min(2, "Who are you referring?").max(120),
  referral_org: z.string().trim().max(160).optional().or(z.literal("")),
  referral_contact: z.string().trim().min(3, "Add an email or phone we can reach them at").max(200),
  relationship: z.string().trim().max(200).optional().or(z.literal("")),
  note: z.string().trim().max(1200).optional().or(z.literal("")),
  reward: z.enum(["cash", "credit", "either"]),
});

function ReferralsPage() {
  const onFormFocus = useFormStartTracking("referrals");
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
      const message =
        `Referral: ${d.referral_name}${d.referral_org ? ` (${d.referral_org})` : ""}\n` +
        `Best way to reach them: ${d.referral_contact}\n` +
        (d.relationship ? `Relationship: ${d.relationship}\n` : "") +
        (d.note ? `\nNote:\n${d.note}\n` : "") +
        `\nPreferred thank-you: ${d.reward}`;
      await submitLead({
        source: "other",
        full_name: d.your_name,
        email: d.your_email,
        phone: d.your_phone || null,
        message,
        metadata: {
          kind: "referral",
          referral: {
            name: d.referral_name,
            organization: d.referral_org || null,
            contact: d.referral_contact,
            relationship: d.relationship || null,
            reward_preference: d.reward,
          },
        },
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
        eyebrow="Referrals"
        title={<>Know someone we should meet? We'll thank you personally.</>}
        description="If a friend, family member, or someone in your network would benefit from Apex Flow, tell us who they are — and pick how you'd like us to say thanks when they sign on."
      />

      <Section className="pb-16">
        <div className="grid gap-5 md:grid-cols-3">
          {[
            { icon: Users, t: "You introduce", b: "Send us their name and the best way to say hello." },
            { icon: Gift, t: "We take care of them", b: "We reach out warmly, on your behalf, and handle everything from there." },
            { icon: DollarSign, t: "You get thanked", b: "Cash bonus or service credit — your choice — on every signed customer." },
          ].map((s) => (
            <div key={s.t} className="rounded-2xl surface-card p-7 text-center">
              <div className="mx-auto mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-primary/30 bg-primary/10 text-primary"><s.icon className="h-5 w-5" /></div>
              <div className="font-display text-lg font-semibold text-silver-bright">{s.t}</div>
              <p className="mt-2 text-sm text-silver-dim">{s.b}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section className="pb-32">
        {status === "sent" && submitted ? (
          <div className="mx-auto max-w-3xl">
            <ConfirmationCard
              firstName={submitted.your_name}
              headline={`Thank you, ${submitted.your_name.split(" ")[0]} — this means a lot.`}
              body={
                <>
                  <p>
                    Referrals from people I trust are how this business grows, so
                    I take them personally. Here's how I'll handle it from here:
                  </p>
                  <ul className="list-disc pl-5 space-y-1">
                    <li>I'll reach out to you first at <span className="text-silver-bright">{submitted.your_email}</span> to make sure we're aligned on the intro.</li>
                    <li>Then I'll contact <span className="text-silver-bright">{submitted.referral_name}</span> warmly — no cold-pitch, no pressure.</li>
                    <li>If they sign on, I'll set up your <span className="text-silver-bright">{submitted.reward === "cash" ? "cash bonus" : submitted.reward === "credit" ? "service credit" : "thank-you (your pick)"}</span> right away.</li>
                  </ul>
                </>
              }
              echo={[
                { label: "Referring", value: `${submitted.referral_name}${submitted.referral_org ? ` (${submitted.referral_org})` : ""}` },
                { label: "Best contact", value: submitted.referral_contact },
                { label: "Relationship", value: submitted.relationship ?? "" },
                { label: "Preferred thank-you", value: submitted.reward === "cash" ? "Cash bonus" : submitted.reward === "credit" ? "Service credit" : "Surprise me" },
                { label: "Your note", value: submitted.note ?? "" },
              ]}
              onReset={() => {
                setSubmitted(null);
                setStatus("idle");
              }}
              ctaLabel="Refer someone else"
            />
          </div>
        ) : (
          <form onSubmit={submit} onFocusCapture={onFormFocus} noValidate className="mx-auto max-w-3xl rounded-2xl surface-card p-8 md:p-10">
            <h2 className="font-display text-2xl font-semibold text-silver-bright">Send us a referral</h2>
            <p className="mt-2 text-sm text-silver-dim">Takes about a minute. We'll follow up with you before we reach out to them.</p>

            <div className="mt-8">
              <div className="text-xs uppercase tracking-[0.14em] text-silver-dim">About you</div>
              <div className="mt-3 grid gap-5 sm:grid-cols-2">
                <Field label="Your name" name="your_name" required error={errors.your_name} />
                <Field label="Your email" name="your_email" type="email" required error={errors.your_email} />
                <Field label="Your phone (optional)" name="your_phone" type="tel" error={errors.your_phone} />
              </div>
            </div>

            <div className="mt-8">
              <div className="text-xs uppercase tracking-[0.14em] text-silver-dim">Who you're referring</div>
              <div className="mt-3 grid gap-5 sm:grid-cols-2">
                <Field label="Their name" name="referral_name" required error={errors.referral_name} />
                <Field label="Their organization (optional)" name="referral_org" error={errors.referral_org} />
                <Field label="How to reach them (email or phone)" name="referral_contact" required error={errors.referral_contact} full />
                <Field label="How do you know them? (optional)" name="relationship" error={errors.relationship} full />
              </div>
              <div className="mt-5">
                <label className="mb-2 block text-xs font-medium uppercase tracking-[0.14em] text-silver-dim">Anything we should know before we reach out?</label>
                <textarea
                  name="note"
                  rows={4}
                  className="w-full rounded-lg border border-white/10 bg-white/[0.02] px-4 py-3 text-sm text-silver-bright placeholder:text-silver-dim/60 focus:border-primary/60 focus:outline-none focus:ring-2 focus:ring-primary/30"
                  placeholder="What they're working on, what prompted the intro, and when a good time to reach out might be — anything helpful."
                />
                {errors.note && <p className="mt-2 text-xs text-destructive">{errors.note}</p>}
              </div>
            </div>

            <div className="mt-8">
              <div className="text-xs uppercase tracking-[0.14em] text-silver-dim">How should we thank you?</div>
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                {[
                  { v: "cash", t: "Cash bonus" },
                  { v: "credit", t: "Service credit" },
                  { v: "either", t: "Surprise me" },
                ].map((o, i) => (
                  <label key={o.v} className="flex cursor-pointer items-center gap-3 rounded-lg border border-white/10 bg-white/[0.02] px-4 py-3 text-sm text-silver-bright has-[:checked]:border-primary/60 has-[:checked]:bg-primary/10">
                    <input type="radio" name="reward" value={o.v} defaultChecked={i === 0} className="accent-primary" />
                    {o.t}
                  </label>
                ))}
              </div>
              {errors.reward && <p className="mt-2 text-xs text-destructive">{errors.reward}</p>}
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="submit"
                disabled={status === "sending"}
                className="group inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-[0_0_30px_-8px_oklch(0.62_0.215_252_/_0.7)] transition-all hover:-translate-y-0.5 disabled:opacity-60"
              >
                {status === "sending" ? "Sending…" : "Send referral"}
                <Send className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </button>
              {status === "error" && <p className="text-sm text-destructive">We couldn't submit your referral. Please try again in a moment, or call us at (417) 598-7587.</p>}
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
  full,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  error?: string;
  full?: boolean;
}) {
  return (
    <div className={full ? "sm:col-span-2" : ""}>
      <label className="mb-2 block text-xs font-medium uppercase tracking-[0.14em] text-silver-dim">{label}</label>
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
