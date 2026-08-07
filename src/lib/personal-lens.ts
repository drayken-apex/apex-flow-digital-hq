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

/* ------------------------------------------------------------------ *
 * Full-page lens — the body of every marketing page, rewritten for the
 * position of the person reading it. Not just the hero: the whole page.
 * ------------------------------------------------------------------ */

export type LensBlock = {
  index: string;
  title: string;
  body: string;
  points: string[];
  action?: LensLink;
};

export type LensBody = {
  /** One-line framing under the hero. */
  brief: string;
  blocks: LensBlock[];
};

function block(
  index: string,
  title: string,
  body: string,
  points: string[],
  action?: LensLink,
): LensBlock {
  return { index, title, body, points, action };
}

const CUSTOMER_BODY: Record<Topic, LensBody> = {
  home: {
    brief: "This page is your account, not a sales page.",
    blocks: [
      block("01", "What's live for you", "The capabilities currently running inside your platform, and who maintains them.", ["Active modules and their status", "Owners assigned to your account", "Anything paused awaiting your input"], { label: "Open my workspace", to: "/portal" }),
      block("02", "What needs you", "Approvals, questions, and documents waiting on your side before work continues.", ["Open messages from your team", "Agreements awaiting signature", "Invoices due"], { label: "Messages", to: "/portal/messages" }),
      block("03", "What's next", "The next capability on your roadmap and what it unlocks operationally.", ["Roadmap milestones", "Scoped-but-not-started work", "Requests you can raise anytime"], { label: "My roadmap", to: "/portal/discovery" }),
    ],
  },
  capabilities: {
    brief: "Your configuration — owned modules first, available modules second.",
    blocks: [
      block("01", "Modules you own", "Everything switched on for your organization right now.", ["Per-module status and coverage", "Where each one touches your operation", "Who to contact about changes"], { label: "My capabilities", to: "/portal" }),
      block("02", "Ready to switch on", "Modules that plug into what you already run with no re-platforming.", ["No duplicate data entry", "Reuses your existing identity layer", "Scoped against your current build"], { label: "Request a module", to: "/portal/messages" }),
      block("03", "How additions get scoped", "A short discovery pass, then a written scope before anything is built.", ["Discovery questions tied to your operation", "Written scope and timeline", "Your approval before build"], { label: "Continue discovery", to: "/portal/discovery" }),
    ],
  },
  platform: {
    brief: "The wiring diagram for your systems specifically.",
    blocks: [
      block("01", "Your data layer", "Where your records live and how they stay consistent across modules.", ["Single source of record", "Role-scoped access", "Audit trail on sensitive changes"], { label: "My integrations", to: "/portal/integrations" }),
      block("02", "Your integrations", "The outside tools your platform already talks to.", ["Connected services", "What syncs, and how often", "What to connect next"], { label: "Manage integrations", to: "/portal/integrations" }),
      block("03", "Your automation", "The runs that happen without anyone clicking anything.", ["Scheduled and triggered runs", "Where humans stay in the loop", "Failure handling and alerts"], { label: "My projects", to: "/portal/projects" }),
    ],
  },
  how: {
    brief: "Where your build actually is, stage by stage.",
    blocks: [
      block("01", "Discovery", "What we captured about your operation and where it's still open.", ["Answered vs. outstanding items", "Decisions already locked", "Anything blocked on you"], { label: "My discovery", to: "/portal/discovery" }),
      block("02", "Build", "Work in motion and what lands next.", ["Active tasks", "Upcoming deliverables", "Change requests"], { label: "My projects", to: "/portal/projects" }),
      block("03", "Launch and after", "Handover, training, and ongoing optimization.", ["Launch checklist", "Training material", "Optimization cadence"], { label: "Open my workspace", to: "/portal" }),
    ],
  },
  pricing: {
    brief: "Public pricing doesn't apply to you — this is your actual account.",
    blocks: [
      block("01", "Your terms", "The agreement your account operates under.", ["Signed agreements", "Scope covered", "Renewal timing"], { label: "My agreements", to: "/portal/agreements" }),
      block("02", "Your invoices", "Issued, paid, and outstanding.", ["Invoice history", "Amount due", "Payment method"], { label: "My invoices", to: "/portal/billing" }),
      block("03", "Changing scope", "How added work affects what you pay.", ["Scope change process", "Written estimate first", "No surprise line items"], { label: "Message the team", to: "/portal/messages" }),
    ],
  },
  proof: {
    brief: "Your own outcomes, not someone else's case study.",
    blocks: [
      block("01", "What's been delivered", "Shipped work against your account.", ["Completed deliverables", "Dates and owners", "Linked documentation"], { label: "My projects", to: "/portal/projects" }),
      block("02", "What changed operationally", "The measurable difference in day-to-day work.", ["Time recovered", "Steps removed", "Errors avoided"], { label: "Open my workspace", to: "/portal" }),
      block("03", "Share your result", "If it's working, say so — it helps organizations like yours.", ["Short written testimonial", "Optional named case study", "You approve every word"], { label: "Send a testimonial", to: "/portal/messages" }),
    ],
  },
  knowledge: {
    brief: "Documentation scoped to the systems you actually run.",
    blocks: [
      block("01", "Your guides", "How to operate the modules you own.", ["Step-by-step walkthroughs", "Admin vs. staff tasks", "Common fixes"], { label: "Open my workspace", to: "/portal" }),
      block("02", "Answers", "Questions we've already answered for your account.", ["Account-specific notes", "Policy and access questions", "Escalation path"], { label: "Ask a question", to: "/portal/messages" }),
      block("03", "Training your team", "Getting other people in your organization productive.", ["Role-based onboarding", "Access requests", "Refresher sessions"], { label: "My workspace", to: "/portal" }),
    ],
  },
  build: {
    brief: "Adding to a platform you already own is cheaper than starting over.",
    blocks: [
      block("01", "Pick the next capability", "Choose from what plugs into your current build.", ["Highest-leverage options first", "Effort and impact estimate", "No re-platforming"], { label: "Continue discovery", to: "/portal/discovery" }),
      block("02", "Get it scoped", "Written scope, timeline, and cost before build.", ["Discovery pass", "Written scope", "Your approval gate"], { label: "Message the team", to: "/portal/messages" }),
      block("03", "Watch it land", "Track the build in your workspace.", ["Milestones", "Deliverables", "Handover"], { label: "My projects", to: "/portal/projects" }),
    ],
  },
  contact: {
    brief: "You don't need a form — you have a thread attached to your account.",
    blocks: [
      block("01", "Message your team", "Goes directly to the people building your platform.", ["Attached to your account", "Full history retained", "No re-explaining context"], { label: "Open messages", to: "/portal/messages" }),
      block("02", "Urgent issues", "How to flag something that's blocking operations.", ["Mark the thread urgent", "Include what broke and when", "We respond same business day"], { label: "New message", to: "/portal/messages" }),
      block("03", "Everything in one place", "Your requests, decisions, and documents.", ["Threads", "Agreements", "Invoices"], { label: "My workspace", to: "/portal" }),
    ],
  },
  referrals: {
    brief: "Send an organization our way personally.",
    blocks: [
      block("01", "Who fits", "Organizations with the same operational pain you had.", ["Manual handoffs everywhere", "Data in five places", "No single system of record"], { label: "Refer an organization", to: "/referrals" }),
      block("02", "What happens next", "We handle them the way we handled you.", ["Discovery call first", "Written scope", "No pressure"], { label: "Refer someone", to: "/referrals" }),
      block("03", "Your account", "Nothing about referring changes your terms.", ["No obligation", "You stay in the loop if you want", "Thank-yous handled directly"], { label: "My workspace", to: "/portal" }),
    ],
  },
  careers: {
    brief: "If someone in your network fits, point them here.",
    blocks: [
      block("01", "Who we hire", "People who can own an operational problem end to end.", ["Delivery and build roles", "Operations and support", "Sales and partnerships"]),
      block("02", "How to refer", "Send them the page — applications route straight to us.", ["No internal process needed", "We follow up directly"], { label: "My workspace", to: "/portal" }),
      block("03", "Your account", "Hiring doesn't affect your delivery team.", ["Same owners on your account", "Continuity guaranteed"], { label: "Open my workspace", to: "/portal" }),
    ],
  },
  about: {
    brief: "The team accountable for the systems you run.",
    blocks: [
      block("01", "Who builds your platform", "Named people, not a ticket queue.", ["Assigned owners", "Escalation path", "Response expectations"], { label: "Message the team", to: "/portal/messages" }),
      block("02", "How we work", "Written scope, visible progress, no black boxes.", ["Everything documented", "Progress in your workspace", "You own your data"], { label: "My projects", to: "/portal/projects" }),
      block("03", "Long-term", "What ongoing looks like after launch.", ["Optimization cadence", "Roadmap reviews", "Support coverage"], { label: "My workspace", to: "/portal" }),
    ],
  },
};

