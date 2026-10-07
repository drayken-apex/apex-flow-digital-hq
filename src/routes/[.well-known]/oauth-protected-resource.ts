import { createFileRoute } from "@tanstack/react-router";

function retired() {
  return new Response("Protected-resource metadata is served by Apex Core.", {
    status: 410,
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}

export const Route = createFileRoute("/.well-known/oauth-protected-resource")({
  server: { handlers: { ANY: retired } },
});
