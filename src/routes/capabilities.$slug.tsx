import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, ArrowUpRight, CheckCircle2, Sparkles } from "lucide-react";
import { CTAButton, Section } from "@/components/site/Section";
import { capabilityAreas, getCapabilityBySlug, type CapabilityDetail } from "@/lib/capabilities-catalog";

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
    const description = item.body;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:url", content: `/capabilities/${item.slug}` },
        { name: "keywords", content: `${item.title}, ${area.name}, Apex Flow Solutions` },
      ],
      links: [{ rel: "canonical", href: `/capabilities/${item.slug}` }],
    };
  },
  notFoundComponent: () => (
    <Section className="py-32 text-center">
      <h1 className="font-display text-3xl text-silver-bright">Capability not found</h1>
      <p className="mt-3 text-silver-dim">Browse the full catalog instead.</p>
      <div className="mt-8"><CTAButton to="/capabilities">View All Capabilities</CTAButton></div>
    </Section>
  ),
  component: CapabilityDetailPage,
});

function CapabilityDetailPage() {
  const { item, area } = Route.useLoaderData();
  const Icon = item.icon;

  const related = area.items.filter((i: CapabilityDetail) => i.slug !== item.slug).slice(0, 3);

  return (
    <>
      <section className="relative overflow-hidden border-b border-white/[0.06]">
        <div aria-hidden className="pointer-events-none absolute inset-0 [background:var(--gradient-hero)] opacity-60" />
        <div aria-hidden className="pointer-events-none absolute inset-0 grid-bg" />
        <div className="container-page relative pt-16 pb-14 md:pt-24 md:pb-20">
          <Link to="/capabilities" className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.16em] text-silver-dim hover:text-silver-bright">
            <ArrowLeft className="h-3.5 w-3.5" /> All Capabilities
          </Link>
          <div className="mt-6 flex items-start gap-5">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10 text-primary">
              <Icon className="h-7 w-7" />
            </div>
            <div>
              <div className="chip mb-3 inline-flex"><area.icon className="h-3.5 w-3.5" /> {area.name}</div>
              <h1 className="text-balance font-display text-4xl font-semibold leading-tight text-silver-bright md:text-5xl">
                {item.title}
              </h1>
              <p className="mt-4 max-w-2xl text-pretty text-lg leading-relaxed text-silver-dim">
                {item.body}
              </p>
            </div>
          </div>
        </div>
      </section>

      <Section>
        <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr]">
          <div className="space-y-10">
            <div>
              <h2 className="font-display text-xs uppercase tracking-[0.18em] text-primary/80">Overview</h2>
              <p className="mt-3 text-pretty text-base leading-relaxed text-silver md:text-lg">{item.overview}</p>
            </div>

            <div>
              <h2 className="font-display text-xs uppercase tracking-[0.18em] text-primary/80">What's included</h2>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {item.includes.map((inc: string) => (
                  <li key={inc} className="flex items-start gap-3 rounded-xl border border-white/[0.07] bg-white/[0.015] p-4">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <span className="text-sm text-silver">{inc}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="font-display text-xs uppercase tracking-[0.18em] text-primary/80">Outcomes</h2>
              <ul className="mt-4 space-y-3">
                {item.outcomes.map((o: string) => (
                  <li key={o} className="flex items-start gap-3">
                    <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <span className="text-base text-silver">{o}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <aside className="space-y-6">
            <div className="rounded-2xl surface-card p-6">
              <h3 className="font-display text-lg font-semibold text-silver-bright">Add this to your platform</h3>
              <p className="mt-2 text-sm text-silver-dim">
                Discovery models the right Apex platform tier for your organization — including this module — in under two minutes.
              </p>
              <div className="mt-5 flex flex-col gap-3">
                <CTAButton to="/build">Start Discovery</CTAButton>
                <CTAButton to="/pricing" variant="ghost">View Pricing</CTAButton>
              </div>
            </div>

            <div className="rounded-2xl surface-card p-6">
              <h3 className="font-display text-sm uppercase tracking-[0.16em] text-primary/80">More in {area.name}</h3>
              <ul className="mt-4 space-y-3">
                {related.map((r: CapabilityDetail) => (
                  <li key={r.slug}>
                    <Link
                      to="/capabilities/$slug"
                      params={{ slug: r.slug }}
                      className="group flex items-center justify-between gap-3 rounded-lg border border-white/[0.06] bg-white/[0.015] p-3 hover:border-primary/30"
                    >
                      <span className="flex items-center gap-2 text-sm text-silver-bright">
                        <r.icon className="h-4 w-4 text-primary" /> {r.title}
                      </span>
                      <ArrowUpRight className="h-3.5 w-3.5 text-silver-dim group-hover:text-primary" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </Section>

      <Section className="border-t border-white/[0.06] pb-32">
        <h2 className="font-display text-xs uppercase tracking-[0.18em] text-primary/80">Explore all capabilities</h2>
        <div className="mt-6 flex flex-wrap gap-2">
          {capabilityAreas.map((a) => (
            <Link key={a.id} to="/capabilities" hash={a.id} className="chip hover:border-primary/40 hover:text-silver-bright">
              <a.icon className="h-3.5 w-3.5" /> {a.name}
            </Link>
          ))}
        </div>
      </Section>
    </>
  );
}
