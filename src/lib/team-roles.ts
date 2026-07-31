export type PlatformRole = "customer" | "employee" | "manager" | "admin";

export const PLATFORM_ROLES: { value: PlatformRole; label: string; description: string }[] = [
  {
    value: "customer",
    label: "Client / organization contact",
    description: "Sees only their own organization workspace — projects, documents, invoices, messages.",
  },
  {
    value: "employee",
    label: "Team member",
    description: "Internal access to work assigned to them. No billing, security, or permission controls.",
  },
  {
    value: "manager",
    label: "Manager",
    description: "Operations console access — leads, organizations, projects, applications. No billing or security.",
  },
  {
    value: "admin",
    label: "Administrator",
    description: "Full owner console access except owner-only permission and platform settings.",
  },
];

/** Job titles offered when signing someone up. */
export const POSITIONS: { group: string; titles: string[] }[] = [
  {
    group: "Executive",
    titles: ["Chief Executive Officer (CEO)", "Chief Operating Officer (COO)", "Chief Financial Officer (CFO)", "Chief Technology Officer (CTO)", "Chief Revenue Officer (CRO)", "Vice President"],
  },
  {
    group: "Leadership",
    titles: ["Director of Operations", "Operations Manager", "Project Manager", "Account Manager", "Sales Manager", "Office Manager", "Team Lead"],
  },
  {
    group: "Staff",
    titles: ["Team Member", "Operations Specialist", "Automation Specialist", "Implementation Specialist", "Support Specialist", "Bookkeeper / Accounting", "Administrative Assistant", "Technician", "Field Crew"],
  },
  {
    group: "Client side",
    titles: ["Owner", "Primary Contact", "Billing Contact", "Board Member", "Executive Director", "Other"],
  },
];

export const ALL_POSITIONS = POSITIONS.flatMap((g) => g.titles);
