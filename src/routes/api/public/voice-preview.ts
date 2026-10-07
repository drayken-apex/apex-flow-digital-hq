import { createFileRoute } from "@tanstack/react-router";
import { handleVoicePreview } from "@/lib/voice-preview.server";

export const Route = createFileRoute("/api/public/voice-preview")({
  server: {
    handlers: {
      POST: ({ request }) => handleVoicePreview(request),
    },
  },
});
