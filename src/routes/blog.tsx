import { createFileRoute } from "@tanstack/react-router";
import { ComingSoonBlock, PageHero } from "@/components/site/Section";

export const Route = createFileRoute("/blog")({
  head: () => ({
    meta: [
      { title: "Blog — Apex Flow Solutions" },
      { name: "description", content: "Strategy, playbooks, and case studies for service businesses adopting AI and automation." },
      { property: "og:title", content: "Blog — Apex Flow Solutions" },
      { property: "og:description", content: "Strategy and playbooks for service businesses adopting AI." },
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
