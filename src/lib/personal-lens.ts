import { useRouterState } from "@tanstack/react-router";
import { useAuth } from "@/hooks/use-auth";
import { useRoles, getLastWorkspacePath } from "@/hooks/use-role";

/**
 * Personal lens ("subhook") — when someone is signed in, the public marketing
 * pages stop speaking to strangers. Every page hero is re-written for who is
 * reading it: a customer sees their own platform, a team member sees the work,
 * the owner sees the console.
 */

export type LensAudience = "customer" | "worker" | "owner";

export type LensLink = { label: string; to: string };

export type LensContent = {
  eyebrow: string;
  title: string;
  description: string;
  links: LensLink[];
};

const HIDDEN_PREFIXES = [
  "/portal",
  "/admin",
  "/employee",
  "/partner",
  "/auth",
  "/welcome",
  "/forgot-password",
  "/reset-password",
];

type Topic =
  | "home"
  | "capabilities"
  | "platform"
  | "how"
  | "pricing"
  | "proof"
  | "knowledge"
  | "build"
  | "contact"
  | "referrals"
  | "careers"
  | "about";

function topicFor(path: string): Topic {
  if (path === "/") return "home";
  if (path.startsWith("/capabilities") || path.startsWith("/services")) return "capabilities";
  if (path.startsWith("/platform") || path.startsWith("/ecosystem") || path.startsWith("/integrations"))
    return "platform";
  if (path.startsWith("/how-it-works") || path.startsWith("/process")) return "how";
  if (path.startsWith("/pricing") || path.startsWith("/compare")) return "pricing";
  if (path.startsWith("/proof") || path.startsWith("/case-studies") || path.startsWith("/testimonials"))
    return "proof";
  if (path.startsWith("/knowledge") || path.startsWith("/blog") || path.startsWith("/faq"))
    return "knowledge";
  if (path.startsWith("/build") || path.startsWith("/our-approach") || path.startsWith("/discovery"))
    return "build";
  if (path.startsWith("/contact") || path.startsWith("/consultation")) return "contact";
  if (path.startsWith("/referrals")) return "referrals";
  if (path.startsWith("/careers")) return "careers";
  return "about";
}

const CUSTOMER: Record<Topic, LensContent> = {
  home: {
    eyebrow: "Your platform",
    title: "Here's where your operation stands today.",
    description:
      "Jump straight into your workspace — projects in motion, messages waiting, and the next step on your roadmap.",
    links: [
      { label: "Open my workspace", to: "/portal" },
      { label: "My projects", to: "/portal/projects" },
      { label: "Messages", to: "/portal/messages" },
    ],
  },
  capabilities: {
    eyebrow: "Your capabilities",
    title: "The modules running inside your platform.",
    description:
      "These are the capabilities you own, plus the ones ready to switch on next. Nothing here is a pitch — it's your configuration.",
    links: [
      { label: "My active capabilities", to: "/portal" },
      { label: "Request a new module", to: "/portal/messages" },
      { label: "My roadmap", to: "/portal/discovery" },
    ],
  },
  platform: {
    eyebrow: "Your architecture",
    title: "How your systems are wired together.",
    description:
      "Your data, identity, and automation layer — including the tools you already use that Apex connects to.",
    links: [
      { label: "My integrations", to: "/portal/integrations" },
      { label: "My projects", to: "/portal/projects" },
    ],
  },
  how: {
    eyebrow: "Your rollout",
    title: "Where you are in the build.",
    description: "Discovery, build, launch, and optimization — tracked against your own milestones.",
    links: [
      { label: "My roadmap", to: "/portal/discovery" },
      { label: "Milestones & deliverables", to: "/portal/projects" },
    ],
  },
  pricing: {
    eyebrow: "Your account",
    title: "Your pricing, invoices, and agreements.",
    description: "Public pricing doesn't apply to you — this is what you're actually on.",
    links: [
      { label: "My invoices", to: "/portal/billing" },
      { label: "My agreements", to: "/portal/agreements" },
    ],
  },
  proof: {
    eyebrow: "Your results",
    title: "What your platform has produced.",
    description: "Your own deliverables and outcomes, not someone else's case study.",
    links: [
      { label: "My projects", to: "/portal/projects" },
      { label: "Share a testimonial", to: "/portal/messages" },
    ],
  },
  knowledge: {
    eyebrow: "Your library",
    title: "Documentation for the systems you run.",
    description: "Guides, walkthroughs, and answers tied to the capabilities you own.",
    links: [
      { label: "Open my workspace", to: "/portal" },
      { label: "Ask a question", to: "/portal/messages" },
    ],
  },
  build: {
    eyebrow: "Your roadmap",
    title: "Keep building on what you already have.",
    description: "Pick the next capability, and we scope it against your existing platform.",
    links: [
      { label: "Continue my Discovery", to: "/portal/discovery" },
      { label: "Message the team", to: "/portal/messages" },
    ],
  },
  contact: {
    eyebrow: "Your line to us",
    title: "You don't need a form — you have a thread.",
    description: "Messages from your workspace reach your team directly and stay attached to your account.",
    links: [
      { label: "Open messages", to: "/portal/messages" },
      { label: "My workspace", to: "/portal" },
    ],
  },
  referrals: {
    eyebrow: "Your referrals",
    title: "Know an organization that needs this?",
    description: "Send them our way personally — we'll take care of them the same way we take care of you.",
    links: [
      { label: "Refer an organization", to: "/referrals" },
      { label: "My workspace", to: "/portal" },
    ],
  },
  careers: {
    eyebrow: "Careers",
    title: "Hiring at Apex.",
    description: "If someone in your network fits, point them here — applications come straight to us.",
    links: [{ label: "My workspace", to: "/portal" }],
  },
  about: {
    eyebrow: "Your partner",
    title: "The team behind your platform.",
    description: "Who builds and maintains the systems your operation runs on.",
    links: [
      { label: "My workspace", to: "/portal" },
      { label: "Message the team", to: "/portal/messages" },
    ],
  },
};

