import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import ReactMarkdown from "react-markdown";
import { ArrowLeft } from "lucide-react";
import { getPublishedUpdate } from "@/lib/site-updates.functions";

export const Route = createFileRoute("/updates/$slug")({
  loader: async ({ params }) => {
    const { update } = await getPublishedUpdate({ data: { slug: params.slug } });
    if (!update) throw notFound();
    return { update };
  },
  head: ({ loaderData }) => {
    const title = loaderData?.update.title ?? "Update";
    const description =
      loaderData?.update.summary ?? "An update from Apex Flow Solutions.";
    return {
      meta: [
        { title: `${title} — Apex Flow Solutions` },
        { name: "description", content: description.slice(0, 155) },
        { property: "og:title", content: `${title} — Apex Flow Solutions` },
        { property: "og:description", content: description.slice(0, 155) },
        { property: "og:type", content: "article" },
        { name: "twitter:card", content: "summary" },
      ],
    };
  },
  component: UpdateDetailPage,
});

function UpdateDetailPage() {
  const { update } = Route.useLoaderData();

  return (
    <article className="mx-auto w-full max-w-3xl space-y-6 px-4 py-16">
      <Link to="/updates" className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-silver-dim hover:text-primary">
        <ArrowLeft className="h-3.5 w-3.5" /> All updates
      </Link>
      <header className="space-y-3">
        <p className="flex flex-wrap items-center gap-3 text-[11px] uppercase tracking-[0.14em] text-silver-dim">
          <span className="text-primary">{update.category}</span>
          {update.published_at && <span>{new Date(update.published_at).toLocaleDateString()}</span>}
          {update.author_name && <span>by {update.author_name}</span>}
        </p>
        <h1 className="text-3xl text-silver-bright md:text-4xl">{update.title}</h1>
        {update.summary && <p className="text-sm text-silver-dim">{update.summary}</p>}
      </header>
      <div className="prose prose-invert prose-sm max-w-none text-silver-bright md:prose-base">
        <ReactMarkdown>{update.body ?? ""}</ReactMarkdown>
      </div>
    </article>
  );
}
