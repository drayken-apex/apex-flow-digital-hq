import { createFileRoute } from "@tanstack/react-router";
import { ComingSoonBlock, PageHero } from "@/components/site/Section";

export const Route = createFileRoute("/blog")({
  head: () => ({
    meta: [
      { title: "Blog — Apex Flow Solutions | Operations, AI & Automation" },
      { name: "description", content: "Strategy, playbooks, and case studies for organizations adopting AI and automation — businesses, nonprofits, churches, municipalities, healthcare, education, and manufacturers." },
      { property: "og:title", content: "Apex Flow Blog — Playbooks for AI-Powered Operations" },
      { property: "og:description", content: "Strategy, playbooks, and case studies for organizations running daily operations on AI and automation." },
      { property: "og:url", content: "https://www.apexflowsolutions.org/blog" },
      { property: "og:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
      { name: "twitter:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
    ],
    links: [{ rel: "canonical", href: "https://www.apexflowsolutions.org/blog" }],
  }),
  component: () => (
    <>
      <PageHero
        eyebrow="Blog"
        title={<>Playbooks for the modern organization.</>}
        description="Tactical guides on AI, automation, and operations — written for the operators actually running businesses, nonprofits, churches, municipalities, healthcare, education, and manufacturing teams. Published as we ship them."
      />
      <ComingSoonBlock
        title="First posts are in the queue."
        description="We're publishing thoughtfully — quality over volume. Want to be notified when the first piece drops?"
      />
    </>
  ),
});
