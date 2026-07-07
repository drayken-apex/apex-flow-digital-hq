import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/ecosystem")({
  beforeLoad: () => {
    throw redirect({ to: "/platform" });
  },
});
