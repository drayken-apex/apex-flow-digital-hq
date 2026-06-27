import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/referral")({
  beforeLoad: () => {
    throw redirect({ to: "/referrals" });
  },
});
