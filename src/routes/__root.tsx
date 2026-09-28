import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { AuthAwareBanner } from "@/components/site/AuthAwareBanner";
import { CosmicSky } from "@/components/site/CosmicSky";
import { PremiumFX } from "@/components/site/PremiumFX";
import { PersonalLensLayer } from "@/components/site/PersonalPage";
import { AskApex } from "@/components/site/AskApex";

function NotFoundComponent() {
  return (
    <div className="relative min-h-[70vh]">
      <div className="container-page flex min-h-[70vh] flex-col items-center justify-center py-24 text-center">
        <div className="chip-blue mb-6">404 · Page not found</div>
        <h1 className="text-balance text-5xl font-semibold tracking-tight text-silver-bright md:text-7xl">
          We couldn't locate that page.
        </h1>
        <p className="mt-4 max-w-md text-pretty text-silver-dim">
          The page you're looking for may have moved, or the link could be
          slightly off. Let's get you somewhere useful.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-[0_0_30px_-8px_oklch(0.62_0.215_252_/_0.7)] transition-all hover:-translate-y-0.5"
          >
            Go home
          </Link>
          <Link
            to="/contact"
            className="inline-flex items-center justify-center rounded-full border border-white/10 px-6 py-3 text-sm font-medium text-silver-bright transition-all hover:bg-white/[0.04]"
          >
            Contact us
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: unknown; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="container-page flex min-h-[70vh] flex-col items-center justify-center py-24 text-center">
      <div className="chip-blue mb-6">Something went wrong</div>
      <h1 className="text-balance text-3xl font-semibold tracking-tight text-silver-bright md:text-5xl">
        This page didn't load
      </h1>
      <p className="mt-4 max-w-md text-pretty text-silver-dim">
        Something interrupted the request. Refresh to try again, or jump back
        to a known-good page.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button
          onClick={() => {
            router.invalidate();
            reset();
          }}
          className="inline-flex items-center justify-center rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground"
        >
          Try again
        </button>
        <a
          href="/"
          className="inline-flex items-center justify-center rounded-full border border-white/10 px-6 py-3 text-sm font-medium text-silver-bright"
        >
          Go home
        </a>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "theme-color", content: "#0a0d14" },
      { name: "google-site-verification", content: "5-Xq-9A0e_6ZHl-tTIfYFyOXMtEQzvBA_tVpMRMHtkg" },
      { title: "Apex Flow Solutions — AI-Powered Operations Platform for Organizations" },
      {
        name: "description",
        content:
          "Apex Flow Solutions is an AI-powered organizational operations platform for businesses, nonprofits, churches, municipalities, contractors, healthcare, education, and manufacturers — one intelligent system for daily operations.",
      },
      { name: "author", content: "Apex Flow Solutions LLC" },
      { property: "og:site_name", content: "Apex Flow Solutions" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:site", content: "@apexflowsolutions" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      {
        rel: "preconnect",
        href: "https://fonts.gstatic.com",
        crossOrigin: "anonymous",
      },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=Inter:wght@400;500;600;700&display=swap",
      },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Organization",
          name: "Apex Flow Solutions LLC",
          legalName: "Apex Flow Solutions LLC",
          url: "https://www.apexflowsolutions.org",
          email: "apex@apexflowsolutions.org",
          telephone: "+1-417-598-7587",
          description:
            "AI-powered organizational operations platform helping businesses, nonprofits, churches, municipalities, contractors, healthcare, education, and manufacturers run daily operations from one intelligent system.",
          address: {
            "@type": "PostalAddress",
            addressLocality: "Branson",
            addressRegion: "MO",
            addressCountry: "US",
          },
          areaServed: "US",
          knowsAbout: [
            "AI operations platform",
            "Business automation",
            "CRM",
            "AI receptionist",
            "Workflow automation",
            "Nonprofit operations",
            "Church management",
            "Healthcare operations",
            "Municipal operations",
            "Contractor management",
          ],
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: "Apex Flow Solutions",
          url: "https://www.apexflowsolutions.org",
          publisher: { "@type": "Organization", name: "Apex Flow Solutions LLC" },
        }),
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="dark">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <CosmicSky />
      <PremiumFX />
      <div className="relative z-10 flex min-h-dvh flex-col text-foreground">
        <SiteHeader />
        <AuthAwareBanner />
        <main className="flex-1">
          <PersonalLensLayer>
            <Outlet />
          </PersonalLensLayer>
        </main>
        <SiteFooter />
      </div>
      <AskApex />
    </QueryClientProvider>
  );
}
