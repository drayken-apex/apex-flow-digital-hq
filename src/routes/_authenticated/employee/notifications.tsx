import { createFileRoute } from "@tanstack/react-router";
import { NotificationsView } from "@/components/messaging/NotificationsView";

export const Route = createFileRoute("/_authenticated/employee/notifications")({
  component: () => (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-semibold text-silver-bright">Notifications</h1>
      <NotificationsView scope="employee" />
    </div>
  ),
});
