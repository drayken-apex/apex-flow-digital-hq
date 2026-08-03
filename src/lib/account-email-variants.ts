/**
 * Variants let the owner customize the password setup wording for clients vs
 * workers, and for each individual role, while everything still falls back to
 * the shared default wording field-by-field.
 */
export const ACCOUNT_EMAIL_VARIANTS = [
  { value: "default", label: "Default (everyone)", group: "Base" },
  { value: "worker", label: "All workers", group: "Account type" },
  { value: "client", label: "All clients", group: "Account type" },
  { value: "role:admin", label: "Administrator", group: "Role" },
  { value: "role:manager", label: "Manager", group: "Role" },
  { value: "role:employee", label: "Team member", group: "Role" },
  { value: "role:partner", label: "Partner", group: "Role" },
  { value: "role:customer", label: "Client role", group: "Role" },
] as const;

export type AccountEmailVariant = (typeof ACCOUNT_EMAIL_VARIANTS)[number]["value"];

const VALID = new Set(ACCOUNT_EMAIL_VARIANTS.map((v) => v.value as string));

export function isAccountEmailVariant(value: unknown): value is AccountEmailVariant {
  return typeof value === "string" && VALID.has(value);
}

/** Roles treated as client-side accounts; everything else is a worker. */
const CLIENT_ROLES = new Set(["customer"]);

export function accountTypeForRole(role: string): "worker" | "client" {
  return CLIENT_ROLES.has(role) ? "client" : "worker";
}

/**
 * Most specific first: the role override, then the account-type override, then
 * the shared default.
 */
export function variantChainForRole(role: string): AccountEmailVariant[] {
  const chain: AccountEmailVariant[] = [];
  const roleVariant = `role:${role}`;
  if (isAccountEmailVariant(roleVariant)) chain.push(roleVariant);
  chain.push(accountTypeForRole(role));
  chain.push("default");
  return chain;
}

/** The chain used when editing/previewing a specific variant. */
export function variantChainForVariant(variant: AccountEmailVariant): AccountEmailVariant[] {
  if (variant === "default") return ["default"];
  if (variant === "worker" || variant === "client") return [variant, "default"];
  const role = variant.slice("role:".length);
  return [variant, accountTypeForRole(role), "default"];
}

export function variantLabel(variant: string): string {
  return ACCOUNT_EMAIL_VARIANTS.find((v) => v.value === variant)?.label ?? variant;
}
