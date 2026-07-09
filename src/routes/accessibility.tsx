import { createFileRoute } from "@tanstack/react-router";
import { PageHero, Section } from "@/components/site/Section";

export const Route = createFileRoute("/accessibility")({
  head: () => ({
    meta: [
      { title: "Accessibility — Apex Flow Solutions" },
      { name: "description", content: "Our commitment to building accessible digital experiences." },
      { property: "og:title", content: "Accessibility — Apex Flow Solutions" },
      { property: "og:description", content: "Our commitment to building accessible digital experiences." },
      { property: "og:url", content: "https://www.apexflowsolutions.org/accessibility" },
      { property: "og:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
      { name: "twitter:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
    ],
    links: [{ rel: "canonical", href: "https://www.apexflowsolutions.org/accessibility" }],
  }),
  component: () => (
    <>
      <PageHero eyebrow="Accessibility" title={<>Built for everyone.</>} description="We design and develop to WCAG 2.1 AA standards as a baseline." />
      <Section className="pb-32">
        <article className="prose prose-invert mx-auto max-w-3xl space-y-6 text-silver">
          <p>Apex Flow Solutions is committed to ensuring digital accessibility for people of all abilities. We continually improve the user experience for everyone and apply the relevant accessibility standards.</p>
          <h2 className="font-display text-2xl font-semibold text-silver-bright">What we do</h2>
          <ul className="list-disc space-y-2 pl-6">
            <li>Semantic HTML, ARIA where needed, keyboard-navigable interfaces.</li>
            <li>Color contrast that meets WCAG AA on body and interactive text.</li>
            <li>Alt text on meaningful images; decorative imagery is hidden from assistive tech.</li>
            <li>Forms with proper labels, error messaging, and required-field indication.</li>
          </ul>
          <h2 className="font-display text-2xl font-semibold text-silver-bright">Reporting an issue</h2>
          <p>Encountered a barrier? Email apex@apexflowsolutions.org and we'll prioritize a fix.</p>
        </article>
      </Section>
    </>
  ),
});