const WORKER: Record<Topic, LensContent> = {
  home: {
    eyebrow: "Team workspace",
    title: "Your work for today.",
    description: "Assigned projects, open threads, and anything waiting on you.",
    links: [
      { label: "Team home", to: "/employee" },
      { label: "My projects", to: "/employee/projects" },
      { label: "Notifications", to: "/employee/notifications" },
    ],
  },
  capabilities: {
    eyebrow: "Delivery reference",
    title: "The modules you deliver for customers.",
    description:
      "Use this as the internal reference for what each capability includes when you scope or build it.",
    links: [
      { label: "Assigned projects", to: "/employee/projects" },
      { label: "Team home", to: "/employee" },
    ],
  },
  platform: {
    eyebrow: "Architecture",
    title: "How the platform fits together in delivery.",
    description: "Data, identity, and automation layers you'll be wiring for each organization.",
    links: [
      { label: "My projects", to: "/employee/projects" },
      { label: "Messages", to: "/employee/messages" },
    ],
  },
  how: {
    eyebrow: "Delivery process",
    title: "The stages you move work through.",
    description: "Discovery to launch — where your tasks sit in the customer's rollout.",
    links: [
      { label: "My projects", to: "/employee/projects" },
      { label: "Team home", to: "/employee" },
    ],
  },
  pricing: {
    eyebrow: "Commercial reference",
    title: "How engagements are priced.",
    description: "Reference only — final numbers and invoices are handled by the owner.",
    links: [{ label: "Team home", to: "/employee" }],
  },
  proof: {
    eyebrow: "Delivered work",
    title: "Work the team has shipped.",
    description: "Use these outcomes when writing updates or scoping similar builds.",
    links: [{ label: "My projects", to: "/employee/projects" }],
  },
  knowledge: {
    eyebrow: "Internal library",
    title: "Documentation you deliver against.",
    description: "Guides and answers to reuse in customer conversations.",
    links: [{ label: "Team home", to: "/employee" }],
  },
  build: {
    eyebrow: "Scoping",
    title: "How new work gets scoped.",
    description: "The intake path a new capability follows before it lands on your board.",
    links: [{ label: "My projects", to: "/employee/projects" }],
  },
  contact: {
    eyebrow: "Internal",
    title: "Talk to the team, not the form.",
    description: "Customer messages route through the workspace so nothing gets lost in an inbox.",
    links: [
      { label: "Messages", to: "/employee/messages" },
      { label: "Notifications", to: "/employee/notifications" },
    ],
  },
  referrals: {
    eyebrow: "Referrals",
    title: "Send an organization our way.",
    description: "Referrals you bring in are tracked back to you.",
    links: [{ label: "Team home", to: "/employee" }],
  },
  careers: {
    eyebrow: "Hiring",
    title: "Bring in people you'd want to work with.",
    description: "Applications land in the owner console for review.",
    links: [{ label: "Team home", to: "/employee" }],
  },
  about: {
    eyebrow: "Your team",
    title: "Who we are and how we operate.",
    description: "The standard your work is measured against.",
    links: [{ label: "Team home", to: "/employee" }],
  },
};

