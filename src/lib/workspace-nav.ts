// Single source of truth for role-aware workspace navigation.
// Each item declares who may see it; the sidebar filters by role + permission.
import {
  Activity,
  Bell,
  Bot,
  Brain,
  Megaphone,
  Building2,
  Code2,
  Compass,
  DollarSign,
  FileSignature,
  FileText,
  Flag,
  FolderKanban,
  Gauge,
  Inbox,
  KeyRound,
  LayoutDashboard,
  Mail,
  MailCheck,
  Map,
  Route as RouteIcon,
  MessageSquare,
  Network,
  Plug,
  Quote,
  Receipt,
  Rocket,
  ScrollText,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Users,
  Zap,
  type LucideIcon,
} from "lucide-react";

export type NavAudience = "staff" | "owner" | "employee" | "customer";

export type NavItem = {
  to: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
  /** Who may see this link. */
  audience: NavAudience;
  /** Optional permission key required for non-owner staff. */
  permission?: string;
};

export type NavGroup = {
  label: string;
  items: NavItem[];
};

/** Owner / admin / manager console. */
export const ADMIN_NAV_GROUPS: NavGroup[] = [
  {
    label: "Overview",
    items: [
      { to: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true, audience: "staff" },
      { to: "/admin/executive", label: "Executive", icon: Gauge, audience: "staff", permission: "section.executive" },
      { to: "/admin/agents", label: "Agents", icon: Bot, audience: "owner" },
      { to: "/apex-ai", label: "Apex AI", icon: Bot, audience: "staff" },
      { to: "/admin/yui-developer", label: "Yui Developer", icon: Code2, audience: "owner" },
      { to: "/admin/funnel", label: "Funnel Analytics", icon: TrendingUp, audience: "owner" },
      { to: "/admin/revenue", label: "Revenue", icon: DollarSign, audience: "owner" },
    ],
  },
  {
    label: "Pipeline",
    items: [
      { to: "/admin/leads", label: "Leads", icon: Inbox, audience: "staff", permission: "section.leads" },
      { to: "/admin/prospects", label: "Prospect Finder", icon: Search, audience: "owner" },
      { to: "/admin/prospect-autopilot", label: "Prospect Autopilot", icon: Bot, audience: "owner" },
      { to: "/admin/workflows", label: "Signal Workflows", icon: RouteIcon, audience: "owner" },
      { to: "/admin/questions", label: "Website AI Questions", icon: Sparkles, audience: "owner" },
      { to: "/admin/niches", label: "Niches", icon: Target, audience: "owner" },
      {
        to: "/admin/pricing-requests",
        label: "Pricing Requests",
        icon: DollarSign,
        audience: "staff",
        permission: "section.pricing_requests",
      },
    ],
  },
  {
    label: "Delivery",
    items: [
      {
        to: "/admin/organizations",
        label: "Organizations",
        icon: Building2,
        audience: "staff",
        permission: "section.organizations",
      },
      { to: "/admin/projects", label: "Projects", icon: FolderKanban, audience: "staff", permission: "section.projects" },
      { to: "/admin/discovery", label: "Discovery", icon: Compass, audience: "staff", permission: "section.discovery" },
      { to: "/admin/roadmaps", label: "Roadmaps", icon: Map, audience: "staff", permission: "section.roadmaps" },
      {
        to: "/admin/capabilities",
        label: "Capabilities",
        icon: Sparkles,
        audience: "staff",
        permission: "section.capabilities",
      },
    ],
  },
  {
    label: "Revenue operations",
    items: [
      {
        to: "/admin/agreements",
        label: "Agreements",
        icon: FileSignature,
        audience: "staff",
        permission: "section.agreements",
      },
      { to: "/admin/billing", label: "Billing", icon: Receipt, audience: "staff", permission: "section.billing" },
    ],
  },
  {
    label: "Automation",
    items: [
      { to: "/admin/automations", label: "Automations", icon: Zap, audience: "staff", permission: "section.automations" },
      {
        to: "/admin/automation-runs",
        label: "Automation Runs",
        icon: Activity,
        audience: "staff",
        permission: "section.automations",
      },
      {
        to: "/admin/integrations",
        label: "Integrations",
        icon: Plug,
        audience: "staff",
        permission: "section.integrations",
      },
      {
        to: "/admin/integration-logs",
        label: "Integration Logs",
        icon: ScrollText,
        audience: "staff",
        permission: "section.integrations",
      },
    ],
  },
  {
    label: "Communication",
    items: [
      { to: "/admin/messages", label: "Messages", icon: MessageSquare, audience: "staff", permission: "section.messages" },
      {
        to: "/admin/notifications",
        label: "Notifications",
        icon: Bell,
        audience: "staff",
        permission: "section.notifications",
      },
      { to: "/admin/emails", label: "Email Wording", icon: Mail, audience: "owner" },
      { to: "/admin/accounts", label: "Email Accounts", icon: Mail, audience: "owner" },
      { to: "/admin/email-tracking", label: "Email Tracking", icon: MailCheck, audience: "owner" },
    ],
  },
  {
    label: "People",
    items: [
      { to: "/admin/workforce", label: "Workforce", icon: Users, audience: "staff", permission: "section.workforce" },
      { to: "/admin/team", label: "Team Roster", icon: Users, audience: "owner" },
      { to: "/admin/users", label: "Users & Access", icon: Users, audience: "owner" },
      { to: "/admin/permissions", label: "Permissions", icon: KeyRound, audience: "owner" },
      { to: "/admin/designations", label: "Org Designations", icon: Network, audience: "owner" },
    ],
  },
  {
    label: "Marketing",
    items: [
      { to: "/admin/testimonials", label: "Testimonials", icon: Quote, audience: "staff", permission: "section.content" },
      { to: "/admin/case-studies", label: "Case Studies", icon: FileText, audience: "staff", permission: "section.content" },
    ],
  },
  {
    label: "Platform",
    items: [
      { to: "/admin/security-checklist", label: "Security", icon: Shield, audience: "staff", permission: "section.security" },
      { to: "/admin/launch-readiness", label: "Launch", icon: Rocket, audience: "staff", permission: "section.security" },
      { to: "/admin/updates", label: "Site Updates", icon: Megaphone, audience: "owner" },
      { to: "/admin/update-approvals", label: "Update Approvals", icon: ShieldCheck, audience: "owner" },
      { to: "/admin/ai-core", label: "Apex AI Core", icon: Brain, audience: "owner" },
      { to: "/admin/ai-access", label: "Apex AI Access", icon: Bot, audience: "owner" },
      { to: "/admin/coming-soon", label: "Coming Soon", icon: Sparkles, audience: "owner" },
      { to: "/admin/feature-flags", label: "Feature Flags", icon: Flag, audience: "owner" },
      { to: "/admin/audit-logs", label: "Audit Logs", icon: ScrollText, audience: "owner" },
      { to: "/admin/system-health", label: "System Health", icon: Activity, audience: "owner" },
      { to: "/admin/platform-settings", label: "Platform Settings", icon: Settings, audience: "owner" },
    ],
  },
];

