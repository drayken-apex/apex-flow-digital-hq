// Normalized identity for Apex Core / Yui Builder authorization.
//
// The rest of Builder never asks "which login system is this?" — it asks this
// module for a normalized identity and trusts nothing the browser claims.
//
// Two credentials can prove who you are:
//   1. apex_session  — the access token of your existing Apex login. Apex Core
//                      hands it to AuthProvider, which validates it against the
//                      configured issuer and returns the real user id.
//   2. bootstrap_token — the emergency, server-configured owner credential kept
//                      for recovery when the session path is unavailable.
//
// The role is then resolved from authoritative data (public.user_roles), not
// from anything the console sent and not from email text when real roles exist.
// The configured owner email is only a last-resort fallback for the case where
// the role table cannot be reached, and the identity says so honestly.

import { query, one } from "../db.js";
import { env } from "../env.js";
import { BOOTSTRAP_OWNER_ID } from "../auth/owner-constants.js";

export type AuthSource = "apex_session" | "bootstrap_token" | "ysai_oidc" | "owner_vault";

/** Roles that may take owner-level Builder decisions. */
const OWNER_ROLES = ["platform_owner"] as const;

export type Identity = {
  authenticated: boolean;
  user_id: string;
  email: string | null;
  organization_id: string | null;
  role: string | null;
  roles: string[];
  permissions: string[];
  owner: boolean;
  builder_approval: "allowed" | "denied";
  auth_source: AuthSource;
  /** How the role was established, so the console never overstates certainty. */
  role_source: "user_roles" | "bootstrap_owner" | "owner_email_fallback" | "ysai_owner_link" | "vault_two_factor" | "none";
  detail: string;
};

async function rolesFor(userId: string): Promise<string[] | null> {
  try {
    const rows = await query<{ role: string }>(`select role from public.user_roles where user_id = $1`, [userId]);
    return rows.map((r) => String(r.role));
  } catch {
    // The role table is unreachable (for example Apex Core is pointed at a
    // database that does not hold it yet). Report that rather than guessing.
    return null;
  }
}

async function organizationFor(userId: string): Promise<string | null> {
  const attempts = [
    `select organization_id::text as id from public.organization_members where user_id = $1 limit 1`,
    `select id::text as id from public.organizations where owner_id = $1 limit 1`,
  ];
  for (const sql of attempts) {
    try {
      const row = await one<{ id: string }>(sql, [userId]);
      if (row?.id) return row.id;
    } catch {
      // Table or column absent in this database — try the next mapping.
    }
  }
  return null;
}

/**
 * Resolves the normalized identity for an already-verified caller.
 *
 * `userId`/`email` come from AuthProvider or the bootstrap credential — never
 * from request body or headers other than the validated bearer token.
 */
export async function resolveIdentity(
  userId: string,
  email: string | null,
  authSource: AuthSource,
): Promise<Identity> {
  if(authSource==="owner_vault"){
    if(userId!==BOOTSTRAP_OWNER_ID)throw new Error("Invalid YSAI Owner Vault principal.");
    return {authenticated:true,user_id:userId,email,organization_id:null,
      role:"platform_owner",roles:["platform_owner"],
      permissions:["builder.approve","builder.write","repo.register"],
      owner:true,builder_approval:"allowed",auth_source:authSource,
      role_source:"vault_two_factor",
      detail:"Owner Vault: Google and fresh verified SMS. Session is limited to 15 minutes."};
  }
  if (authSource === "bootstrap_token") {
    return {
      authenticated: true,
      user_id: userId,
      email,
      organization_id: null,
      role: "platform_owner",
      roles: ["platform_owner"],
      permissions: ["builder.approve", "builder.write", "repo.register"],
      owner: true,
      builder_approval: "allowed",
      auth_source: authSource,
      role_source: "bootstrap_owner",
      detail: "Emergency bootstrap owner credential accepted server-side.",
    };
  }

  // Mail/OIDC tokens never become platform owners from a matching email
  // alone. Owner access requires a separately enrolled identity link, created
  // while already authenticated as the local bootstrap owner.
  if(authSource === "ysai_oidc") {
    const linked=await one<{user_id:string}>(`
      SELECT user_id::text FROM public.ysai_mail_identity_links
      WHERE user_id=$1::uuid LIMIT 1`,[userId]).catch(()=>null);
    const owner=Boolean(linked);
    return {
      authenticated:true,user_id:userId,email,organization_id:null,
      role:owner?"platform_owner":"member",
      roles:owner?["platform_owner"]:["member"],
      permissions:owner?["builder.approve","builder.write","repo.register"]:[],
      owner,builder_approval:owner?"allowed":"denied",
      auth_source:authSource,role_source:owner?"ysai_owner_link":"none",
      detail:owner?"Verified mail account explicitly linked to YSAI owner.":"Verified mail account; not enrolled as platform owner."
    };
  }
  const roles = await rolesFor(userId);
  const organization_id = await organizationFor(userId);

  if (roles !== null) {
    const owner = roles.some((r) => (OWNER_ROLES as readonly string[]).includes(r));
    return {
      authenticated: true,
      user_id: userId,
      email,
      organization_id,
      role: roles[0] ?? null,
      roles,
      permissions: owner ? ["builder.approve", "builder.write", "repo.register"] : [],
      owner,
      builder_approval: owner ? "allowed" : "denied",
      auth_source: authSource,
      role_source: "user_roles",
      detail: owner
        ? "Owner role resolved from authoritative role records."
        : "Signed in, but no owner role on this account.",
    };
  }

  // Role records unreachable. Fall back to the configured owner email only, and
  // label it so nobody mistakes it for authoritative role data.
  const owner = Boolean(env.ownerEmail && email && email === env.ownerEmail);
  return {
    authenticated: true,
    user_id: userId,
    email,
    organization_id,
    role: owner ? "platform_owner" : null,
    roles: owner ? ["platform_owner"] : [],
    permissions: owner ? ["builder.approve", "builder.write", "repo.register"] : [],
    owner,
    builder_approval: owner ? "allowed" : "denied",
    auth_source: authSource,
    role_source: owner ? "owner_email_fallback" : "none",
    detail: owner
      ? "Role records unreachable; authorized against the configured owner email."
      : "Role records unreachable and this account is not the configured owner.",
  };
}
