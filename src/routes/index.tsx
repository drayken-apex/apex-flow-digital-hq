import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { CTAButton, PageHero, Section, SectionHeader } from "@/components/site/Section";
import { PersonalHome } from "@/components/site/PersonalHome";
import { usePersonalLens } from "@/lib/personal-lens";

const description =
  "Apex builds websites, AI receptionists, and custom software. Hire us for one project or connect your website, phone, scheduling, and CRM.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Apex Flow Solutions — Websites, AI & Business Software" },
      { name: "description", content: description },
      { property: "og:title", content: "Apex Flow Solutions — Websites, AI & Business Software" },
      { property: "og:description", content: description },
      { property: "og:url", content: "https://www.apexflowsolutions.org/" },
      { property: "og:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
    ],
    links: [{ rel: "canonical", href: "https://www.apexflowsolutions.org/" }],
  }),
  component: Home,
});

const paths = [
  {
    title: "I need help with one project",
    text: "Build a website, get an AI receptionist, or develop software for a specific job.",
    to: "/capabilities",
    action: "Browse services",
  },
  {
    title: "I need my tools to work together",
    text: "Connect your phone, website, scheduling, and CRM so requests reach the right person.",
    to: "/platform",
    action: "Explore the platform",
  },
  {
    title: "I'm starting a business",
    text: "Get help with your startup website, business email, and the tools you need to open.",
    to: "/capabilities",
    hash: "launchflex",
    action: "Explore LaunchFlex",
  },
] as const;

function Home() {
  const lens = usePersonalLens();

  if (lens) return <PersonalHome />;

  return (
    <>
      <PageHero title={<>Websites, AI, and software for your business.</>} description={description}>
        <div className="flex flex-wrap gap-3">
          <CTAButton to="/capabilities">Explore services</CTAButton>
          <CTAButton to="/contact" variant="ghost">Tell us what you need</CTAButton>
        </div>
      </PageHero>

      <Section>
        <SectionHeader title="What do you need help with?" />
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {paths.map((path) => (
            <Link
              key={path.title}
              to={path.to}
              hash={"hash" in path ? path.hash : undefined}
              className="surface-card surface-card-hover flex flex-col rounded-2xl p-6"
            >
              <h3 className="text-xl font-semibold text-silver-bright">{path.title}</h3>
              <p className="mt-3 flex-1 text-sm leading-relaxed text-silver-dim">{path.text}</p>
              <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary">
                {path.action} <ArrowUpRight aria-hidden className="h-4 w-4" />
              </span>
            </Link>
          ))}
        </div>
      </Section>

      <Section className="border-t border-white/[0.06]">
        <SectionHeader
          title="See how a missed call becomes a scheduled job."
          description="Follow a customer request from an after-hours call into the CRM, through scheduling, and back to the customer."
        />
        <div className="mt-8 flex flex-wrap gap-3">
          <CTAButton to="/experience/automation-flow">Try the automation demo</CTAButton>
          <CTAButton to="/experiences" variant="ghost">See our work</CTAButton>
        </div>
      </Section>

      <Section className="border-t border-white/[0.06]">
        <SectionHeader
          title="Tell us what you're trying to get done."
          description="We'll talk through what you need and what you already use, then put the scope and cost in writing."
        />
        <div className="mt-8 flex flex-wrap gap-3">
          <CTAButton to="/contact">Discuss your project</CTAButton>
          <CTAButton to="/pricing" variant="ghost">See how pricing works</CTAButton>
        </div>
      </Section>
    </>
  );
}
