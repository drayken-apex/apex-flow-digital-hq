import { createFileRoute } from "@tanstack/react-router";

function retired(): Response {
  return new Response(
    JSON.stringify({
      error: "route_retired",
      detail: "Email outcome intake moved to Apex Core.",
    }),
    { status: 410, headers: { "Content-Type": "application/json" } },
  );
}

export const Route = createFileRoute("/lovable/email/events")({
  server: {
    handlers: {
      POST: () => retired(),
    },
  },
});
