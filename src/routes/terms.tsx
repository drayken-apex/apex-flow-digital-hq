import { createFileRoute } from "@tanstack/react-router";
import { PageHero, Section } from "@/components/site/Section";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms of Service — Apex Flow Solutions" },
      { name: "description", content: "Terms governing the use of Apex Flow Solutions services and website." },
      { property: "og:title", content: "Terms of Service — Apex Flow Solutions" },
      { property: "og:description", content: "Terms governing the use of Apex Flow Solutions services." },
      { property: "og:url", content: "https://www.apexflowsolutions.org/terms" },
      { property: "og:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
      { name: "twitter:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
    ],
    links: [{ rel: "canonical", href: "https://www.apexflowsolutions.org/terms" }],
  }),
  component: () => (
    <>
      <PageHero eyebrow="Legal" title={<>Terms of Service</>} description="Last updated: June 2026." />
      <Section className="pb-32">
        <article className="prose prose-invert mx-auto max-w-3xl space-y-6 text-silver">
          <p>These Terms govern your use of the Apex Flow Solutions website and any services you purchase from Apex Flow Solutions LLC.</p>
          <h2 className="font-display text-2xl font-semibold text-silver-bright">Services</h2>
          <p>We provide AI automation, website development, and related business systems. Specific scope, pricing, and timelines are agreed in writing per engagement.</p>
          <h2 className="font-display text-2xl font-semibold text-silver-bright">Payment</h2>
          <p>Monthly plans bill in advance and renew automatically unless canceled. One-time projects follow milestone-based billing as set out in your scope document.</p>
          <h2 className="font-display text-2xl font-semibold text-silver-bright">Acceptable use</h2>
          <p>You agree not to use our services to send unsolicited messages, infringe third-party rights, or violate applicable law.</p>
          <h2 className="font-display text-2xl font-semibold text-silver-bright">Liability</h2>
          <p>To the maximum extent permitted by law, Apex Flow Solutions LLC's liability is limited to amounts paid for the services giving rise to the claim in the preceding 12 months.</p>
          <h2 className="font-display text-2xl font-semibold text-silver-bright">Governing law</h2>
          <p>These Terms are governed by the laws of the State of Missouri, without regard to conflict-of-laws principles.</p>
          <h2 className="font-display text-2xl font-semibold text-silver-bright">Contact</h2>
          <p>apex@apexflowsolutions.org · (417) 598-7587</p>
          <p className="text-sm text-silver-dim">These Terms are summary in nature and not a substitute for the master service agreement applicable to your engagement.</p>
        </article>
      </Section>
    </>
  ),
});
