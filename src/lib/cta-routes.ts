// Central CTA route map. All sitewide CTA destinations must resolve through
// this module — never hardcode arbitrary URLs in callsites and never use the
// visible label of a button to decide where it goes.

import { useAuth } from "@/hooks/use-auth";
import { getLastWorkspacePath, useRoles, workspaceHomeFor } from "@/hooks/use-role";

export const CTA_ROUTES = {
  buildPlatform: "/contact",
  startDiscovery: "/contact",
  exploreCapabilities: "/capabilities",
  seeEcosystem: "/platform",
  platform: "/platform",
  howItWorks: "/how-it-works",
  pricing: "/pricing",
  knowledge: "/knowledge",
  proof: "/proof",
  contact: "/contact",
  referrals: "/referrals",
  auth: "/auth",
  workspace: "/portal",
  agreements: "/portal/agreements",
  billing: "/portal/billing",
  messages: "/portal/messages",
  documents: "/portal/projects", // documents live within projects in the portal
  roadmap: "/portal/discovery",
  discovery: "/portal/discovery",
  integrations: "/portal/integrations",
} as const;

export type CTAIntent =
  | keyof typeof CTA_ROUTES
  | "messageApex"
  | "uploadDocuments"
  | "viewAgreement"
  | "viewBilling"
  | "reviewRoadmap"
  | "openWorkspace";

export function resolveCTA(intent: CTAIntent, ctx: { authed: boolean; workspaceHome: string }): string {
  // When signed in, marketing "get started / build / open workspace" CTAs
  // should drop the user into THEIR workspace home (owner → /admin,
  // customer → /portal) instead of bouncing them back to the public
  // contact form or the customer portal by default.
  const workspaceIntents: CTAIntent[] = [
    "buildPlatform",
    "startDiscovery",
    "workspace",
    "openWorkspace",
  ];
  if (ctx.authed && workspaceIntents.includes(intent)) {
    if (intent === "openWorkspace") {
      return getLastWorkspacePath(ctx.workspaceHome) || ctx.workspaceHome;
    }
    return ctx.workspaceHome;
  }
  switch (intent) {
    case "messageApex":
      return ctx.authed ? CTA_ROUTES.messages : CTA_ROUTES.contact;
    case "uploadDocuments":
      return ctx.authed ? CTA_ROUTES.documents : CTA_ROUTES.auth;
    case "viewAgreement":
      return ctx.authed ? CTA_ROUTES.agreements : CTA_ROUTES.auth;
    case "viewBilling":
      return ctx.authed ? CTA_ROUTES.billing : CTA_ROUTES.auth;
    case "reviewRoadmap":
      return ctx.authed ? CTA_ROUTES.roadmap : CTA_ROUTES.auth;
    default:
      return CTA_ROUTES[intent as keyof typeof CTA_ROUTES];
  }
}


export function useCTARoute(intent: CTAIntent): string {
  const { isAuthenticated } = useAuth();
  const { workspaceHome } = useRoles();
  return resolveCTA(intent, { authed: isAuthenticated, workspaceHome: workspaceHome || workspaceHomeFor(null) });
}
