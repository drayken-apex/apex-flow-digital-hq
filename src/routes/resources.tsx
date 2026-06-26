import { createFileRoute } from "@tanstack/react-router";
import { CTAButton, PageHero, Section } from "@/components/site/Section";
import { BookOpen, Download, GraduationCap, Wrench } from "lucide-react";

export const Route = createFileRoute("/resources")({
  head: () => ({
    meta: [
      { title: "Resources — Apex Flow Solutions" },
      { name: "description", content: "Guides, calculators, and templates for service businesses ready to automate and grow." },
      { property: "og:title", content: "Resources — Apex Flow Solutions" },
      { property: "og:description", content: "Guides, calculators, and templates for service businesses." },
      { property: "og:url", content: "/resources" },
    ],
    links: [{ rel: "canonical", href: "/resources" }],
  }),
  component: () => (
    <>
      <PageHero
        eyebrow="Resources"
        title={<>The library is growing. Here's what's coming first.</>}
        description="We're building a small but useful library: calculators, playbooks, and templates we use ourselves. New drops every few weeks."
      />
      <Section className="pb-32">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: BookOpen, t: "Playbooks", b: "Step-by-step guides for missed-call recovery, review velocity, and lead routing." },
            { icon: Download, t: "Templates", b: "Plug-and-play SMS scripts, intake forms, and CRM stages." },
            { icon: GraduationCap, t: "Mini-courses", b: "Free, focused walkthroughs — under 20 minutes each." },
            { icon: Wrench, t: "Calculators", b: "ROI estimators for AI agents, paid ads, and website builds." },
          ].map((r) => (
            <div key={r.t} className="rounded-2xl surface-card p-6">
              <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-primary/12 text-primary"><r.icon className="h-5 w-5" /></div>
              <div className="font-semibold text-silver-bright">{r.t}</div>
              <p className="mt-1 text-sm text-silver-dim">{r.b}</p>
            </div>
          ))}
        </div>
        <div className="mt-12 text-center">
          <CTAButton to="/contact">Get notified when resources drop</CTAButton>
        </div>
      </Section>
    </>
  ),
});
