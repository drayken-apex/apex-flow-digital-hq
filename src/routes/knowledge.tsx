import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHero, Section, SectionHeader, CTAButton } from "@/components/site/Section";
import { BookOpen, FileText, Video, Wrench, Download, HelpCircle, ArrowUpRight } from "lucide-react";

export const Route = createFileRoute("/knowledge")({
  head: () => ({
    meta: [
      { title: "Knowledge Center — Apex Flow Solutions" },
      { name: "description", content: "Guides, articles, videos, templates, and downloads for organizations modernizing their technology." },
      { property: "og:title", content: "Apex Knowledge Center" },
      { property: "og:description", content: "Organized resources for every stage of your organization's technology journey." },
      { property: "og:url", content: "https://www.apexflowsolutions.org/knowledge" },
      { property: "og:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
      { name: "twitter:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
    ],
    links: [{ rel: "canonical", href: "https://www.apexflowsolutions.org/knowledge" }],
  }),
  component: Page,
});

const categories = [
  { icon: BookOpen, title: "Guides", body: "Long-form guides on websites, communications, automation, and intelligence.", href: "/resources" },
  { icon: FileText, title: "Articles", body: "Shorter writing on what works, what doesn't, and what's changing.", href: "/blog" },
  { icon: Video, title: "Videos", body: "Walkthroughs, explainers, and behind-the-scenes of Apex builds.", href: "/resources" },
  { icon: Wrench, title: "Tools", body: "Interactive Solution Builder, ROI Calculator, and assessments.", href: "/tools" },
  { icon: Download, title: "Templates & downloads", body: "Checklists and templates organizations can use immediately.", href: "/resources" },
  { icon: HelpCircle, title: "FAQ", body: "Direct answers to the questions partners ask most often.", href: "/faq" },
];

function Page() {
  return (
    <>
      <PageHero
        eyebrow="Knowledge"
        title={<>The Apex Knowledge Center.</>}
        description="Organized resources for every stage of your organization's technology journey. New content is added continuously."
      />

      <Section>
        <SectionHeader eyebrow="Browse by type" title="Pick a format. Find what you need." />
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((c) => (
            <Link key={c.title} to={c.href} className="group relative block rounded-2xl surface-card surface-card-hover p-7">
              <div className="mb-5 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-primary/30 bg-primary/10 text-primary">
                <c.icon className="h-5 w-5" />
              </div>
              <h3 className="font-display text-xl font-semibold text-silver-bright">{c.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-silver-dim">{c.body}</p>
              <div className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-primary opacity-80 group-hover:opacity-100">
                Browse <ArrowUpRight className="h-3.5 w-3.5" />
              </div>
            </Link>
          ))}
        </div>
      </Section>

      <Section className="border-t border-white/[0.06] pb-32">
        <div className="mx-auto max-w-2xl rounded-3xl border border-primary/20 bg-gradient-to-br from-[oklch(0.14_0.04_252)] to-[oklch(0.08_0.02_252)] p-10 text-center md:p-14">
          <h2 className="text-3xl font-semibold text-silver-bright md:text-4xl">More coming soon.</h2>
          <p className="mx-auto mt-4 max-w-md text-silver-dim">The Knowledge Center is actively evolving. Subscribe via Discovery and we'll share new resources as they're published.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <CTAButton to="/consultation">Start Discovery</CTAButton>
          </div>
        </div>
      </Section>
    </>
  );
}
