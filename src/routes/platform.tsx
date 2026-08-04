import { createFileRoute } from "@tanstack/react-router";
import { PageHero, Section, SectionHeader, CTAButton } from "@/components/site/Section";
import { SignalRun, Continuation, type RunStage } from "@/components/site/ApexEngine";
import { MetricRow } from "@/components/site/ApexSystem";
import {
  Globe, MousePointerClick, Database, Bot, CalendarCheck2,
  Workflow, BarChart3, Brain, LayoutDashboard, Layers,
} from "lucide-react";

export const Route = createFileRoute("/platform")({
  head: () => ({
    meta: [
      { title: "The Apex Ecosystem — AI Operations Platform for Organizations" },
      { name: "description", content: "Run a live signal through the Apex stack — website, lead capture, CRM, AI receptionist, scheduling, automation, analytics, decision support, and executive dashboard on one connected operations platform." },
      { property: "og:title", content: "The Apex Ecosystem — One Connected Operating Platform" },
      { property: "og:description", content: "One AI-powered operations platform. Trigger a signal and watch it travel from first click to executive insight, stage by stage, with real timings." },
      { property: "og:url", content: "https://www.apexflowsolutions.org/platform" },
      { property: "og:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
      { name: "twitter:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
    ],
    links: [{ rel: "canonical", href: "https://www.apexflowsolutions.org/platform" }],
  }),
  component: Page,
});

/** The real stack, written as operations with real dwell times. */
const STAGES: RunStage[] = [
  {
    id: "website", label: "Website", icon: Globe, ms: 120,
    action: "captures intent, tags source",
    detail: "The front door is instrumented, not decorative. Every scroll depth, click, and form field is an event on the same graph the executive dashboard reads — so attribution exists before a human is involved.",
  },
  {
    id: "capture", label: "Lead Capture", icon: MousePointerClick, ms: 90,
    action: "normalizes contact, dedupes",
    detail: "Forms, calls, chats, and referrals land in one pipeline with the same shape. Duplicates collapse on match, so the same person never becomes three records with three histories.",
  },
  {
    id: "crm", label: "CRM", icon: Database, ms: 210,
    action: "writes contact, org, source",
    detail: "One source of truth for contacts, organizations, projects, agreements, and revenue. Nothing downstream re-asks for information the graph already holds.",
  },
  {
    id: "receptionist", label: "AI Receptionist", icon: Bot, ms: 9800,
    action: "answers, qualifies, escalates",
    detail: "Answers in under ten seconds, day or night — with the caller's CRM record already loaded. It qualifies against your criteria and escalates to a human the moment the conversation exceeds its mandate.",
  },
  {
    id: "scheduling", label: "Scheduling", icon: CalendarCheck2, ms: 340,
    action: "books, routes, reminds",
    detail: "Availability is derived from the team's real calendars and routing rules, so a booking is committed once and never double-held. Reminders fire from the same record.",
  },
  {
    id: "automation", label: "Automation", icon: Workflow, ms: 480,
    action: "dispatches, follows up, invoices",
    detail: "Intake, dispatch, follow-up sequences, and invoicing run as background operations on the graph. Every run is logged with inputs and outputs, so an automation is auditable, not magic.",
  },
  {
    id: "analytics", label: "Analytics", icon: BarChart3, ms: 260,
    action: "models every event",
    detail: "Every event above is already modeled — no export, no warehouse project, no nightly sync. Funnel, response time, and revenue questions are answerable the same day they are asked.",
  },
  {
    id: "decision", label: "Decision Support", icon: Brain, ms: 1400,
    action: "surfaces the next action",
    detail: "Assistants read your own operational history and return the next action with its reasoning attached — which lead is cooling, which crew is over-committed, which invoice is about to age.",
  },
  {
    id: "executive", label: "Executive Dashboard", icon: LayoutDashboard, ms: 150,
    action: "reports the live pulse",
    detail: "Leadership sees the same records the operators write, without a reporting layer in between. What you read at 9am is what happened at 8:59.",
  },
  {
    id: "platform", label: "The Apex Platform", icon: Layers, ms: 0,
    action: "closes the loop into the next run",
    detail: "The outcome of this run becomes input to the next one. That feedback is the platform: it compounds, because nothing about the operation is thrown away.",
  },
];

function Page() {
  return (
    <>
      <PageHero
        eyebrow="Mission control"
        title={<>One connected operating platform.</>}
        description="Every Apex capability is a stage on the same stack, sharing one identity layer, one graph, and one automation engine. Don't take that on faith — engage a signal below and watch it travel, stage by stage, with real timings."
      >
        <div className="flex flex-wrap gap-3">
          <CTAButton to="/contact">Build Your Platform</CTAButton>
          <CTAButton to="/capabilities" variant="ghost">Explore Capabilities</CTAButton>
        </div>
      </PageHero>

      {/* The instrument: an operated run, not a diagram */}
      <Section>
        <SectionHeader
          eyebrow="The run"
          title="Trigger one signal. Watch the whole organization respond."
          description="Press engage to run the stack end to end — or start from any stage to see which layers it depends on and which it drives. Upstream stages dim. Downstream stages always follow."
        />
        <div className="mt-12">
          <SignalRun stages={STAGES} eyebrow="Apex stack · live run" trigger="Engage signal" />
        </div>
        <MetricRow
          className="mt-14"
          items={[
            { value: "<10s", label: "Call answered", note: "Receptionist, any hour" },
            { value: "1", label: "Source of truth", note: "No exports, no syncs" },
            { value: "100%", label: "Events observable", note: "Every run logged" },
          ]}
        />
      </Section>

      {/* Momentum: the sequence deliberately runs out of room here */}
      <Section className="pb-32">
        <Continuation
          label="03"
          beats={[
            {
              title: "A connected stack changes the arithmetic.",
              body: "Disconnected tools cost you twice: once in licences, and again in the human hours spent moving data between them. Apex removes the second cost entirely, because there is nothing to move.",
            },
            {
              title: "Then it starts compounding.",
              body: "Every run leaves a record. Six months in, the decision support layer is reasoning over your actual operating history — your close rates, your response times, your crews — not a vendor's averages.",
            },
            {
              title: "And the platform becomes the operator's instrument.",
              body: "Signed in, every page you have seen so far re-renders as your own console: your pipeline, your automations, your revenue, scoped to your role.",
            },
          ]}
          sealed={{
            title: "What it costs to run, and what it replaces.",
            body: "The commercial model depends on which stages you switch on and how many operators you seat — so it is modeled per organization rather than quoted here. The pricing page resolves this sequence with the real figures.",
            }}
          to="/pricing"
          cta="Resolve the sequence on Pricing"
        />
      </Section>
    </>
  );
}

