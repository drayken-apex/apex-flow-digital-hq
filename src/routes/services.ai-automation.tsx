import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/services/ai-automation")({
  beforeLoad: () => {
    throw redirect({ to: "/capabilities" });
  },
});