/** Team member (employee) workspace. */
export const EMPLOYEE_NAV_GROUPS: NavGroup[] = [
  {
    label: "My work",
    items: [
      { to: "/employee", label: "Team Home", icon: LayoutDashboard, exact: true, audience: "employee" },
      { to: "/employee/projects", label: "Projects", icon: FolderKanban, audience: "employee" },
      { to: "/apex-ai", label: "Apex AI", icon: Bot, audience: "employee" },
    ],
  },
  {
    label: "Updates",
    items: [
      { to: "/employee/messages", label: "Messages", icon: MessageSquare, audience: "employee" },
      { to: "/employee/notifications", label: "Notifications", icon: Bell, audience: "employee" },
    ],
  },
];

/** Customer organization workspace. */
export const PORTAL_NAV_GROUPS: NavGroup[] = [
  {
    label: "Workspace",
    items: [
      { to: "/portal", label: "Overview", icon: LayoutDashboard, exact: true, audience: "customer" },
      { to: "/portal/projects", label: "Projects", icon: FolderKanban, audience: "customer" },
      { to: "/apex-ai", label: "Apex AI", icon: Bot, audience: "customer" },
      { to: "/portal/discovery", label: "Discovery", icon: Compass, audience: "customer" },
      { to: "/portal/capabilities", label: "Capabilities", icon: Sparkles, audience: "customer" },
      { to: "/portal/integrations", label: "Integrations", icon: Plug, audience: "customer" },
    ],
  },
  {
    label: "Account",
    items: [
      { to: "/portal/agreements", label: "Agreements", icon: FileSignature, audience: "customer" },
      { to: "/portal/billing", label: "Billing", icon: Receipt, audience: "customer" },
    ],
  },
  {
    label: "Updates",
    items: [
      { to: "/portal/messages", label: "Messages", icon: MessageSquare, audience: "customer" },
      { to: "/portal/notifications", label: "Notifications", icon: Bell, audience: "customer" },
    ],
  },
];

export function filterNavGroups(
  groups: NavGroup[],
  opts: { isOwner: boolean; can: (key: string) => boolean },
): NavGroup[] {
  return groups
    .map((g) => ({
      ...g,
      items: g.items.filter((item) => {
        if (item.audience === "owner" && !opts.isOwner) return false;
        if (item.permission && !opts.isOwner && !opts.can(item.permission)) return false;
        return true;
      }),
    }))
    .filter((g) => g.items.length > 0);
}
