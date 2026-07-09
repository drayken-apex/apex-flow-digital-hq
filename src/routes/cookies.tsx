import { createFileRoute } from "@tanstack/react-router";
import { PageHero, Section } from "@/components/site/Section";

export const Route = createFileRoute("/cookies")({
  head: () => ({
    meta: [
      { title: "Cookie Policy — Apex Flow Solutions" },
      { name: "description", content: "How Apex Flow Solutions uses cookies and similar technologies." },
      { property: "og:title", content: "Cookie Policy — Apex Flow Solutions" },
      { property: "og:description", content: "How Apex Flow Solutions uses cookies and similar technologies." },
      { property: "og:url", content: "https://www.apexflowsolutions.org/cookies" },
      { property: "og:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
      { name: "twitter:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
    ],
    links: [{ rel: "canonical", href: "https://www.apexflowsolutions.org/cookies" }],
  }),
  component: () => (
    <>
      <PageHero eyebrow="Legal" title={<>Cookie Policy</>} description="Last updated: June 2026." />
      <Section className="pb-32">
        <article className="prose prose-invert mx-auto max-w-3xl space-y-6 text-silver">
          <p>We use a small number of cookies and similar technologies to operate this site, remember your preferences, and measure performance.</p>
          <h2 className="font-display text-2xl font-semibold text-silver-bright">Categories we use</h2>
          <ul className="list-disc space-y-2 pl-6">
            <li><strong className="text-silver-bright">Strictly necessary</strong> — required for the site to function (routing, security).</li>
            <li><strong className="text-silver-bright">Analytics</strong> — anonymized usage data to understand what's working.</li>
            <li><strong className="text-silver-bright">Marketing</strong> — only set with consent; used for ad measurement.</li>
          </ul>
          <h2 className="font-display text-2xl font-semibold text-silver-bright">Managing cookies</h2>
          <p>You can clear or block cookies in your browser settings at any time. Blocking strictly-necessary cookies may break parts of the site.</p>
          <h2 className="font-display text-2xl font-semibold text-silver-bright">Contact</h2>
          <p>apex@apexflowsolutions.org</p>
        </article>
      </Section>
    </>
  ),
});
