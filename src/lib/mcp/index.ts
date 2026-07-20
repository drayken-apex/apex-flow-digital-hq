import { auth, defineMcp } from "@lovable.dev/mcp-js";
import whoamiTool from "./tools/whoami";
import listOrganizationsTool from "./tools/list-organizations";
import listProjectsTool from "./tools/list-projects";
import listNotificationsTool from "./tools/list-notifications";

// The OAuth issuer MUST be the direct Supabase host. On publish, SUPABASE_URL
// is rewritten to the `.lovable.cloud` proxy, which mcp-js rejects (RFC 8414
// issuer mismatch). VITE_SUPABASE_PROJECT_ID is inlined at build time.
const projectRef = import.meta.env.VITE_SUPABASE_PROJECT_ID ?? "project-ref-unset";

export default defineMcp({
  name: "apex-flow-mcp",
  title: "Apex Flow Solutions",
  version: "0.1.0",
  instructions:
    "Tools for the Apex Flow Solutions operations platform. Each call acts as the signed-in Apex user and respects platform row-level security. Use `whoami` to verify identity, `list_my_organizations` for org membership, `list_my_projects` for active work, and `list_my_notifications` for recent activity.",
  auth: auth.oauth.issuer({
    issuer: `https://${projectRef}.supabase.co/auth/v1`,
    acceptedAudiences: "authenticated",
  }),
  tools: [whoamiTool, listOrganizationsTool, listProjectsTool, listNotificationsTool],
});
