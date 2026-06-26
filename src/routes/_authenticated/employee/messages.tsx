import { createFileRoute } from "@tanstack/react-router";
import { ConversationView } from "@/components/messaging/ConversationView";

export const Route = createFileRoute("/_authenticated/employee/messages")({
  component: () => (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-semibold text-silver-bright">Messages</h1>
      <ConversationView scope="employee" />
    </div>
  ),
});
