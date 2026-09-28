import { createFileRoute, notFound } from "@tanstack/react-router";
import { Section, CTAButton } from "@/components/site/Section";
import { getCapabilityBySlug } from "@/lib/capabilities-catalog";
import { CapabilityDetailPage } from "@/components/capability/CapabilityDetailPage";

export const Route = createFileRoute("/capabilities/$slug")({
  loader: ({ params }) => {
    const found = getCapabilityBySlug(params.slug);
    if (!found) throw notFound();
    return found;
  },
  head: ({ loaderData }) => {
    if (!loaderData) return {};
    const { item, area } = loaderData;
    const title = `${item.title} — Apex Capabilities`;
    const description = item.realTalk;
    const url = `https://www.apexflowsolutions.org/services/${item.slug}`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:url", content: url },
        { property: "og:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
        { name: "twitter:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
        { name: "keywords", content: `${item.title}, ${area.name}, Apex Flow Solutions` },
      ],
      // Canonical is the /services/* URL — that's the public marketing surface.
      links: [{ rel: "canonical", href: url }],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Service",
            name: item.title,
            description,
            provider: { "@type": "Organization", name: "Apex Flow Solutions LLC", url: "https://www.apexflowsolutions.org" },
            serviceType: area.name,
            areaServed: "US",
            url,
          }),
        },
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Home", item: "https://www.apexflowsolutions.org/" },
              { "@type": "ListItem", position: 2, name: "Capabilities", item: "https://www.apexflowsolutions.org/capabilities" },
              { "@type": "ListItem", position: 3, name: item.title, item: url },
            ],
          }),
        },
      ],
    };
  },

  notFoundComponent: () => (
    <Section className="py-32 text-center">
      <h1 className="font-display text-3xl text-silver-bright">Capability not found</h1>
      <p className="mt-3 text-silver-dim">Browse the full catalog instead.</p>
      <div className="mt-8"><CTAButton to="/capabilities">View All Capabilities</CTAButton></div>
    </Section>
  ),
  errorComponent: ({ error }) => (
    <Section className="py-32 text-center">
      <h1 className="font-display text-3xl text-silver-bright">This page couldn't load</h1>
      <p className="mt-3 text-silver-dim">{(error instanceof Error ? error.message : String(error))}</p>
      <div className="mt-8"><CTAButton to="/capabilities">Back to capabilities</CTAButton></div>
    </Section>
  ),
  component: CapabilityDetailRoute,
});

function CapabilityDetailRoute() {
  const { item, area } = Route.useLoaderData();
  return (
    <CapabilityDetailPage
      item={item}
      area={area}
      basePath="/capabilities"
      indexPath="/capabilities"
      indexLabel="All Capabilities"
    />
  );
}
