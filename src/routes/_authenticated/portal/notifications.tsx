import { createFileRoute } from "@tanstack/react-router";
import { NotificationsView } from "@/components/messaging/NotificationsView";
import { PageHero, Section } from "@/components/site/Section";

export const Route = createFileRoute("/_authenticated/portal/notifications")({
  component: () => (
    <>
      <PageHero eyebrow="Portal" title="Notifications" description="Everything happening across your account." />
      <Section><NotificationsView scope="portal" /></Section>
    </>
  ),
});
