import { createFileRoute } from "@tanstack/react-router";
import {
  FileText,
  Search,
  ClipboardList,
  LayoutGrid,
  Palette,
  Code2,
  Smartphone,
  Gauge,
  Accessibility,
  Rocket,
  TrendingUp,
} from "lucide-react";
import { CTAButton, PageHero, Section, SectionHeader } from "@/components/site/Section";
import { StageExperience, type Stage } from "@/components/site/StageExperience";

export const Route = createFileRoute("/experience/website-build")({
  head: () => ({
    meta: [
      { title: "Website Transformation Experience — Apex Flow Solutions" },
      {
        name: "description",
        content:
          "Watch a professional Apex website evolve from blank canvas to launch and growth — eleven stages, fully interactive.",
      },
      {
        property: "og:title",
        content: "Website Transformation Experience — Apex Flow Solutions",
      },
      {
        property: "og:description",
        content:
          "An interactive look at how Apex transforms a blank canvas into a launched, optimized website.",
      },
      { property: "og:url", content: "https://www.apexflowsolutions.org/experience/website-build" },
      { property: "og:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
      { name: "twitter:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
    ],
    links: [{ rel: "canonical", href: "https://www.apexflowsolutions.org/experience/website-build" }],
  }),
  component: WebsiteBuildExperience,
});

const stages: Stage[] = [
  {
    id: "canvas",
    label: "Blank Canvas",
    eyebrow: "Stage 01",
    icon: FileText,
    title: "Every great website starts as a blank canvas.",
    description:
      "No assumptions. No leftover templates. Just a clear page where your brand, audience, and goals will take shape.",
    detail: [
      "Brand-neutral starting point",
      "Zero template inheritance",
      "A clean foundation to design intentionally",
    ],
  },
  {
    id: "discovery",
    label: "Discovery",
    eyebrow: "Stage 02",
    icon: Search,
    title: "We map your organization before we draw a single pixel.",
    description:
      "Audience, offers, programs, competition, conversion goals. The output is a shared brief — so we're building the right thing, fast.",
    detail: [
      "Brand and audience workshop",
      "Competitor and SEO baseline",
      "Goal and metric alignment",
    ],
  },
  {
    id: "planning",
    label: "Planning",
    eyebrow: "Stage 03",
    icon: ClipboardList,
    title: "Information architecture before aesthetics.",
    description:
      "Every page, every section, every CTA is planned around the journey we want a visitor to take.",
    detail: [
      "Sitemap and route structure",
      "Conversion path mapping",
      "Content inventory",
    ],
  },
  {
    id: "wireframe",
    label: "Wireframe",
    eyebrow: "Stage 04",
    icon: LayoutGrid,
    title: "Low-fidelity wireframes lock in the flow.",
    description:
      "We resolve hierarchy and layout in grayscale — so visual design never has to compensate for confused structure.",
    detail: [
      "Mobile + desktop wireframes",
      "Component-level layout decisions",
      "Stakeholder review before pixels",
    ],
  },
  {
    id: "design",
    label: "Design System",
    eyebrow: "Stage 05",
    icon: Palette,
    title: "A design system, not a design.",
    description:
      "Color, type, spacing, motion — codified as tokens. Every future page inherits the same premium feel automatically.",
    detail: [
      "OKLCH semantic color tokens",
      "Display + body type pairing",
      "Reusable component primitives",
    ],
  },
  {
    id: "development",
    label: "Development",
    eyebrow: "Stage 06",
    icon: Code2,
    title: "Hand-built, no themes, no plugins.",
    description:
      "Modern React, TypeScript, Tailwind — engineered like a software product. The code is yours, the stack is professional, the future is portable.",
    detail: [
      "TanStack Start + TypeScript",
      "Edge-deployed to global CDN",
      "Full integration with CRM + calendar",
    ],
  },
  {
    id: "responsive",
    label: "Responsive",
    eyebrow: "Stage 07",
    icon: Smartphone,
    title: "Polished on every screen.",
    description:
      "Mobile-first by default, refined for tablet and desktop. Same content, same speed, same conversion path.",
    detail: [
      "Phone, tablet, laptop, desktop",
      "Adaptive type and spacing",
      "Touch-target audit",
    ],
  },
  {
    id: "performance",
    label: "Performance",
    eyebrow: "Stage 08",
    icon: Gauge,
    title: "Sub-second load times are non-negotiable.",
    description:
      "Image, font, and script budgets are enforced from day one. Speed is a feature — and a ranking factor.",
    detail: [
      "Lighthouse 95+ target",
      "Edge caching + image optimization",
      "Critical path under 50KB",
    ],
  },
  {
    id: "a11y",
    label: "Accessibility",
    eyebrow: "Stage 09",
    icon: Accessibility,
    title: "WCAG AA, not as an afterthought.",
    description:
      "Color contrast, keyboard navigation, semantic markup, ARIA — engineered alongside the design, not patched in later.",
    detail: [
      "Semantic landmarks + headings",
      "Keyboard + screen-reader audit",
      "Reduced-motion support",
    ],
  },
  {
    id: "launch",
    label: "Launch",
    eyebrow: "Stage 10",
    icon: Rocket,
    title: "Launch day is a checklist, not a leap of faith.",
    description:
      "DNS, SSL, redirects, analytics, sitemap, search console — all verified before traffic flips over.",
    detail: [
      "Zero-downtime cutover",
      "301 redirects from legacy URLs",
      "Search Console + analytics verified",
    ],
  },
  {
    id: "growth",
    label: "Growth",
    eyebrow: "Stage 11",
    icon: TrendingUp,
    title: "Launch is the start, not the finish.",
    description:
      "Quarterly reviews of conversion, SEO, and performance — your site gets sharper every quarter, not staler.",
    detail: [
      "Quarterly performance + SEO review",
      "Conversion experiments",
      "Continuous content support",
    ],
  },
];

function WebsiteBuildExperience() {
  return (
    <>
      <PageHero
        eyebrow="The Apex Experience"
        title={<>Watch a website come to life — from blank canvas to launch.</>}
        description="Eleven stages. Fully interactive. Press play, or step through manually. This is exactly how Apex transforms a blank page into a measurable revenue engine."
      >
        <div className="flex flex-wrap gap-3">
          <CTAButton to="/consultation">Start Discovery</CTAButton>
          <CTAButton to="/experiences" variant="ghost">
            View Experiences
          </CTAButton>
        </div>
      </PageHero>

      <Section>
        <StageExperience stages={stages} />
      </Section>

      <Section className="border-t border-white/[0.06]">
        <SectionHeader
          eyebrow="Why it matters"
          title="A premium website isn't a layout. It's a system."
          description="Most agencies stop at 'design.' We stop at 'measurably driving results.' Every stage above exists because cutting it costs your organization the people it's trying to reach."
        />
      </Section>

      <Section className="pb-32 border-t border-white/[0.06]">
        <div className="rounded-3xl border border-primary/20 bg-gradient-to-br from-[oklch(0.14_0.04_252)] to-[oklch(0.08_0.02_252)] p-10 text-center md:p-16">
          <h2 className="text-3xl font-semibold text-silver-bright md:text-4xl">
            Ready to start your own?
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-silver-dim">
            Discovery is how every Apex website begins. You'll leave with a clear scope, timeline, and recommendation.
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
