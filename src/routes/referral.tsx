import { createFileRoute } from "@tanstack/react-router";
import { CTAButton, PageHero, Section } from "@/components/site/Section";
import { Gift, DollarSign, Users } from "lucide-react";

export const Route = createFileRoute("/referral")({
  head: () => ({
    meta: [
      { title: "Referral Program — Apex Flow Solutions" },
      { name: "description", content: "Refer a business to Apex Flow and earn — for every customer you send our way." },
      { property: "og:title", content: "Referral Program — Apex Flow Solutions" },
      { property: "og:description", content: "Refer a business to Apex Flow and earn." },
      { property: "og:url", content: "/referral" },
    ],
    links: [{ rel: "canonical", href: "/referral" }],
  }),
  component: () => (
    <>
      <PageHero
        eyebrow="Referrals"
        title={<>Send us a business. Get paid.</>}
        description="If someone you know would benefit from Apex Flow, we'd love to talk to them — and we'll thank you generously when they sign on."
      >
        <CTAButton to="/contact">Refer a business</CTAButton>
      </PageHero>
      <Section className="pb-32">
        <div className="grid gap-5 md:grid-cols-3">
          {[
            { icon: Users, t: "Refer", b: "Introduce us by email or send them our way." },
            { icon: Gift, t: "We deliver", b: "We onboard them and stand up their system." },
            { icon: DollarSign, t: "You earn", b: "Cash bonus or service credit on every signed customer." },
          ].map((s) => (
            <div key={s.t} className="rounded-2xl surface-card p-7 text-center">
              <div className="mx-auto mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-primary/30 bg-primary/10 text-primary"><s.icon className="h-5 w-5" /></div>
              <div className="font-display text-lg font-semibold text-silver-bright">{s.t}</div>
              <p className="mt-2 text-sm text-silver-dim">{s.b}</p>
            </div>
          ))}
        </div>
      </Section>
    </>
  ),
});
