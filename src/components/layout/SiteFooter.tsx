import { Link, useRouterState } from "@tanstack/react-router";
import { useNavigate } from "@tanstack/react-router";
import { Logo } from "@/components/site/Logo";
import { MapPin, Phone, Mail, LogOut } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";

const APP_PREFIXES = ["/portal", "/admin", "/employee", "/partner"];

const cols: { title: string; links: { to: string; label: string; hash?: string }[] }[] = [
  {
    title: "Capabilities",
    links: [
      { to: "/capabilities", hash: "presence", label: "Digital Presence" },
      { to: "/capabilities", hash: "engagement", label: "Customer Engagement" },
      { to: "/capabilities", hash: "operations", label: "Operations Platform" },
      { to: "/capabilities", hash: "intelligence", label: "Business Intelligence" },
      { to: "/capabilities", hash: "engineering", label: "Engineering" },
      { to: "/capabilities", hash: "infrastructure", label: "Infrastructure" },
      { to: "/platform", label: "The Apex Platform" },
    ],
  },
  {
    title: "Company",
    links: [
      { to: "/about", label: "About" },
      { to: "/industries", label: "Industries" },
      { to: "/pricing", label: "Pricing" },
      { to: "/careers", label: "Careers" },
      { to: "/partners", label: "Partner Program" },
      { to: "/referrals", label: "Referral Program" },
      { to: "/contact", label: "Contact" },
    ],
  },
  {
    title: "Experience",
    links: [
      { to: "/experience/website-build", label: "Website Build" },
      { to: "/experience/ai-call", label: "AI Phone Call" },
      { to: "/experience/automation-flow", label: "Automation Flow" },
      { to: "/contact", label: "Build Your Platform" },
      { to: "/roi-calculator", label: "ROI Calculator" },
      { to: "/transformation", label: "Transformation" },
      { to: "/compare", label: "Apex vs Traditional" },
      { to: "/why-apex", label: "Why Apex" },
    ],
  },
  {
    title: "Resources",
    links: [
      { to: "/knowledge", label: "Knowledge Center" },
      { to: "/proof", label: "Proof" },
      { to: "/tools", label: "Tools" },
      { to: "/faq", label: "FAQ" },
      { to: "/contact", label: "Start Discovery" },
      { to: "/auth", label: "Portal Login" },
    ],
  },
  {
    title: "Legal",
    links: [
      { to: "/privacy", label: "Privacy Policy" },
      { to: "/terms", label: "Terms of Service" },
      { to: "/cookies", label: "Cookie Policy" },
      { to: "/accessibility", label: "Accessibility" },
    ],
  },
];

const APP_VERSION = "v1.1";

