import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
import { capabilityAreas } from "@/lib/capabilities-catalog";

const BASE_URL = "https://www.apexflowsolutions.org";

interface SitemapEntry {
  path: string;
  changefreq?: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
  priority?: string;
}

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const lastmod = new Date().toISOString().slice(0, 10);

        const entries: SitemapEntry[] = [
          { path: "/", changefreq: "weekly", priority: "1.0" },
          { path: "/how-it-works", changefreq: "monthly", priority: "0.9" },
          { path: "/capabilities", changefreq: "monthly", priority: "0.9" },
          { path: "/flow-pillars", changefreq: "monthly", priority: "0.9" },
          { path: "/our-approach", changefreq: "monthly", priority: "0.8" },
          { path: "/proof", changefreq: "monthly", priority: "0.8" },
          { path: "/knowledge", changefreq: "weekly", priority: "0.7" },
          { path: "/experiences", changefreq: "monthly", priority: "0.7" },
          { path: "/tools", changefreq: "monthly", priority: "0.7" },
          { path: "/platform", changefreq: "monthly", priority: "0.9" },
          { path: "/build", changefreq: "monthly", priority: "0.9" },
          { path: "/roi-calculator", changefreq: "monthly", priority: "0.9" },
          { path: "/transformation", changefreq: "monthly", priority: "0.8" },
          { path: "/experience/website-build", changefreq: "monthly", priority: "0.8" },
          { path: "/experience/ai-call", changefreq: "monthly", priority: "0.8" },
          { path: "/experience/automation-flow", changefreq: "monthly", priority: "0.8" },
          { path: "/compare", changefreq: "monthly", priority: "0.8" },
          { path: "/why-apex", changefreq: "monthly", priority: "0.8" },
          { path: "/industries", changefreq: "monthly", priority: "0.8" },
          { path: "/pricing", changefreq: "monthly", priority: "0.9" },
          { path: "/about", changefreq: "monthly", priority: "0.7" },
          { path: "/contact", changefreq: "monthly", priority: "0.7" },
          { path: "/demo", changefreq: "monthly", priority: "0.9" },
          { path: "/consultation", changefreq: "monthly", priority: "0.8" },
          { path: "/faq", changefreq: "monthly", priority: "0.6" },
          { path: "/blog", changefreq: "weekly", priority: "0.5" },
          { path: "/resources", changefreq: "monthly", priority: "0.5" },
          { path: "/careers", changefreq: "monthly", priority: "0.4" },
          { path: "/partners", changefreq: "monthly", priority: "0.4" },
          { path: "/referrals", changefreq: "monthly", priority: "0.5" },
          { path: "/privacy", changefreq: "yearly", priority: "0.3" },
          { path: "/terms", changefreq: "yearly", priority: "0.3" },
          { path: "/cookies", changefreq: "yearly", priority: "0.3" },
          { path: "/accessibility", changefreq: "yearly", priority: "0.3" },
        ];

        for (const area of capabilityAreas) {
          for (const item of area.items) {
            // Canonical marketing surface is /services/$slug (see capabilities.$slug.tsx head())
            entries.push({ path: `/services/${item.slug}`, changefreq: "monthly", priority: "0.7" });
          }
        }

        const urls = entries.map((e) =>
          [
            `  <url>`,
            `    <loc>${BASE_URL}${e.path}</loc>`,
            `    <lastmod>${lastmod}</lastmod>`,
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
