import { createFileRoute } from "@tanstack/react-router";

function retired(): Response {
  return new Response(
    JSON.stringify({
      error: "route_retired",
      detail: "Provider-specific template preview is no longer served.",
    }),
    { status: 410, headers: { "Content-Type": "application/json" } },
  );
}

export const Route = createFileRoute("/lovable/email/transactional/preview")({
  server: {
    handlers: {
      POST: () => retired(),
    },
  },
});
