import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/services/scheduling")({
  beforeLoad: () => {
    throw redirect({ to: "/capabilities" });
  },
});
