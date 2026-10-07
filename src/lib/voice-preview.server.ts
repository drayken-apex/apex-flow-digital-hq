const DEMO_LINES: Record<string, string> = {
  greeting: "Thanks for calling Apex Plumbing, this is Avery. How can I help today?",
  qualify: "Got it, sounds urgent. Can I confirm your service address is still on Elm Street?",
  schedule: "I can have a tech out today between two and four. Does that work for you?",
  closing: "Perfect, you're all set. I've texted you a confirmation. Have a great day!",
};

export type VoicePreviewOptions = {
  apiKey?: string;
  fetcher?: typeof fetch;
};

/** Send only a fixed demo line to the authenticated, loopback Kokoro worker. */
export async function handleVoicePreview(request: Request, options: VoicePreviewOptions = {}): Promise<Response> {
  let body: { lineId?: string };
  try {
    body = (await request.json()) as { lineId?: string };
  } catch {
    return new Response("Invalid request body", { status: 400 });
  }

  const lineId = body.lineId ?? "greeting";
  const text = DEMO_LINES[lineId];
  if (!text) return new Response("Unknown line", { status: 400 });

  const apiKey = options.apiKey ?? process.env.APEX_INFERENCE_API_KEY;
  if (!apiKey) return new Response("Local Kokoro TTS is not configured", { status: 503 });

  let upstream: Response;
  try {
    upstream = await (options.fetcher ?? fetch)("http://127.0.0.1:8743/speak", {
      method: "POST",
      signal: AbortSignal.timeout(30_000),
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ text }),
    });
  } catch {
    return new Response("Local Kokoro TTS is unavailable", { status: 503 });
  }

  if (!upstream.ok) return new Response("Local Kokoro TTS is unavailable", { status: 503 });
  const contentType = upstream.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase();
  if (contentType !== "audio/wav") return new Response("Local Kokoro returned an invalid audio format", { status: 502 });

  return new Response(upstream.body, {
    headers: {
      "Content-Type": "audio/wav",
      "Cache-Control": "no-store",
    },
  });
}
