import { createFileRoute } from "@tanstack/react-router";
import { ConversationView } from "@/components/messaging/ConversationView";
import { PageHero, Section } from "@/components/site/Section";

export const Route = createFileRoute("/_authenticated/portal/messages")({
  component: () => (
    <>
      <PageHero eyebrow="Portal" title="Messages" description="Conversations with your Apex team." />
      <Section><ConversationView scope="portal" /></Section>
    </>
  ),
});
