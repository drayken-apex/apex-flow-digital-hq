import { createFileRoute, notFound } from "@tanstack/react-router";
import { Section, CTAButton } from "@/components/site/Section";
import { getCapabilityBySlug, resolveServiceSlug } from "@/lib/capabilities-catalog";
import { CapabilityDetailPage } from "@/components/capability/CapabilityDetailPage";

export const Route = createFileRoute("/services/$slug")({
  loader: ({ params }) => {
    const found = getCapabilityBySlug(params.slug);
    if (!found) throw notFound();
    return { ...found, canonicalSlug: resolveServiceSlug(params.slug) };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return {};
    const { item, area, canonicalSlug } = loaderData;
    const title = `${item.title} — Apex Flow Solutions`;
    const description = item.realTalk;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:url", content: `https://www.apexflowsolutions.org/services/${canonicalSlug}` },
        { name: "keywords", content: `${item.title}, ${area.name}, Apex Flow Solutions` },
      ],
      links: [{ rel: "canonical", href: `https://www.apexflowsolutions.org/services/${canonicalSlug}` }],
    };
  },
  notFoundComponent: () => (
    <Section className="py-32 text-center">
      <h1 className="font-display text-3xl text-silver-bright">Service not found</h1>
      <p className="mt-3 text-silver-dim">Browse the full service catalog instead.</p>
      <div className="mt-8"><CTAButton to="/capabilities">View All Services</CTAButton></div>
    </Section>
  ),
  errorComponent: ({ error }) => (
    <Section className="py-32 text-center">
      <h1 className="font-display text-3xl text-silver-bright">This page couldn't load</h1>
      <p className="mt-3 text-silver-dim">{error.message}</p>
      <div className="mt-8"><CTAButton to="/capabilities">Back to services</CTAButton></div>
    </Section>
  ),
  component: ServiceDetailRoute,
});

function ServiceDetailRoute() {
  const { item, area } = Route.useLoaderData();
  return (
    <CapabilityDetailPage
      item={item}
      area={area}
      basePath="/services"
      indexPath="/capabilities"
      indexLabel="All Services"
    />
  );
}
