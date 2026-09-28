import { createFileRoute } from "@tanstack/react-router";

// Fixed demo lines — no user-supplied text goes to the model, which prevents
// abuse of this public endpoint.
const DEMO_LINES: Record<string, string> = {
  greeting:
    "Thanks for calling Apex Plumbing, this is Avery — how can I help today?",
  qualify:
    "Got it — sounds urgent. Can I confirm your service address is still on Elm Street?",
  schedule:
    "I can have a tech out today between two and four. Does that work for you?",
  closing:
    "Perfect — you're all set. I've texted you a confirmation. Have a great day!",
};

export const Route = createFileRoute("/api/public/voice-preview")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const apiKey = process.env.APEX_SPEECH_API_KEY;
        const speechUrl = process.env.APEX_SPEECH_URL;
        if (!speechUrl || !process.env.APEX_SPEECH_MODEL) {
          return new Response("Voice preview not configured", { status: 503 });
        }

        let body: { lineId?: string } = {};
        try {
          body = (await request.json()) as { lineId?: string };
        } catch {
          return new Response("Invalid request body", { status: 400 });
        }

        const lineId = body.lineId ?? "greeting";
        const input = DEMO_LINES[lineId];
        if (!input) {
          return new Response("Unknown line", { status: 400 });
        }

        const upstream = await fetch(
          speechUrl,
          {
            method: "POST",
            signal: AbortSignal.timeout(60_000),
            headers: {
              ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              model: process.env.APEX_SPEECH_MODEL,
              input,
              voice: "alloy",
              response_format: "mp3",
              instructions:
                "You are Avery, a warm, confident receptionist for a home-services business. Speak naturally, at a conversational pace, with a friendly professional tone.",
            }),
          },
        );

        if (!upstream.ok) {
          const detail = await upstream.text().catch(() => "");
          return new Response(
            `Upstream TTS failed: ${upstream.status} ${detail}`,
            { status: upstream.status === 429 ? 429 : 502 },
          );
        }

        return new Response(upstream.body, {
          headers: {
            "Content-Type": "audio/mpeg",
            "Cache-Control": "public, max-age=3600",
          },
        });
      },
    },
  },
});
