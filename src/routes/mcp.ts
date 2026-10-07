import { createFileRoute } from "@tanstack/react-router";

function retired() {
  return new Response("MCP is served by the configured Apex Core resource.", {
    status: 410,
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}

export const Route = createFileRoute("/mcp")({
  server: { handlers: { ANY: retired } },
});
