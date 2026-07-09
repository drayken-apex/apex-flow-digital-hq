import { createFileRoute } from "@tanstack/react-router";
import { ComingSoonBlock, PageHero } from "@/components/site/Section";

export const Route = createFileRoute("/partners")({
  head: () => ({
    meta: [
      { title: "Partner Program — Apex Flow Solutions" },
      { name: "description", content: "Become an Apex Flow agency or implementation partner. Coming soon." },
      { property: "og:title", content: "Partner Program — Apex Flow Solutions" },
      { property: "og:description", content: "Become an Apex Flow agency or implementation partner. Coming soon." },
      { property: "og:url", content: "https://www.apexflowsolutions.org/partners" },
      { property: "og:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
      { name: "twitter:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
    ],
    links: [{ rel: "canonical", href: "https://www.apexflowsolutions.org/partners" }],
  }),
  component: () => (
    <>
      <PageHero
        eyebrow="Partner Program"
        title={<>Build with us. Earn with us.</>}
        description="A revenue-share program for agencies, consultants, and operators who want to deliver Apex Flow systems to their clients."
      />
      <ComingSoonBlock
        title="Applications open soon."
        description="We're finalizing the program structure. Tell us about your agency or consulting practice and we'll reach out first."
      />
    </>
  ),
});
