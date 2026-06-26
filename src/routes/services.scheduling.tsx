import { createFileRoute } from "@tanstack/react-router";
import { Calendar, Bell, Route as RouteIcon, RefreshCcw } from "lucide-react";
import { CTAButton, PageHero, Section } from "@/components/site/Section";

export const Route = createFileRoute("/services/scheduling")({
  head: () => ({
    meta: [
      { title: "Scheduling Systems — Apex Flow Solutions" },
      { name: "description", content: "Online booking, smart routing, reminders and rescheduling — without the calendar Tetris." },
      { property: "og:title", content: "Scheduling Systems — Apex Flow Solutions" },
      { property: "og:description", content: "Online booking and smart routing for service businesses." },
      { property: "og:url", content: "/services/scheduling" },
    ],
    links: [{ rel: "canonical", href: "/services/scheduling" }],
  }),
  component: Page,
});

function Page() {
  return (
    <>
      <PageHero
        eyebrow="Scheduling"
        title={<>Fill the calendar. Skip the back-and-forth.</>}
        description="Online booking, intelligent routing, automated reminders, and friction-free rescheduling — built for service teams in the field."
      >
        <CTAButton to="/demo">Book a demo</CTAButton>
      </PageHero>
      <Section className="pb-32">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Calendar, t: "Online booking", b: "Customers book themselves, 24/7." },
            { icon: RouteIcon, t: "Smart routing", b: "Right tech, optimized travel, fewer wasted hours." },
            { icon: Bell, t: "Automated reminders", b: "Cut no-shows with timely texts and emails." },
            { icon: RefreshCcw, t: "Easy rescheduling", b: "One tap to move an appointment, fully automated." },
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