const WORKER_BODY: Record<Topic, LensBody> = {
  home: {
    brief: "This page is your board, not the marketing site.",
    blocks: [
      block("01", "Waiting on you", "Tasks and threads where you're the blocker.", ["Assigned tasks due soon", "Unanswered customer threads", "Approvals you owe"], { label: "My projects", to: "/employee/projects" }),
      block("02", "Active accounts", "The organizations you're delivering for right now.", ["Current stage per account", "Open risks", "Next deliverable"], { label: "Team home", to: "/employee" }),
      block("03", "Signals", "What changed since you last logged in.", ["New assignments", "Status changes", "Mentions"], { label: "Notifications", to: "/employee/notifications" }),
    ],
  },
  capabilities: {
    brief: "Delivery reference: what each module includes when you build it.",
    blocks: [
      block("01", "Scope per module", "What's in and out of scope for each capability.", ["Included deliverables", "Common add-ons", "Known gotchas"], { label: "Assigned projects", to: "/employee/projects" }),
      block("02", "Build order", "The sequence that avoids rework.", ["Data layer first", "Identity and roles", "Automation last"], { label: "Team home", to: "/employee" }),
      block("03", "Handover", "What a customer needs before you call it done.", ["Documentation", "Training walkthrough", "Support path"], { label: "My projects", to: "/employee/projects" }),
    ],
  },
  platform: {
    brief: "How the architecture fits together when you're the one wiring it.",
    blocks: [
      block("01", "Data and records", "Modelling an organization without duplicating truth.", ["One record per entity", "Role-scoped reads", "Audit sensitive writes"], { label: "My projects", to: "/employee/projects" }),
      block("02", "Identity and access", "Roles, permissions, and who sees what.", ["Role tiers", "Permission keys", "Least privilege by default"], { label: "Team home", to: "/employee" }),
      block("03", "Automation", "Runs, triggers, and human checkpoints.", ["Trigger design", "Failure alerts", "Manual override"], { label: "Messages", to: "/employee/messages" }),
    ],
  },
  how: {
    brief: "The stages you move work through, and your job in each one.",
    blocks: [
      block("01", "Discovery", "Capture enough to scope without guessing.", ["Operational walkthrough", "Systems inventory", "Success criteria"], { label: "My projects", to: "/employee/projects" }),
      block("02", "Build", "Ship in reviewable increments.", ["Small deliverables", "Customer-visible progress", "Change control"], { label: "My projects", to: "/employee/projects" }),
      block("03", "Launch", "Handover without a cliff.", ["Checklist", "Training", "Post-launch window"], { label: "Team home", to: "/employee" }),
    ],
  },
  pricing: {
    brief: "Reference only — the owner sets final numbers.",
    blocks: [
      block("01", "How engagements are shaped", "Scope drives price, not hours guessed upfront.", ["Module-based scoping", "Written estimates", "Change requests priced separately"]),
      block("02", "What to say", "Answering a pricing question without committing.", ["Give ranges, never quotes", "Route to the owner", "Log the request"], { label: "Team home", to: "/employee" }),
      block("03", "Escalation", "Who signs off on commercial terms.", ["Owner approval required", "Nothing verbal", "Everything written"], { label: "Messages", to: "/employee/messages" }),
    ],
  },
  proof: {
    brief: "Shipped work you can reference in customer conversations.",
    blocks: [
      block("01", "Delivered outcomes", "What we've actually put into production.", ["Before/after operational change", "Timeline to value", "Modules involved"], { label: "My projects", to: "/employee/projects" }),
      block("02", "Reusable patterns", "Solutions worth repeating on the next account.", ["Proven build sequences", "Templates", "Pitfalls avoided"], { label: "Team home", to: "/employee" }),
      block("03", "Collecting proof", "Getting the testimonial while the win is fresh.", ["Ask right after launch", "Capture specifics", "Route to owner for publishing"], { label: "Messages", to: "/employee/messages" }),
    ],
  },
  knowledge: {
    brief: "Internal library — what you deliver against.",
    blocks: [
      block("01", "Playbooks", "Standard approaches per capability.", ["Setup steps", "QA checklist", "Handover pack"], { label: "Team home", to: "/employee" }),
      block("02", "Answers to reuse", "Wording that's already been approved.", ["Common objections", "Technical explanations", "Scope boundaries"], { label: "My projects", to: "/employee/projects" }),
      block("03", "Keeping it current", "Flagging documentation that's gone stale.", ["Note what changed", "Send to owner", "Don't fork the docs"], { label: "Messages", to: "/employee/messages" }),
    ],
  },
  build: {
    brief: "How new work reaches your board.",
    blocks: [
      block("01", "Intake", "Where requests come from.", ["Customer requests", "Owner-scoped work", "Discovery outputs"], { label: "My projects", to: "/employee/projects" }),
      block("02", "Scoping", "Turning a request into buildable tasks.", ["Break into deliverables", "Flag dependencies", "Estimate honestly"], { label: "Team home", to: "/employee" }),
      block("03", "Assignment", "When it becomes yours.", ["Owner assigns", "You confirm capacity", "Dates get set"], { label: "Notifications", to: "/employee/notifications" }),
    ],
  },
  contact: {
    brief: "Customer conversations route through the workspace, not an inbox.",
    blocks: [
      block("01", "Threads", "Everything attached to the account.", ["Full history", "No lost context", "Owner visibility"], { label: "Messages", to: "/employee/messages" }),
      block("02", "Response standards", "What good looks like.", ["Acknowledge same day", "State next step and date", "Never leave open questions"], { label: "Messages", to: "/employee/messages" }),
      block("03", "Escalation", "When to pull in the owner.", ["Commercial questions", "Scope disputes", "Anything at risk"], { label: "Team home", to: "/employee" }),
    ],
  },
  referrals: {
    brief: "Referrals you bring in are tracked like any other lead.",
    blocks: [
      block("01", "Who fits", "Organizations with manual, fragmented operations.", ["Multiple disconnected tools", "Manual handoffs", "No system of record"], { label: "Refer an organization", to: "/referrals" }),
      block("02", "How to log it", "Get it into the pipeline properly.", ["Submit through the referral page", "Note the relationship", "Owner takes first call"], { label: "Refer someone", to: "/referrals" }),
      block("03", "Follow-through", "Stay useful without owning the sale.", ["Warm intro", "Hand to owner", "Support discovery"], { label: "Team home", to: "/employee" }),
    ],
  },
  careers: {
    brief: "Hiring context for the team you work in.",
    blocks: [
      block("01", "Open shapes", "The roles the team is growing into.", ["Delivery", "Operations", "Sales"], { label: "Team home", to: "/employee" }),
      block("02", "Referring people", "The fastest hiring channel we have.", ["Send them the page", "Tell the owner", "Vouch honestly"], { label: "Messages", to: "/employee/messages" }),
      block("03", "Your own path", "Designations and progression.", ["Role tiers", "Responsibility scope", "Reviews"], { label: "Team home", to: "/employee" }),
    ],
  },
  about: {
    brief: "The company as you represent it.",
    blocks: [
      block("01", "What we actually do", "Say this, not more.", ["One operating system per organization", "Built, not templated", "We stay after launch"], { label: "Team home", to: "/employee" }),
      block("02", "How we work", "The standards you hold to.", ["Written scope", "Visible progress", "No black boxes"], { label: "My projects", to: "/employee/projects" }),
      block("03", "Boundaries", "What not to promise.", ["No dates without capacity", "No pricing without owner", "No scope by verbal"], { label: "Messages", to: "/employee/messages" }),
    ],
  },
};

