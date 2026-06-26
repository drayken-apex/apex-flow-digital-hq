import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/services/crm-workflows")({
  beforeLoad: () => {
    throw redirect({ to: "/capabilities" });
  },
});
