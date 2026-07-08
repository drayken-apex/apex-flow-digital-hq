import { createFileRoute } from "@tanstack/react-router";
import { ComingSoonBlock, PageHero } from "@/components/site/Section";

export const Route = createFileRoute("/blog")({
  head: () => ({
    meta: [
      { title: "Blog — Apex Flow Solutions | Operations, AI & Automation" },
      { name: "description", content: "Strategy, playbooks, and case studies for organizations adopting AI and automation — businesses, nonprofits, churches, municipalities, healthcare, education, and manufacturers." },
      { property: "og:title", content: "Apex Flow Blog — Playbooks for AI-Powered Operations" },
      { property: "og:description", content: "Strategy, playbooks, and case studies for organizations running daily operations on AI and automation." },
      { property: "og:url", content: "/blog" },
    ],
    links: [{ rel: "canonical", href: "/blog" }],
  }),
  component: () => (
    <>
      <PageHero
        eyebrow="Blog"
        title={<>Playbooks for the modern service business.</>}
        description="Tactical guides on AI, automation, and operations — published as we ship them."
      />
      <ComingSoonBlock
        title="First posts are in the queue."
        description="We're publishing thoughtfully — quality over volume. Want to be notified when the first piece drops?"
      />
    </>
  ),
});
