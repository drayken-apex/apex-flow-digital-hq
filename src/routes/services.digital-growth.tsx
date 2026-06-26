import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/services/digital-growth")({
  beforeLoad: () => {
    throw redirect({ to: "/capabilities" });
  },
});
