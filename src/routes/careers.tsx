import { createFileRoute } from "@tanstack/react-router";
import { ComingSoonBlock, PageHero } from "@/components/site/Section";

export const Route = createFileRoute("/careers")({
  head: () => ({
    meta: [
      { title: "Careers — Apex Flow Solutions" },
      { name: "description", content: "Join Apex Flow Solutions. Roles in engineering, design, AI, and operations." },
      { property: "og:title", content: "Careers — Apex Flow Solutions" },
      { property: "og:description", content: "Join Apex Flow Solutions — engineering, design, AI, and operations." },
      { property: "og:url", content: "/careers" },
    ],
    links: [{ rel: "canonical", href: "/careers" }],
  }),
  component: () => (
    <>
      <PageHero
        eyebrow="Careers"
        title={<>Build the operating system of the modern service business.</>}
        description="We're not hiring publicly yet — but if your craft is uncommonly high and you want in early, we want to hear from you."
      />
      <ComingSoonBlock
        title="Public roles coming soon."
        description="Engineering, design, AI, and operations roles will open as we scale. Get on our list to hear first."
      />
    </>
  ),
});
