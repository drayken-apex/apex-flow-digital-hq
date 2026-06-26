import { createFileRoute } from "@tanstack/react-router";
import { Search, Star, TrendingUp, Target } from "lucide-react";
import { CTAButton, PageHero, Section } from "@/components/site/Section";

export const Route = createFileRoute("/services/digital-growth")({
  head: () => ({
    meta: [
      { title: "Digital Growth Solutions — Apex Flow Solutions" },
      { name: "description", content: "Local SEO, review velocity, and paid acquisition systems engineered for compounding growth." },
      { property: "og:title", content: "Digital Growth Solutions — Apex Flow Solutions" },
      { property: "og:description", content: "Local SEO, reviews, and paid acquisition for service businesses." },
      { property: "og:url", content: "/services/digital-growth" },
    ],
    links: [{ rel: "canonical", href: "/services/digital-growth" }],
  }),
  component: Page,
});

function Page() {
  return (
    <>
      <PageHero
        eyebrow="Digital Growth"
        title={<>Compounding growth, not vanity metrics.</>}
        description="Local SEO, review velocity, and paid acquisition built as systems — not one-off campaigns. We measure what books, and double down."
      >
        <CTAButton to="/consultation">Free growth audit</CTAButton>
      </PageHero>
      <Section className="pb-32">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Search, t: "Local SEO", b: "Rank for the searches your customers actually make." },
            { icon: Star, t: "Review velocity", b: "Automated review requests that move the needle." },
            { icon: Target, t: "Paid acquisition", b: "Google + Meta campaigns engineered for cost-per-job." },
            { icon: TrendingUp, t: "Attribution", b: "Know exactly which channel booked which job." },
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