const OWNER: Record<Topic, LensContent> = {
  home: {
    eyebrow: "Owner console",
    title: "Run the platform from here.",
    description: "Leads, team, revenue, and prospects — everything you control in one place.",
    links: [
      { label: "Owner console", to: "/admin" },
      { label: "Leads", to: "/admin/leads" },
      { label: "Revenue", to: "/admin/revenue" },
    ],
  },
  capabilities: {
    eyebrow: "Catalog control",
    title: "The capability catalog you sell.",
    description: "Manage pricing signals, niches, and which modules you're actively pushing.",
    links: [
      { label: "Pricing requests", to: "/admin/pricing" },
      { label: "Niches", to: "/admin/niches" },
      { label: "Owner console", to: "/admin" },
    ],
  },
  platform: {
    eyebrow: "Platform control",
    title: "The architecture you operate.",
    description: "Settings, permissions, and integrations across every organization on the platform.",
    links: [
      { label: "Platform settings", to: "/admin/settings" },
      { label: "Permissions", to: "/admin/permissions" },
    ],
  },
  how: {
    eyebrow: "Delivery oversight",
    title: "Every engagement, stage by stage.",
    description: "Watch discovery, build, and launch across all active organizations.",
    links: [
      { label: "Organizations", to: "/admin/organizations" },
      { label: "Funnel analytics", to: "/admin/funnel" },
    ],
  },
  pricing: {
    eyebrow: "Revenue",
    title: "Pricing, invoices, and revenue.",
    description: "Set the numbers, send the bills, and track what's actually collected.",
    links: [
      { label: "Revenue tracker", to: "/admin/revenue" },
      { label: "Billing", to: "/admin/billing" },
      { label: "Pricing requests", to: "/admin/pricing" },
    ],
  },
  proof: {
    eyebrow: "Proof control",
    title: "Manage the proof you publish.",
    description: "Approve testimonials and case studies before they go live.",
    links: [
      { label: "Testimonials", to: "/admin/testimonials" },
      { label: "Case studies", to: "/admin/case-studies" },
    ],
  },
  knowledge: {
    eyebrow: "Content control",
    title: "The library you publish.",
    description: "Keep guides and answers current as capabilities change.",
    links: [{ label: "Owner console", to: "/admin" }],
  },
  build: {
    eyebrow: "Pipeline",
    title: "Everything in the pipeline right now.",
    description: "Discoveries, recommendations, and requests waiting on your decision.",
    links: [
      { label: "Leads", to: "/admin/leads" },
      { label: "Prospect finder", to: "/admin/prospects" },
      { label: "Funnel analytics", to: "/admin/funnel" },
    ],
  },
  contact: {
    eyebrow: "Inbound",
    title: "Every inbound message lands with you.",
    description: "Review, assign, and follow up without leaving the console.",
    links: [
      { label: "Leads", to: "/admin/leads" },
      { label: "Email tracking", to: "/admin/email-tracking" },
    ],
  },
  referrals: {
    eyebrow: "Referrals",
    title: "Referrals coming into the platform.",
    description: "See who sent them and where each one stands.",
    links: [{ label: "Leads", to: "/admin/leads" }],
  },
  careers: {
    eyebrow: "Hiring",
    title: "Applications and team growth.",
    description: "Review applications and set roles and designations.",
    links: [
      { label: "Workforce", to: "/admin/workforce" },
      { label: "Team roster", to: "/admin/team" },
      { label: "Designations", to: "/admin/designations" },
    ],
  },
  about: {
    eyebrow: "Your company",
    title: "The story you're telling the market.",
    description: "Keep positioning aligned with what the platform actually does today.",
    links: [{ label: "Owner console", to: "/admin" }],
  },
};

export function usePersonalLens(): (LensContent & { audience: LensAudience; workspace: string }) | null {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const { isAuthenticated, loading } = useAuth();
  const { isAdmin, isManager, isEmployee, workspaceHome, loading: rolesLoading } = useRoles();

  if (loading || rolesLoading || !isAuthenticated) return null;
  if (HIDDEN_PREFIXES.some((p) => path === p || path.startsWith(p + "/"))) return null;

  const audience: LensAudience = isAdmin
    ? "owner"
    : isManager || isEmployee
      ? "worker"
      : "customer";

  const table = audience === "owner" ? OWNER : audience === "worker" ? WORKER : CUSTOMER;
  const content = table[topicFor(path)];

  return {
    ...content,
    audience,
    workspace: getLastWorkspacePath(workspaceHome),
  };
}
