// Honest capability registry.
//
// Every route group declares what it actually is. Nothing in this service
// returns invented success for work that has not been built: unfinished
// endpoints answer 501 with their real status, so the frontend and Yui can
// never mistake a placeholder for a working system.

export type ImplStatus =
  | "IMPLEMENTED" // real logic, real data, tested
  | "MIGRATION_ADAPTER" // works, but still calls a provider we intend to replace
  | "PLACEHOLDER" // route exists, returns 501 with this status
  | "NOT_IMPLEMENTED"; // not built at all

export type GroupStatus = {
  group: string;
  status: ImplStatus;
  note: string;
};

export const CAPABILITIES: GroupStatus[] = [
  { group: "/health", status: "IMPLEMENTED", note: "Process, database and provider reachability." },
  { group: "/auth", status: "MIGRATION_ADAPTER", note: "Token verification via the Supabase-compatible auth provider." },
  { group: "/users", status: "IMPLEMENTED", note: "Reads profiles directly over Postgres." },
  { group: "/organizations", status: "IMPLEMENTED", note: "Reads organizations directly over Postgres." },
  { group: "/permissions", status: "IMPLEMENTED", note: "Roles and effective permissions over Postgres." },
  { group: "/crm/leads", status: "IMPLEMENTED", note: "List/read leads over Postgres." },
  { group: "/crm/prospects", status: "IMPLEMENTED", note: "List/read prospects over Postgres." },
  { group: "/crm/demand", status: "IMPLEMENTED", note: "Demand signals with evidence fields." },
  { group: "/crm/projects", status: "IMPLEMENTED", note: "Organization projects over Postgres." },
  { group: "/crm/tasks", status: "NOT_IMPLEMENTED", note: "Task model still lives in the app tier." },
  { group: "/crm/initiatives", status: "IMPLEMENTED", note: "Owner initiatives over Postgres." },
  { group: "/quotes", status: "NOT_IMPLEMENTED", note: "Physical-service quoting model not built yet." },
  { group: "/invoices", status: "IMPLEMENTED", note: "Invoices and line items over Postgres." },
  { group: "/pricing", status: "IMPLEMENTED", note: "Capability pricing over Postgres." },
  { group: "/capabilities", status: "IMPLEMENTED", note: "Capability catalog over Postgres." },
  {
    group: "/files",
    status: "IMPLEMENTED",
    note: "Object metadata in Postgres, bytes in S3-compatible storage via signed URLs. Answers 503 UNCONFIGURED when no storage endpoint is set — never a fake upload.",
  },
  {
    group: "/queue",
    status: "IMPLEMENTED",
    note: "Postgres-backed job queue (apex_jobs) with exclusive claims, retries, terminal failures and real job status.",
  },
  { group: "/events", status: "IMPLEMENTED", note: "Structured event log write/read." },
  { group: "/notifications", status: "IMPLEMENTED", note: "Notifications over Postgres." },
  { group: "/research", status: "MIGRATION_ADAPTER", note: "SearchProvider: Perplexity today, self-hosted later." },
  { group: "/media/images", status: "PLACEHOLDER", note: "ImageGenerationProvider interface only." },
  { group: "/media/video", status: "PLACEHOLDER", note: "VideoGenerationProvider interface only." },
  { group: "/media/audio", status: "PLACEHOLDER", note: "Speech providers interface only." },
  { group: "/yui/chat", status: "MIGRATION_ADAPTER", note: "Runs through InferenceProvider; local endpoint supported." },
  { group: "/yui/memory", status: "IMPLEMENTED", note: "Typed memory store over Postgres." },
  { group: "/yui/tools", status: "IMPLEMENTED", note: "Typed tool registry with permission levels." },
  { group: "/yui/skills", status: "IMPLEMENTED", note: "Skill registry read model." },
  { group: "/yui/world", status: "IMPLEMENTED", note: "World-state snapshot over Postgres." },
  {
    group: "/yui/tasks",
    status: "IMPLEMENTED",
    note: "Background jobs run in the independent worker process against the same queue; verified end to end on real Postgres.",
  },
  {
    group: "/yui/builder",
    status: "IMPLEMENTED",
    note: "Plan, isolate, edit, run approved checks, diff, request approval — all sandboxed and audited. Deploy/rollback remain unimplemented on purpose.",
  },
  {
    group: "/projects",
    status: "IMPLEMENTED",
    note: "Repository registry: any authorized repository, with its own commands, sandbox paths and authorization policy. Not Apex-specific.",
  },
  {
    group: "/yui/developer",
    status: "IMPLEMENTED",
    note: "Repository intelligence plus the write/test/review loop: change records, isolated git worktrees, sandboxed edits, configured command runs, real diffs, approval states. Deployment and merge are NOT implemented.",
  },
  {
    group: "/yui/developer/console",
    status: "IMPLEMENTED",
    note: "Aggregate read for the Yui Developer Console: projects, changes, health, independence, audit trail, command runs.",
  },
  {
    group: "/yui/developer/chat",
    status: "MIGRATION_ADAPTER",
    note: "Developer Yui reasoning turn. Tools, permissions and audit are ours; the reasoning model is called through InferenceProvider and is still a hosted gateway unless APEX_INFERENCE_URL is set.",
  },
  {
    group: "/preview",
    status: "NOT_IMPLEMENTED",
    note: "PreviewProvider contract exists; no preview runtime adapter. Reports UNCONFIGURED.",
  },
  {
    group: "/browser",
    status: "NOT_IMPLEMENTED",
    note: "BrowserProvider contract exists; no browser automation adapter. Reports UNCONFIGURED.",
  },
  { group: "/yui/system", status: "IMPLEMENTED", note: "Runtime + provider self-report." },
];
