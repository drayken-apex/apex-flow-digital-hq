import { createFileRoute } from "@tanstack/react-router";
import { MessageSquare, Mail, MessagesSquare, Sparkles } from "lucide-react";
import { CTAButton, PageHero, Section } from "@/components/site/Section";

export const Route = createFileRoute("/services/ai-communication")({
  head: () => ({
    meta: [
      { title: "AI Customer Communication — Apex Flow Solutions" },
      { name: "description", content: "Two-way SMS, email and chat automation that responds instantly and follows up until the lead converts." },
      { property: "og:title", content: "AI Customer Communication — Apex Flow Solutions" },
      { property: "og:description", content: "Two-way SMS, email and chat automation that responds instantly." },
      { property: "og:url", content: "/services/ai-communication" },
    ],
    links: [{ rel: "canonical", href: "/services/ai-communication" }],
  }),
  component: Page,
});

function Page() {
  return (
    <>
      <PageHero
        eyebrow="AI Customer Communication"
        title={<>Every channel. Every customer. Answered instantly.</>}
        description="SMS, email, web chat, social DMs — all unified into one intelligent conversation layer that never misses a beat."
      >
        <CTAButton to="/demo">See it in action</CTAButton>
      </PageHero>
      <Section className="pb-32">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: MessageSquare, t: "Two-way SMS", b: "Conversational text that books, reschedules, and re-engages." },
            { icon: Mail, t: "Email automation", b: "Multi-touch sequences that recover cold leads." },
            { icon: MessagesSquare, t: "Web chat", b: "Live chat with AI fallback — never a missed inquiry." },
            { icon: Sparkles, t: "Unified inbox", b: "Every conversation in one place, attributable to one customer." },
          ].map((f) => (
            <div key={f.t} className="rounded-2xl surface-card p-6">
              <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-primary/12 text-primary"><f.icon className="h-5 w-5" /></div>
              <div className="font-semibold text-silver-bright">{f.t}</div>
              <p className="mt-1 text-sm text-silver-dim">{f.b}</p>
            </div>
          ))}
        </div>
      </Section>
    </>
  );
}
