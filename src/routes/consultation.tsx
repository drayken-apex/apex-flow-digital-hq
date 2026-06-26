import { createFileRoute } from "@tanstack/react-router";
import { CalendarCheck2, MessageCircle, ClipboardList } from "lucide-react";
import { CTAButton, PageHero, Section } from "@/components/site/Section";

export const Route = createFileRoute("/consultation")({
  head: () => ({
    meta: [
      { title: "Free Consultation — Apex Flow Solutions" },
      { name: "description", content: "Book a free 20-minute consultation. We'll map your fastest path to ROI and recommend the system to deploy first." },
      { property: "og:title", content: "Free Consultation — Apex Flow Solutions" },
      { property: "og:description", content: "A free 20-minute strategy call — no slides, no pressure." },
      { property: "og:url", content: "/consultation" },
    ],
    links: [{ rel: "canonical", href: "/consultation" }],
  }),
  component: Page,
});

function Page() {
  return (
    <>
      <PageHero
        eyebrow="Free consultation"
        title={<>Twenty minutes that could change your operation.</>}
        description="No slides. No pressure. A real conversation about where your business is leaking time, leads, or revenue — and exactly what we'd build to fix it."
      >
        <div className="flex flex-wrap gap-3">
          <CTAButton href="tel:+14175987587">Call (417) 598-7587</CTAButton>
          <CTAButton to="/contact" variant="ghost">Request a slot</CTAButton>
        </div>
      </PageHero>
      <Section className="pb-32">
        <div className="grid gap-5 md:grid-cols-3">
          {[
            { icon: ClipboardList, t: "Discovery", b: "We learn your business, team, and current systems." },
            { icon: MessageCircle, t: "Diagnosis", b: "We identify the biggest leverage points for your goals." },
            { icon: CalendarCheck2, t: "Recommendation", b: "A clear, prioritized plan — yours to keep either way." },
          ].map((f) => (
            <div key={f.t} className="rounded-2xl surface-card p-7">
              <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-primary/30 bg-primary/10 text-primary"><f.icon className="h-5 w-5" /></div>
              <div className="font-display text-lg font-semibold text-silver-bright">{f.t}</div>
              <p className="mt-2 text-sm text-silver-dim">{f.b}</p>
            </div>
          ))}
        </div>
      </Section>
    </>
  );
}
