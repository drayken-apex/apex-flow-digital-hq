import { Link } from "@tanstack/react-router";
import { Logo } from "@/components/site/Logo";
import { MapPin, Phone, Mail } from "lucide-react";

const cols: { title: string; links: { to: string; label: string }[] }[] = [
  {
    title: "Services",
    links: [
      { to: "/services/ai-communication", label: "AI Customer Communication" },
      { to: "/services/ai-phone", label: "AI Phone Automation" },
      { to: "/services/website-development", label: "Website Development" },
      { to: "/services/business-automation", label: "Business Automation" },
      { to: "/services/crm-workflows", label: "CRM & Workflows" },
      { to: "/services/scheduling", label: "Scheduling Systems" },
      { to: "/services/digital-growth", label: "Digital Growth" },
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
      { to: "/referral", label: "Referral Program" },
      { to: "/contact", label: "Contact" },
    ],
  },
  {
    title: "Experience",
    links: [
      { to: "/experience/website-build", label: "Website Build" },
      { to: "/experience/ai-call", label: "AI Phone Call" },
      { to: "/experience/automation-flow", label: "Automation Flow" },
      { to: "/build", label: "Build Your Solution" },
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
      { to: "/consultation", label: "Start Discovery" },
      { to: "/login", label: "Portal Login" },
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

export function SiteFooter() {
  return (
    <footer className="relative mt-32 border-t border-white/[0.06] bg-[oklch(0.06_0.006_252)]">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 -top-px h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent"
      />
      <div className="container-page py-16 md:py-20">
        <div className="grid gap-12 lg:grid-cols-[1.2fr_3fr]">
          <div className="space-y-6">
            <Logo />
            <p className="max-w-sm text-sm leading-relaxed text-silver-dim">
              Apex Flow Solutions is a premium intelligent business platform.
              We partner with organizations of every size — businesses,
              nonprofits, schools, churches, healthcare, and community
              organizations — to improve presence, communications,
              operations, and intelligence.
            </p>
            <ul className="space-y-2 text-sm text-silver-dim">
              <li className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 text-primary" />
                <span>Branson, Missouri · serving nationwide</span>
              </li>
              <li className="flex items-start gap-3">
                <Phone className="mt-0.5 h-4 w-4 text-primary" />
                <a
                  href="tel:+14175987587"
                  className="hover:text-silver-bright"
                >
                  (417) 598-7587
                </a>
              </li>
              <li className="flex items-start gap-3">
                <Mail className="mt-0.5 h-4 w-4 text-primary" />
                <a
                  href="mailto:apex@apexflowsolutions.org"
                  className="hover:text-silver-bright"
                >
                  apex@apexflowsolutions.org
                </a>
              </li>
            </ul>
          </div>

          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-5">
            {cols.map((col) => (
              <div key={col.title}>
                <div className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-silver-bright">
                  {col.title}
                </div>
                <ul className="space-y-2.5">
                  {col.links.map((l) => (
                    <li key={l.to}>
                      <Link
                        to={l.to}
                        className="text-sm text-silver-dim transition-colors hover:text-silver-bright"
                      >
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="my-12 hairline" />

        <div className="flex flex-col items-start justify-between gap-4 text-xs text-silver-dim md:flex-row md:items-center">
          <p>
            © {new Date().getFullYear()} Apex Flow Solutions LLC. A Missouri
            Limited Liability Company · LC014751477. All rights reserved.
          </p>
          <p className="flex items-center gap-2">
            <span className="inline-block h-1.5 w-1.5 animate-pulse-glow rounded-full bg-primary" />
            Systems operational
          </p>
        </div>
      </div>
    </footer>
  );
}
