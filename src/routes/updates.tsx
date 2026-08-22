import { createFileRoute, Link } from "@tanstack/react-router";
import { Megaphone, Pin } from "lucide-react";
import { listPublishedUpdates } from "@/lib/site-updates.functions";

export const Route = createFileRoute("/updates")({
  loader: () => listPublishedUpdates(),
  head: () => ({
    meta: [
      { title: "Updates & Releases — Apex Flow Solutions" },
      {
        name: "description",
        content:
          "Product updates, releases and field notes from Apex Flow Solutions — what we shipped and what it means for your operation.",
      },
      { property: "og:title", content: "Updates & Releases — Apex Flow Solutions" },
      {
        property: "og:description",
        content: "What Apex Flow Solutions shipped recently, straight from the founder.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: UpdatesPage,
});

function UpdatesPage() {
  const { updates } = Route.useLoaderData();

  return (
    <div className="mx-auto w-full max-w-4xl space-y-8 px-4 py-16">
      <header className="space-y-3">
        <p className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.22em] text-silver-dim">
          <Megaphone className="h-3.5 w-3.5 text-primary" /> Updates
        </p>
        <h1 className="text-3xl text-silver-bright md:text-4xl">What we just shipped</h1>
        <p className="max-w-2xl text-sm text-silver-dim">
          Releases, product updates and field notes from Drayken and the Apex Flow Solutions team.
        </p>
      </header>

      {updates.length === 0 ? (
        <p className="text-sm text-silver-dim">The first update is on its way.</p>
      ) : (
        <ul className="space-y-4">
          {updates.map((u) => (
            <li key={u.id} className="lux-plate rounded-2xl p-5">
              <Link to="/updates/$slug" params={{ slug: u.slug! }} className="block space-y-2">
                <span className="flex flex-wrap items-center gap-3 text-[11px] uppercase tracking-[0.14em] text-silver-dim">
                  <span className="text-primary">{u.category}</span>
                  {u.published_at && <span>{new Date(u.published_at).toLocaleDateString()}</span>}
                  {u.pinned && (
                    <span className="inline-flex items-center gap-1 text-primary">
                      <Pin className="h-3 w-3" /> pinned
                    </span>
                  )}
                </span>
                <span className="block text-lg text-silver-bright">{u.title}</span>
                {u.summary && <span className="block text-sm text-silver-dim">{u.summary}</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
