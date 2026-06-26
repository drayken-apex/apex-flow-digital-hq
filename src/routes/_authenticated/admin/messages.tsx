import { createFileRoute } from "@tanstack/react-router";
import { ConversationView } from "@/components/messaging/ConversationView";

export const Route = createFileRoute("/_authenticated/admin/messages")({
  component: () => (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-silver-bright">Messages</h1>
        <p className="text-sm text-silver-dim">All conversations across leads, organizations, discoveries, and projects.</p>
      </div>
      <ConversationView scope="admin" />
    </div>
  ),
});
