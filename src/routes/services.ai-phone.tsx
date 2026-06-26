import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/services/ai-phone")({
  beforeLoad: () => {
    throw redirect({ to: "/capabilities" });
  },
});
