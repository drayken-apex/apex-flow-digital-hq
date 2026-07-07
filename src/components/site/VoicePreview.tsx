import { useEffect, useRef, useState } from "react";
import { Play, Pause, Loader2, Volume2 } from "lucide-react";

const LINES: { id: string; label: string; preview: string }[] = [
  { id: "greeting", label: "Greeting", preview: "Thanks for calling Apex Plumbing, this is Avery — how can I help today?" },
  { id: "qualify", label: "Qualifying", preview: "Sounds urgent — can I confirm your service address is still on Elm Street?" },
  { id: "schedule", label: "Booking", preview: "I can have a tech out today between two and four. Does that work?" },
  { id: "closing", label: "Wrap-up", preview: "Perfect — you're all set. I've texted you a confirmation. Have a great day!" },
];

export function VoicePreview() {
  const [active, setActive] = useState<string | null>(null);
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const urlCache = useRef<Map<string, string>>(new Map());

  useEffect(() => {
    return () => {
      audioRef.current?.pause();
      urlCache.current.forEach((u) => URL.revokeObjectURL(u));
      urlCache.current.clear();
    };
  }, []);

  const play = async (id: string) => {
    setError(null);
    // Toggle off if already playing this line
    if (active === id && audioRef.current && !audioRef.current.paused) {
      audioRef.current.pause();
      setActive(null);
      return;
    }
    audioRef.current?.pause();

    let url = urlCache.current.get(id);
    if (!url) {
      setLoading(id);
      try {
        const res = await fetch("/api/public/voice-preview", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lineId: id }),
        });
        if (!res.ok) {
          throw new Error(`Preview unavailable (${res.status})`);
        }
        const blob = await res.blob();
        url = URL.createObjectURL(blob);
        urlCache.current.set(id, url);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Preview failed");
        setLoading(null);
        return;
      }
      setLoading(null);
    }

    const audio = new Audio(url);
    audioRef.current = audio;
    audio.onended = () => setActive((cur) => (cur === id ? null : cur));
    audio.onpause = () =>
      setActive((cur) => (cur === id && audio.ended === false ? cur : null));
    setActive(id);
    void audio.play().catch((e) => {
      setError(e instanceof Error ? e.message : "Playback blocked");
      setActive(null);
    });
  };

  return (
    <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-6 md:p-8">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/15 text-primary">
          <Volume2 className="h-5 w-5" />
        </div>
        <div className="text-left">
          <div className="text-xs uppercase tracking-[0.14em] text-silver-dim">
            Hear Avery
          </div>
          <div className="text-sm text-silver-bright">
            A real voice sample. Not a recording — generated live for you.
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {LINES.map((line) => {
          const isActive = active === line.id;
          const isLoading = loading === line.id;
          return (
            <button
              key={line.id}
              type="button"
              onClick={() => play(line.id)}
              className={`group flex items-start gap-3 rounded-xl border p-4 text-left transition-all ${
                isActive
                  ? "border-primary/50 bg-primary/[0.08]"
                  : "border-white/[0.08] bg-white/[0.02] hover:border-primary/30 hover:bg-white/[0.04]"
              }`}
            >
              <span
                className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "bg-primary/15 text-primary group-hover:bg-primary/25"
                }`}
              >
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : isActive ? (
                  <Pause className="h-4 w-4" />
                ) : (
                  <Play className="h-4 w-4 translate-x-[1px]" />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[11px] uppercase tracking-[0.14em] text-primary/80">
                  {line.label}
                </span>
                <span className="mt-1 block text-sm leading-relaxed text-silver">
                  "{line.preview}"
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {error && (
        <p className="mt-4 text-xs text-destructive">
          {error}. Try again in a moment, or call us at{" "}
          <a href="tel:+14175987587" className="underline">
            (417) 598-7587
          </a>
          .
        </p>
      )}
      <p className="mt-4 text-[11px] text-silver-dim">
        Voice, script, and personality are all customized to your organization during Discovery.
      </p>
    </div>
  );
}