const OWNER_BODY: Record<Topic, LensBody> = {
  home: {
    brief: "This page is the console. Every number here is a decision waiting.",
    blocks: [
      block("01", "Revenue and pipeline", "Money in, money expected, money stuck.", ["Revenue tracking", "Open invoices", "Pipeline value"], { label: "Revenue", to: "/admin/revenue" }),
      block("02", "Demand", "Leads, prospects, and inbound needing a decision.", ["New leads", "Prospect sweep results", "Pricing requests"], { label: "Leads", to: "/admin/leads" }),
      block("03", "Delivery load", "What the team is carrying right now.", ["Active projects", "Assignments and capacity", "At-risk accounts"], { label: "Projects", to: "/admin/projects" }),
      block("04", "Control", "Roles, permissions, and platform configuration.", ["Users and access", "Role permissions", "Platform settings"], { label: "Users & access", to: "/admin/users" }),
    ],
  },
  capabilities: {
    brief: "Your catalog — what you sell and what it costs you to deliver.",
    blocks: [
      block("01", "Catalog", "Edit what's offered and how it's described.", ["Module list", "Positioning per module", "Publish state"], { label: "Capabilities", to: "/admin/capabilities" }),
      block("02", "Pricing signal", "What each capability shows publicly.", ["Price ranges", "Request-a-quote routing", "Pricing requests"], { label: "Pricing requests", to: "/admin/pricing-requests" }),
      block("03", "Delivery reality", "Which modules actually get built and by whom.", ["Attach rate per module", "Delivery effort", "Team coverage"], { label: "Projects", to: "/admin/projects" }),
    ],
  },
  platform: {
    brief: "The system you own, end to end.",
    blocks: [
      block("01", "Configuration", "Settings that change platform behavior.", ["Platform settings", "Automations", "Integrations"], { label: "Automations", to: "/admin/automations" }),
      block("02", "Access control", "Who can reach what.", ["Role permissions", "Designations", "Owner-only sections"], { label: "Permissions", to: "/admin/permissions" }),
      block("03", "Instrumentation", "How you know it's working.", ["Funnel analytics", "Email tracking", "Audit trail"], { label: "Funnel analytics", to: "/admin/funnel" }),
    ],
  },
  how: {
    brief: "Your delivery machine, stage by stage, with the bottlenecks visible.",
    blocks: [
      block("01", "Discovery throughput", "How fast requests become scoped work.", ["Open discoveries", "Stalled intake", "Conversion to project"], { label: "Discovery", to: "/admin/discovery" }),
      block("02", "Build throughput", "What's moving and what's stuck.", ["Active projects", "Roadmaps", "Blocked deliverables"], { label: "Roadmaps", to: "/admin/roadmaps" }),
      block("03", "Launch and retention", "What happens after go-live.", ["Handover completion", "Ongoing scope", "Renewal risk"], { label: "Organizations", to: "/admin/organizations" }),
    ],
  },
  pricing: {
    brief: "Commercial control: what you charge, what you've billed, what's owed.",
    blocks: [
      block("01", "Offers", "Public pricing signal and quote routing.", ["Displayed ranges", "Quote requests", "Response time"], { label: "Pricing requests", to: "/admin/pricing-requests" }),
      block("02", "Billing", "Invoices, custom amounts, and payment links.", ["Draft an invoice", "Custom amount", "Square checkout link"], { label: "Billing", to: "/admin/billing" }),
      block("03", "Revenue", "What actually landed.", ["Collected revenue", "Outstanding", "Trend"], { label: "Revenue", to: "/admin/revenue" }),
    ],
  },
  proof: {
    brief: "Your credibility assets — and what's still unpublished.",
    blocks: [
      block("01", "Testimonials", "Approve, publish, or hold.", ["Pending approval", "Published", "Rejected"], { label: "Testimonials", to: "/admin/testimonials" }),
      block("02", "Case studies", "Long-form proof per account.", ["Drafts", "Published", "Missing metrics"], { label: "Case studies", to: "/admin/case-studies" }),
      block("03", "Sourcing more", "Where the next proof comes from.", ["Recently launched accounts", "High-satisfaction customers", "Ask cadence"], { label: "Organizations", to: "/admin/organizations" }),
    ],
  },
  knowledge: {
    brief: "The library you publish and control.",
    blocks: [
      block("01", "Published content", "What's live and current.", ["Guides", "FAQ", "Blog"], { label: "Owner console", to: "/admin" }),
      block("02", "Email wording", "What customers and workers actually receive.", ["Password setup wording", "Per-role overrides", "Test sends"], { label: "Email wording", to: "/admin/emails" }),
      block("03", "Engagement", "Whether anyone reads it.", ["Opens and clicks", "Delivery failures", "Follow-up automation"], { label: "Email tracking", to: "/admin/email-tracking" }),
    ],
  },
  build: {
    brief: "Everything in the pipeline right now, ranked by what it's worth.",
    blocks: [
      block("01", "Inbound", "Leads and requests waiting on you.", ["New leads", "Follow-up due", "Unassigned"], { label: "Leads", to: "/admin/leads" }),
      block("02", "Outbound", "Prospects found and how likely they close.", ["Sweep results", "Likelihood scores", "Call outcomes"], { label: "Prospect finder", to: "/admin/prospects" }),
      block("03", "Conversion", "Where deals die.", ["Funnel stages", "Drop-off points", "Cycle time"], { label: "Funnel analytics", to: "/admin/funnel" }),
    ],
  },
  contact: {
    brief: "Every inbound message and lead lands with you.",
    blocks: [
      block("01", "Inbound queue", "Nothing sits unanswered.", ["New messages", "Unassigned leads", "Overdue follow-up"], { label: "Leads", to: "/admin/leads" }),
      block("02", "Routing", "Who handles what.", ["Assignment rules", "Team roster", "Escalation"], { label: "Team roster", to: "/admin/team" }),
      block("03", "Deliverability", "Your email actually arriving.", ["Verified sender", "Open and click rates", "Bounces"], { label: "Email tracking", to: "/admin/email-tracking" }),
    ],
  },
  referrals: {
    brief: "Referral flow into the pipeline.",
    blocks: [
      block("01", "Incoming referrals", "Who sent them and where they stand.", ["Source attribution", "Stage", "Value"], { label: "Leads", to: "/admin/leads" }),
      block("02", "Referrer relationships", "The people sending you work.", ["Customer referrers", "Team referrers", "Partners"], { label: "Organizations", to: "/admin/organizations" }),
      block("03", "Conversion", "Whether referrals close better.", ["Referral vs. cold close rate", "Cycle time", "Value per source"], { label: "Funnel analytics", to: "/admin/funnel" }),
    ],
  },
  careers: {
    brief: "Hiring, roles, and designations under your control.",
    blocks: [
      block("01", "Applications", "Who's asking to join.", ["Inbound applications", "Referred candidates", "Status"], { label: "Workforce", to: "/admin/workforce" }),
      block("02", "Roster", "Who you already have and what they cover.", ["Team members", "Positions", "Account coverage"], { label: "Team roster", to: "/admin/team" }),
      block("03", "Structure", "Titles, tiers, and reporting.", ["Designations", "Role permissions", "Owner-only scope"], { label: "Designations", to: "/admin/designations" }),
    ],
  },
  about: {
    brief: "The story you're telling the market — keep it true to the build.",
    blocks: [
      block("01", "Positioning", "What the site claims.", ["Homepage narrative", "Capability descriptions", "Proof sections"], { label: "Owner console", to: "/admin" }),
      block("02", "Reality check", "Whether delivery matches the claim.", ["Active capabilities", "Delivered outcomes", "Support load"], { label: "Projects", to: "/admin/projects" }),
      block("03", "What's next", "Initiatives you're tracking.", ["Roadmap items", "Coming soon", "Owner notes"], { label: "Initiatives", to: "/admin/initiatives" }),
    ],
  },
};

/** Full-page body content for the signed-in reader, or null for visitors. */
export function usePersonalLensBody(): (LensBody & { audience: LensAudience; topic: Topic }) | null {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const lens = usePersonalLens();
  if (!lens) return null;
  const topic = topicFor(path);
  const table =
    lens.audience === "owner" ? OWNER_BODY : lens.audience === "worker" ? WORKER_BODY : CUSTOMER_BODY;
  return { ...table[topic], audience: lens.audience, topic };
}
