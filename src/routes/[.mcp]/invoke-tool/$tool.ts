import { createFileRoute } from "@tanstack/react-router";

function retired() {
  return new Response("Use the configured Apex Core MCP resource.", {
    status: 410,
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}

export const Route = createFileRoute("/.mcp/invoke-tool/$tool")({
  server: { handlers: { ANY: retired } },
});
