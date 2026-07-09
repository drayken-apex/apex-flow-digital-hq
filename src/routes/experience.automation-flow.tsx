import { createFileRoute } from "@tanstack/react-router";
import {
  UserPlus,
  Database,
  Bot,
  CalendarCheck2,
  Bell,
  RefreshCcw,
  Star,
  BarChart3,
} from "lucide-react";
import { CTAButton, PageHero, Section, SectionHeader } from "@/components/site/Section";
import { StageExperience, type Stage } from "@/components/site/StageExperience";

export const Route = createFileRoute("/experience/automation-flow")({
  head: () => ({
    meta: [
      { title: "Automation Flow Experience — Apex Flow Solutions" },
      {
        name: "description",
        content:
          "An interactive animated workflow showing how Apex automates the path from lead to analytics — eight stages, fully clickable.",
      },
      {
        property: "og:title",
        content: "Automation Flow Experience — Apex Flow Solutions",
      },
      {
        property: "og:description",
        content:
          "Click through the Apex automation workflow — lead, CRM, AI, scheduling, follow-up, reviews, analytics.",
      },
      { property: "og:url", content: "https://www.apexflowsolutions.org/experience/automation-flow" },
      { property: "og:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
      { name: "twitter:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
    ],
    links: [{ rel: "canonical", href: "https://www.apexflowsolutions.org/experience/automation-flow" }],
  }),
  component: AutomationExperience,
});

const stages: Stage[] = [
  {
    id: "lead",
    label: "Lead",
    eyebrow: "Stage 01",
    icon: UserPlus,
    title: "A new lead enters the system.",
    description:
      "Web form, missed call, chat widget, paid ad — every channel feeds into the same intake automation.",
    detail: ["Source attribution captured", "Duplicate detection", "Instant acknowledgement sent"],
  },
  {
    id: "crm",
    label: "CRM",
    eyebrow: "Stage 02",
    icon: Database,
    title: "Lead lands in the CRM with full context.",
    description:
      "Apex builds a single source of truth — no double entry, no lost cards, no spreadsheets.",
    detail: ["Auto-enriched contact record", "Pipeline stage set", "Tags applied for segmentation"],
  },
  {
    id: "ai",
    label: "AI",
    eyebrow: "Stage 03",
    icon: Bot,
    title: "AI qualifies and prioritizes.",
    description:
      "Urgency, value, intent — Apex AI scores every lead and decides who needs human attention right now.",
    detail: ["Urgency scoring", "Service-fit detection", "Routing rules applied"],
  },
  {
    id: "schedule",
    label: "Scheduling",
    eyebrow: "Stage 04",
    icon: CalendarCheck2,
    title: "An appointment lands on the calendar.",
    description:
      "Real availability, smart routing, automatic confirmations. No phone tag. No double bookings.",
    detail: ["Real-time calendar sync", "Technician routing logic", "Buffer + drive-time aware"],
  },
  {
    id: "notify",
    label: "Customer Notification",
    eyebrow: "Stage 05",
    icon: Bell,
    title: "Customer gets confirmations across every channel.",
    description:
      "SMS, email, calendar invite. Tech info, ETA, reschedule link — everything they need, none of the friction.",
    detail: ["Branded SMS + email", "Calendar invite", "One-tap reschedule"],
  },
  {
    id: "followup",
    label: "Follow-up",
    eyebrow: "Stage 06",
    icon: RefreshCcw,
    title: "Apex follows up so nothing goes cold.",
    description:
      "Pre-appointment reminders, post-visit check-ins, win-back sequences — running automatically in your brand voice.",
    detail: ["Reminder cadence", "Post-job check-in", "Win-back sequence"],
  },
  {
    id: "review",
    label: "Review Request",
    eyebrow: "Stage 07",
    icon: Star,
    title: "Reviews get requested at the perfect moment.",
    description:
      "Right after a successful job, Apex asks for a review on the platform that matters most for your category.",
    detail: ["Smart timing", "Platform routing", "Negative-feedback intercept"],
  },
  {
    id: "analytics",
    label: "Analytics",
    eyebrow: "Stage 08",
    icon: BarChart3,
    title: "Every step feeds a single dashboard.",
    description:
      "Lead source, response time, conversion, revenue. The numbers you actually need to make decisions — surfaced automatically.",
    detail: ["Source ROI", "Response-time tracking", "Revenue attribution"],
  },
];

function AutomationExperience() {
  return (
    <>
      <PageHero
        eyebrow="The Apex Experience"
        title={<>Click through the workflow that runs your operations while you sleep.</>}
        description="Eight automated stages. Every click reveals what's happening behind the scenes. This is the operating system Apex builds for your team."
      >
        <div className="flex flex-wrap gap-3">
          <CTAButton to="/consultation">Start Discovery</CTAButton>
          <CTAButton to="/experiences" variant="ghost">
            View Experiences
          </CTAButton>
        </div>
      </PageHero>

      <Section>
        <StageExperience stages={stages} autoMs={3000} />
      </Section>

      <Section className="border-t border-white/[0.06]">
        <SectionHeader
          eyebrow="Why it matters"
          title="Automation isn't about software. It's about giving your team their week back."
          description="Most teams spend 8–15 hours a week on repetitive ops. Apex builds workflows that move that work off your team — without sacrificing the experience for the people you serve."
        />
      </Section>

      <Section className="pb-32 border-t border-white/[0.06]">
        <div className="rounded-3xl border border-primary/20 bg-gradient-to-br from-[oklch(0.14_0.04_252)] to-[oklch(0.08_0.02_252)] p-10 text-center md:p-16">
          <h2 className="text-3xl font-semibold text-silver-bright md:text-4xl">
            Let's design your automation flow.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-silver-dim">
            Discovery is the fastest way to map your specific operation and sequence what to automate first.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <CTAButton to="/consultation">Start Discovery</CTAButton>
            <CTAButton to="/capabilities" variant="ghost">
              Explore Capabilities
            </CTAButton>
          </div>
        </div>
      </Section>
    </>
  );
}