export function SiteFooter() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const isAppShell = APP_PREFIXES.some((p) => path === p || path.startsWith(p + "/"));

  const signOut = async () => {
    await supabase.auth.signOut();
    navigate({ to: "/" });
  };

  if (isAppShell) {
    return (
      <footer className="mt-16 border-t border-white/[0.06] bg-[oklch(0.06_0.006_252)]">
        <div className="container-page flex flex-col items-start justify-between gap-4 py-6 text-xs text-silver-dim md:flex-row md:items-center">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link to="/contact" className="hover:text-silver-bright">Support</Link>
            <Link to="/knowledge" className="hover:text-silver-bright">Documentation</Link>
            <span className="text-silver-dim">System Status</span>
            <Link to="/privacy" className="hover:text-silver-bright">Privacy</Link>
            <Link to="/terms" className="hover:text-silver-bright">Terms</Link>
            <span className="text-silver-dim/70">Apex Workspace · {APP_VERSION}</span>
          </div>
          {isAuthenticated && (
            <button
              type="button"
              onClick={signOut}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-xs font-medium text-silver-bright hover:bg-white/[0.04]"
            >
              <LogOut className="h-3.5 w-3.5" /> Sign Out
            </button>
          )}
        </div>
      </footer>
    );
  }

  return (
    <footer className="relative mt-32 overflow-hidden border-t border-white/[0.06] bg-[oklch(0.06_0.006_252)]">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 -top-px h-px"
        style={{
          background:
            "linear-gradient(90deg, transparent, oklch(0.62 0.215 252 / 0.55) 25%, oklch(0.96 0.004 250 / 0.7) 50%, oklch(0.55 0.19 292 / 0.5) 75%, transparent)",
        }}
      />
      {/* Monogram watermark — embossed into the base of the page */}
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-24 right-[-2rem] select-none font-display text-[16rem] font-semibold leading-none text-white/[0.018] md:text-[22rem]"
      >
        AF
      </div>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-64 opacity-70"
        style={{
          background:
            "radial-gradient(60% 100% at 50% 0%, oklch(0.62 0.215 252 / 0.10), transparent 72%)",
        }}
      />
      <div className="container-page relative py-16 md:py-20">
        <div className="mb-12 flex items-center gap-4">
          <span className="numeral">EST. BRANSON · MISSOURI</span>
          <span aria-hidden className="h-px flex-1 rule-ornament" />
          <span className="engraved hidden sm:inline">Colophon</span>
        </div>
        <div className="grid gap-12 lg:grid-cols-[1.2fr_3fr]">
          <div className="space-y-6">
            <Logo />
            <p className="max-w-sm text-sm leading-relaxed text-silver-dim">
              Apex Flow Solutions is a premium operational intelligence
              platform. We partner with organizations of every kind —
              businesses, nonprofits, churches, municipalities, healthcare,
              education, and manufacturers — to improve presence,
              communications, operations, and intelligence.
            </p>
            <ul className="space-y-2 text-sm text-silver-dim">
              <li className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 text-primary" />
                <span>Branson, Missouri · serving nationwide</span>
              </li>
              <li className="flex items-start gap-3">
                <Phone className="mt-0.5 h-4 w-4 text-primary" />
                <a href="tel:+14175987587" className="hover:text-silver-bright">
                  (417) 598-7587
                </a>
              </li>
              <li className="flex items-start gap-3">
                <Mail className="mt-0.5 h-4 w-4 text-primary" />
                <a href="mailto:apex@apexflowsolutions.org" className="hover:text-silver-bright">
                  apex@apexflowsolutions.org
                </a>
              </li>
            </ul>
          </div>

          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-5">
            {cols.map((col, ci) => (
              <div key={col.title}>
                <div className="mb-4 flex items-baseline gap-2">
                  <span className="numeral">{String(ci + 1).padStart(2, "0")}</span>
                  <span className="engraved text-silver">{col.title}</span>
                </div>
                <div
                  aria-hidden
                  className="mb-4 h-px w-full max-w-[7rem] bg-[linear-gradient(90deg,oklch(0.62_0.215_252_/_0.6),transparent)]"
                />
                <ul className="space-y-2.5">
                  {col.links.map((l) => (
                    <li key={`${col.title}-${l.label}`}>
                      <Link
                        to={l.to}
                        hash={l.hash}
                        className="group inline-flex items-center gap-2 text-sm text-silver-dim transition-colors hover:text-silver-bright"
                      >
                        <span
                          aria-hidden
                          className="h-px w-0 bg-primary/80 transition-all duration-300 group-hover:w-3"
                        />
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="my-12 rule-ornament" />

        <div className="flex flex-col items-start justify-between gap-4 text-xs text-silver-dim md:flex-row md:items-center">
          <p>
            © {new Date().getFullYear()} Apex Flow Solutions LLC. A Missouri
            Limited Liability Company · LC014751477. All rights reserved.
          </p>
          <p className="flex items-center gap-4">
            <span className="numeral">{APP_VERSION}</span>
            <span className="flex items-center gap-2">
              <span className="inline-block h-1.5 w-1.5 animate-pulse-glow rounded-full bg-primary" />
              Systems operational
            </span>
          </p>
        </div>
      </div>
    </footer>
  );
}
