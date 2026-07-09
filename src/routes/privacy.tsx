import { createFileRoute } from "@tanstack/react-router";
import { PageHero, Section } from "@/components/site/Section";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy — Apex Flow Solutions" },
      { name: "description", content: "How Apex Flow Solutions collects, uses, and protects your information." },
      { property: "og:title", content: "Privacy Policy — Apex Flow Solutions" },
      { property: "og:description", content: "How Apex Flow Solutions collects, uses, and protects your information." },
      { property: "og:url", content: "https://www.apexflowsolutions.org/privacy" },
      { property: "og:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
      { name: "twitter:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
    ],
    links: [{ rel: "canonical", href: "https://www.apexflowsolutions.org/privacy" }],
  }),
  component: () => (
    <>
      <PageHero
        eyebrow="Legal"
        title={<>Privacy Policy</>}
        description="Last updated: June 2026. This page is maintained by Apex Flow Solutions LLC."
      />
      <Section className="pb-32">
        <article className="prose prose-invert mx-auto max-w-3xl space-y-6 text-silver">
          <p>
            Apex Flow Solutions LLC ("we", "us", "our") respects your privacy.
            This policy describes how we collect, use, and safeguard the
            information you provide through our website, demo requests, and
            services.
          </p>
          <h2 className="font-display text-2xl font-semibold text-silver-bright">Information we collect</h2>
          <p>We collect information you provide directly — name, organization name, email, phone number, and messages — plus standard analytics data (pages viewed, device type, approximate location).</p>
          <h2 className="font-display text-2xl font-semibold text-silver-bright">How we use it</h2>
          <p>To respond to inquiries, deliver and operate services you've requested, send transactional and (with consent) marketing communications, and improve our website and offerings.</p>
          <h2 className="font-display text-2xl font-semibold text-silver-bright">SMS & messaging</h2>
          <p>When you opt in to SMS, we send only the categories of messages you consented to. Reply STOP at any time to opt out, or HELP for assistance. Message and data rates may apply.</p>
          <h2 className="font-display text-2xl font-semibold text-silver-bright">Sharing</h2>
          <p>We do not sell your personal information. We share data only with vetted service providers needed to operate the services you've requested.</p>
          <h2 className="font-display text-2xl font-semibold text-silver-bright">Your rights</h2>
          <p>You may request access to, correction of, or deletion of your information by emailing apex@apexflowsolutions.org.</p>
          <h2 className="font-display text-2xl font-semibold text-silver-bright">Contact</h2>
          <p>Apex Flow Solutions LLC · Branson, Missouri · apex@apexflowsolutions.org · (417) 598-7587</p>
          <p className="text-sm text-silver-dim">This policy is provided for general information and is not legal advice. We will update it as our services evolve.</p>
        </article>
      </Section>
    </>
  ),
});
