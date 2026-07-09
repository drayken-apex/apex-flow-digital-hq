import { createFileRoute } from "@tanstack/react-router";
import {
  PhoneIncoming,
  Mic,
  MessagesSquare,
  ListChecks,
  CalendarCheck2,
  Database,
  MessageSquare,
  Bell,
  CheckCircle2,
} from "lucide-react";
import { CTAButton, PageHero, Section, SectionHeader } from "@/components/site/Section";
import { StageExperience, type Stage } from "@/components/site/StageExperience";
import { VoicePreview } from "@/components/site/VoicePreview";


export const Route = createFileRoute("/experience/ai-call")({
  head: () => ({
    meta: [
      { title: "AI Phone Automation Experience — Apex Flow Solutions" },
      {
        name: "description",
        content:
          "An interactive simulation of exactly how Apex AI handles a customer call from first ring to confirmed appointment.",
      },
      {
        property: "og:title",
        content: "AI Phone Automation Experience — Apex Flow Solutions",
      },
      {
        property: "og:description",
        content:
          "Step-by-step interactive walkthrough of how Apex AI handles a customer call end-to-end.",
      },
      { property: "og:url", content: "https://www.apexflowsolutions.org/experience/ai-call" },
      { property: "og:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
      { name: "twitter:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
    ],
    links: [{ rel: "canonical", href: "https://www.apexflowsolutions.org/experience/ai-call" }],
  }),
  component: AICallExperience,
});

type CallStage = Stage & { transcript?: { from: "ai" | "caller" | "system"; text: string }[] };

const stages: CallStage[] = [
  {
    id: "incoming",
    label: "Incoming Call",
    eyebrow: "00:00",
    icon: PhoneIncoming,
    title: "Customer dials in.",
    description:
      "Apex AI picks up before the first ring finishes — nights, weekends, dispatch chaos. Every call answered.",
    transcript: [{ from: "system", text: "Incoming call · Cell · Springfield, MO" }],
  },
  {
    id: "greeting",
    label: "Greeting",
    eyebrow: "00:02",
    icon: Mic,
    title: "Apex AI answers in your voice.",
    description:
      "Trained on your organization, your hours, your brand. Callers don't realize they're talking to AI.",
    transcript: [
      { from: "ai", text: "Thanks for calling Apex Plumbing, this is Avery — how can I help today?" },
    ],
  },
  {
    id: "conversation",
    label: "Conversation",
    eyebrow: "00:08",
    icon: MessagesSquare,
    title: "Natural back-and-forth.",
    description:
      "Apex AI listens, asks the right follow-ups, and never reads from a robotic script.",
    transcript: [
      { from: "caller", text: "Hey — my kitchen sink is leaking pretty badly under the cabinet." },
      { from: "ai", text: "Got it. Is the water actively running, or is it more of a slow drip right now?" },
    ],
  },
  {
    id: "qualify",
    label: "Qualification",
    eyebrow: "00:24",
    icon: ListChecks,
    title: "Lead gets qualified in real time.",
    description:
      "Urgency, service type, address, customer status — all captured during the natural conversation.",
    transcript: [
      { from: "ai", text: "Got it — sounds urgent. Can I confirm your service address is still on Elm Street?" },
      { from: "caller", text: "Yes, that's right." },
    ],
    detail: ["Urgency: high", "Service: water leak", "Existing customer", "Address verified"],
  },
  {
    id: "schedule",
    label: "Scheduling",
    eyebrow: "00:38",
    icon: CalendarCheck2,
    title: "Appointment booked live.",
    description:
      "Apex AI checks your real calendar, dispatch availability, and offers the next valid slot.",
    transcript: [
      { from: "ai", text: "I can have a tech out today between 2 and 4. Does that work?" },
      { from: "caller", text: "Perfect." },
    ],
  },
  {
    id: "crm",
    label: "CRM Update",
    eyebrow: "00:48",
    icon: Database,
    title: "Customer record updated automatically.",
    description:
      "Job created, customer record updated, technician assigned — your team sees it before the call ends.",
    detail: ["Job #4821 created", "Tech Mike assigned", "Status: scheduled · today 2–4pm"],
  },
  {
    id: "sms",
    label: "SMS Confirmation",
    eyebrow: "00:52",
    icon: MessageSquare,
    title: "Customer gets a confirmation text.",
    description:
      "Before they even hang up, the customer sees a polished confirmation with calendar invite and tech info.",
    transcript: [
      {
        from: "system",
        text: "SMS: Hi Sarah, your appointment with Apex Plumbing is confirmed today 2–4 PM. Tech: Mike. Reply C to cancel.",
      },
    ],
  },
  {
    id: "notify",
    label: "Business Notification",
    eyebrow: "00:53",
    icon: Bell,
    title: "Your team is notified instantly.",
    description:
      "A push to dispatch, a Slack/Teams ping, or an email — whoever needs to know, knows immediately.",
    detail: ["Dispatch dashboard updated", "Tech Mike notified", "Owner gets daily digest"],
  },
  {
    id: "done",
    label: "Completed",
    eyebrow: "01:00",
    icon: CheckCircle2,
    title: "Interaction complete. Revenue captured.",
    description:
      "One minute. Zero human effort. A new booked job that — without Apex — would have gone to voicemail.",
    detail: [
      "Total elapsed: 60 seconds",
      "Human hours spent: 0",
      "Revenue opportunity: captured",
    ],
  },
];

function AICallExperience() {
  return (
    <>
      <PageHero
        eyebrow="The Apex Experience"
        title={<>Watch one missed call become a booked job — in under a minute.</>}
        description="An interactive walkthrough of exactly how Apex AI handles inbound customer calls. Not a recording. Not a live demo. An educational simulation of the real flow."
      >
        <div className="flex flex-wrap gap-3">
          <CTAButton to="/consultation">Start Discovery</CTAButton>
          <CTAButton to="/experiences" variant="ghost">
            View Experiences
          </CTAButton>
        </div>
      </PageHero>

      <Section>
        <StageExperience
          stages={stages}
          autoMs={3800}
          renderVisual={(s) => <CallVisual stage={s as CallStage} />}
        />
      </Section>

      <Section className="border-t border-white/[0.06]">
        <SectionHeader
          eyebrow="Why it matters"
          title="Speed-to-response is the single biggest lever for any organization that takes calls."
          description="Studies consistently show response time under one minute increases conversion 7×. Apex AI doesn't get tired, doesn't go home, and doesn't miss a call."
        />
      </Section>

      <Section className="border-t border-white/[0.06]">
        <SectionHeader
          eyebrow="Test the voice"
          title="Tap a line. Hear what your callers would actually hear."
          description="These aren't pre-recorded clips — the audio is generated on the spot in a natural, brand-safe voice. Your production voice, tone, and script are dialed in during Discovery."
        />
        <div className="mx-auto mt-8 max-w-3xl">
          <VoicePreview />
        </div>
      </Section>


      <Section className="pb-32 border-t border-white/[0.06]">
        <div className="rounded-3xl border border-primary/20 bg-gradient-to-br from-[oklch(0.14_0.04_252)] to-[oklch(0.08_0.02_252)] p-10 text-center md:p-16">
          <h2 className="text-3xl font-semibold text-silver-bright md:text-4xl">
            Want to hear it for your organization?
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-silver-dim">
            Discovery is how we tailor an AI voice, scripts, and routing to the calls your organization actually receives.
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

function CallVisual({ stage }: { stage: CallStage }) {
  return (
    <div className="relative h-full min-h-[300px] overflow-hidden rounded-2xl border border-white/[0.08] bg-gradient-to-br from-[oklch(0.13_0.01_252)] to-[oklch(0.08_0.006_252)] p-6">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-primary/15 blur-3xl"
      />
      <div className="relative">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/15 text-primary">
            <stage.icon className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs uppercase tracking-[0.14em] text-silver-dim">
              Live transcript
            </div>
            <div className="font-mono text-xs text-primary/80">{stage.eyebrow}</div>
          </div>
        </div>
        <div className="space-y-3">
          {(stage.transcript ?? []).map((m, i) => (
            <div
              key={i}
              className={`max-w-[90%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                m.from === "ai"
                  ? "ml-auto bg-primary/15 text-silver-bright border border-primary/30"
                  : m.from === "caller"
                    ? "bg-white/[0.04] text-silver border border-white/[0.06]"
                    : "mx-auto bg-white/[0.02] text-silver-dim border border-white/[0.04] text-center text-xs uppercase tracking-[0.14em]"
              }`}
            >
              {m.from === "ai" && (
                <div className="mb-1 text-[10px] uppercase tracking-[0.14em] text-primary/80">
                  Apex AI · Avery
                </div>
              )}
              {m.from === "caller" && (
                <div className="mb-1 text-[10px] uppercase tracking-[0.14em] text-silver-dim">
                  Caller · Sarah
                </div>
              )}
              {m.text}
            </div>
          ))}
          {(!stage.transcript || stage.transcript.length === 0) && stage.detail && (
            <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4">
              <div className="text-xs uppercase tracking-[0.14em] text-silver-dim">
                Behind the scenes
              </div>
              <ul className="mt-3 space-y-1.5 text-sm text-silver">
                {stage.detail.map((d) => (
                  <li key={d} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-primary" />
                    {d}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
