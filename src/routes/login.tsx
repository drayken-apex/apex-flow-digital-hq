import { createFileRoute } from "@tanstack/react-router";
import { Lock } from "lucide-react";
import { CTAButton, PageHero, Section } from "@/components/site/Section";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Client Login — Apex Flow Solutions" },
      { name: "description", content: "Existing Apex Flow customer? Access your dashboards and CRM." },
      { property: "og:title", content: "Client Login — Apex Flow Solutions" },
      { property: "og:description", content: "Existing Apex Flow customer? Access your dashboards and CRM." },
      { property: "og:url", content: "/login" },
      { name: "robots", content: "noindex" },
    ],
    links: [{ rel: "canonical", href: "/login" }],
  }),
  component: () => (
    <Section>
      <div className="mx-auto max-w-md rounded-2xl surface-card p-10 text-center">
        <div className="mx-auto mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/12 text-primary"><Lock className="h-6 w-6" /></div>
        <h1 className="font-display text-2xl font-semibold text-silver-bright">Client login</h1>
        <p className="mt-3 text-sm text-silver-dim">
          Existing customers log in to their CRM dashboard through GoHighLevel.
          Use the email and password we set up during onboarding.
        </p>
        <div className="mt-8 space-y-3">
          <CTAButton href="https://app.gohighlevel.com/">Open client portal</CTAButton>
          <div>
            <CTAButton to="/contact" variant="ghost">Need help signing in?</CTAButton>
          </div>
        </div>
      </div>
    </Section>
  ),
});
