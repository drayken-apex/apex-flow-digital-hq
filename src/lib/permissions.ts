// Permission catalog shared by the Owner permissions panel and every guard.
// Keys must match public.role_permissions.permission_key.

export type PermissionCategory = "section" | "action";

export type PermissionDef = {
  key: string;
  label: string;
  description: string;
  category: PermissionCategory;
};

export const SECTION_PERMISSIONS: PermissionDef[] = [
  { key: "section.executive", label: "Executive", description: "Executive KPI overview", category: "section" },
  { key: "section.leads", label: "Leads", description: "Inbound submissions and lead pipeline", category: "section" },
  { key: "section.organizations", label: "Organizations", description: "Organization records and members", category: "section" },
  { key: "section.projects", label: "Projects", description: "Project delivery records", category: "section" },
  { key: "section.discovery", label: "Discovery", description: "Discovery sessions and findings", category: "section" },
  { key: "section.roadmaps", label: "Roadmaps", description: "Roadmaps and roadmap items", category: "section" },
  { key: "section.capabilities", label: "Capabilities", description: "Capability catalog and pricing", category: "section" },
  { key: "section.pricing_requests", label: "Pricing Requests", description: "Pricing access requests", category: "section" },
  { key: "section.agreements", label: "Agreements", description: "Agreements and signatures", category: "section" },
  { key: "section.billing", label: "Billing", description: "Invoices, payments and subscriptions", category: "section" },
  { key: "section.automations", label: "Automations", description: "Automation rules and runs", category: "section" },
  { key: "section.integrations", label: "Integrations", description: "Connected systems and sync logs", category: "section" },
  { key: "section.messages", label: "Messages", description: "Conversations with organizations", category: "section" },
  { key: "section.workforce", label: "Workforce", description: "Job applications and team", category: "section" },
  { key: "section.notifications", label: "Notifications", description: "Platform notifications", category: "section" },
  { key: "section.content", label: "Content", description: "Testimonials and case studies", category: "section" },
  { key: "section.security", label: "Security", description: "Security checklist and launch readiness", category: "section" },
];

export const ACTION_PERMISSIONS: PermissionDef[] = [
  { key: "action.convert_lead", label: "Convert leads", description: "Turn a lead into an organization", category: "action" },
  { key: "action.manage_billing", label: "Manage billing", description: "Create or change invoices and payments", category: "action" },
  { key: "action.manage_agreements", label: "Manage agreements", description: "Create, send and void agreements", category: "action" },
  { key: "action.manage_automations", label: "Manage automations", description: "Create, edit and retry automations", category: "action" },
  { key: "action.manage_integrations", label: "Manage integrations", description: "Connect or disconnect external systems", category: "action" },
  { key: "action.manage_workforce", label: "Manage workforce", description: "Review and decide job applications", category: "action" },
  { key: "action.publish_content", label: "Publish content", description: "Publish testimonials and case studies", category: "action" },
  { key: "action.send_messages", label: "Send messages", description: "Reply in organization conversations", category: "action" },
  { key: "action.delete_records", label: "Delete records", description: "Permanently delete platform records", category: "action" },
  { key: "action.export_data", label: "Export data", description: "Download platform data exports", category: "action" },
];

export const ALL_PERMISSIONS: PermissionDef[] = [...SECTION_PERMISSIONS, ...ACTION_PERMISSIONS];

export const PERMISSION_BY_KEY: Record<string, PermissionDef> = Object.fromEntries(
  ALL_PERMISSIONS.map((p) => [p.key, p]),
);

// Roles the owner can configure. platform_owner is intentionally absent: the
// owner always has every permission and cannot lock themselves out.
export const CONFIGURABLE_ROLES = ["admin", "manager", "employee", "partner", "customer"] as const;
export type ConfigurableRole = (typeof CONFIGURABLE_ROLES)[number];

export const ROLE_COLUMN_LABEL: Record<ConfigurableRole, string> = {
  admin: "Administrator",
  manager: "Manager",
  employee: "Team Member",
  partner: "Partner",
  customer: "Organization Owner",
};

/** Maps an admin nav destination to the section permission that unlocks it. */
export const NAV_PERMISSION: Record<string, string> = {
  "/admin/executive": "section.executive",
  "/admin/leads": "section.leads",
  "/admin/organizations": "section.organizations",
  "/admin/projects": "section.projects",
  "/admin/discovery": "section.discovery",
  "/admin/roadmaps": "section.roadmaps",
  "/admin/capabilities": "section.capabilities",
  "/admin/pricing-requests": "section.pricing_requests",
  "/admin/agreements": "section.agreements",
  "/admin/billing": "section.billing",
  "/admin/automations": "section.automations",
  "/admin/automation-runs": "section.automations",
  "/admin/integrations": "section.integrations",
  "/admin/integration-logs": "section.integrations",
  "/admin/messages": "section.messages",
  "/admin/workforce": "section.workforce",
  "/admin/notifications": "section.notifications",
  "/admin/testimonials": "section.content",
  "/admin/case-studies": "section.content",
  "/admin/security-checklist": "section.security",
  "/admin/launch-readiness": "section.security",
};
