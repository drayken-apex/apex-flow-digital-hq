import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
import { capabilityAreas } from "@/lib/capabilities-catalog";

const BASE_URL = "https://www.apexflowsolutions.org";

// Per-URL lastmod is only useful to Google when it's accurate. We track the
// last meaningful content change per route below. Update these when a route's
// visible content changes; leave others alone so crawl signals stay honest.
// Dates use W3C Datetime (YYYY-MM-DD) per sitemaps.org.
const DEFAULT_LASTMOD = "2026-07-09";
const CAPABILITY_LASTMOD = "2026-07-09";

interface SitemapEntry {
  path: string;
  lastmod: string;
  changefreq?: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
  priority?: string;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const entries: SitemapEntry[] = [
          { path: "/", lastmod: "2026-07-09", changefreq: "weekly", priority: "1.0" },
          { path: "/how-it-works", lastmod: "2026-07-08", changefreq: "monthly", priority: "0.9" },
          { path: "/capabilities", lastmod: "2026-07-08", changefreq: "monthly", priority: "0.9" },
          { path: "/flow-pillars", lastmod: "2026-07-05", changefreq: "monthly", priority: "0.9" },
          { path: "/our-approach", lastmod: "2026-07-05", changefreq: "monthly", priority: "0.8" },
          { path: "/proof", lastmod: "2026-07-05", changefreq: "monthly", priority: "0.8" },
          { path: "/knowledge", lastmod: "2026-07-05", changefreq: "weekly", priority: "0.7" },
          { path: "/experiences", lastmod: "2026-07-05", changefreq: "monthly", priority: "0.7" },
          { path: "/tools", lastmod: "2026-07-05", changefreq: "monthly", priority: "0.7" },
          { path: "/platform", lastmod: "2026-07-08", changefreq: "monthly", priority: "0.9" },
          { path: "/build", lastmod: "2026-07-05", changefreq: "monthly", priority: "0.9" },
          { path: "/roi-calculator", lastmod: "2026-07-07", changefreq: "monthly", priority: "0.9" },
          { path: "/transformation", lastmod: "2026-07-05", changefreq: "monthly", priority: "0.8" },
          { path: "/experience/website-build", lastmod: "2026-07-05", changefreq: "monthly", priority: "0.8" },
          { path: "/experience/ai-call", lastmod: "2026-07-07", changefreq: "monthly", priority: "0.8" },
          { path: "/experience/automation-flow", lastmod: "2026-07-05", changefreq: "monthly", priority: "0.8" },
          { path: "/compare", lastmod: "2026-07-08", changefreq: "monthly", priority: "0.8" },
          { path: "/why-apex", lastmod: "2026-07-08", changefreq: "monthly", priority: "0.8" },
          { path: "/industries", lastmod: "2026-07-08", changefreq: "monthly", priority: "0.8" },
          { path: "/pricing", lastmod: "2026-07-08", changefreq: "monthly", priority: "0.9" },
          { path: "/about", lastmod: "2026-07-08", changefreq: "monthly", priority: "0.7" },
          { path: "/contact", lastmod: "2026-07-08", changefreq: "monthly", priority: "0.7" },
          { path: "/demo", lastmod: "2026-07-05", changefreq: "monthly", priority: "0.9" },
          { path: "/consultation", lastmod: "2026-07-07", changefreq: "monthly", priority: "0.8" },
          { path: "/faq", lastmod: "2026-07-08", changefreq: "monthly", priority: "0.6" },
          { path: "/blog", lastmod: "2026-07-08", changefreq: "weekly", priority: "0.5" },
          { path: "/resources", lastmod: "2026-07-05", changefreq: "monthly", priority: "0.5" },
          { path: "/careers", lastmod: "2026-07-07", changefreq: "monthly", priority: "0.4" },
          { path: "/partners", lastmod: "2026-07-05", changefreq: "monthly", priority: "0.4" },
          { path: "/referrals", lastmod: "2026-07-07", changefreq: "monthly", priority: "0.5" },
          { path: "/privacy", lastmod: "2026-07-05", changefreq: "yearly", priority: "0.3" },
          { path: "/terms", lastmod: "2026-07-05", changefreq: "yearly", priority: "0.3" },
          { path: "/cookies", lastmod: "2026-07-05", changefreq: "yearly", priority: "0.3" },
          { path: "/accessibility", lastmod: "2026-07-05", changefreq: "yearly", priority: "0.3" },
        ];

        for (const area of capabilityAreas) {
          for (const item of area.items) {
            // Canonical marketing surface is /services/$slug (see capabilities.$slug.tsx head())
            entries.push({
              path: `/services/${item.slug}`,
              lastmod: CAPABILITY_LASTMOD,
              changefreq: "monthly",
              priority: "0.7",
            });
          }
        }

        const urls = entries.map((e) =>
          [
            `  <url>`,
            `    <loc>${escapeXml(`${BASE_URL}${e.path}`)}</loc>`,
            `    <lastmod>${e.lastmod || DEFAULT_LASTMOD}</lastmod>`,
            e.changefreq ? `    <changefreq>${e.changefreq}</changefreq>` : null,
            e.priority ? `    <priority>${e.priority}</priority>` : null,
            `  </url>`,
          ].filter(Boolean).join("\n")
        );

        const xml = [
          `<?xml version="1.0" encoding="UTF-8"?>`,
          `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
          ...urls,
          `</urlset>`,
        ].join("\n");

        return new Response(xml, {
          headers: {
            "Content-Type": "application/xml; charset=utf-8",
            // Browsers: fresh for 1h. CDN edge: fresh for 6h, serve stale up to 24h while revalidating.
            "Cache-Control": "public, max-age=3600, s-maxage=21600, stale-while-revalidate=86400",
            "X-Robots-Tag": "noindex",
          },
        });
      },
    },
  },
});
