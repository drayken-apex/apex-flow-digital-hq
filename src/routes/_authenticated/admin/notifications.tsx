import { createFileRoute } from "@tanstack/react-router";
import { NotificationsView } from "@/components/messaging/NotificationsView";

export const Route = createFileRoute("/_authenticated/admin/notifications")({
  component: () => (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-silver-bright">Notifications</h1>
        <p className="text-sm text-silver-dim">Activity across every Apex workflow.</p>
      </div>
      <NotificationsView scope="admin" />
    </div>
  ),
});
