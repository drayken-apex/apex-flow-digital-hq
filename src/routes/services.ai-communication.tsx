import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/services/ai-communication")({
  beforeLoad: () => {
    throw redirect({ to: "/capabilities" });
  },
});
