import {
  Globe, Search, Palette, LayoutTemplate, MousePointerClick, Star,
  PhoneCall, Bot, MessageSquare, Mail, MessagesSquare, CalendarCheck2, ThumbsUp,
  Database, Workflow, CalendarDays, Truck, UserSquare2, UsersRound, Receipt, Settings2,
  LineChart, BarChart3, Activity, TrendingUp, Brain, FileBarChart2,
  Code2, Cpu, Plug, Building2, Smartphone, Zap,
  Cloud, ShieldCheck, MonitorSmartphone, LifeBuoy, KeyRound, Server,
} from "lucide-react";

export type CapabilityDetail = {
  slug: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  body: string;
  /** Longer narrative shown on the detail page */
  overview: string;
  /** What's actually included in this module */
  includes: string[];
  /** Outcomes the customer can expect */
  outcomes: string[];
};

export type CapabilityArea = {
  id: string;
  name: string;
  tagline: string;
  icon: React.ComponentType<{ className?: string }>;
  items: CapabilityDetail[];
};

export const capabilityAreas: CapabilityArea[] = [
  {
    id: "presence",
    name: "Digital Presence",
    tagline: "How your organization shows up — and converts.",
    icon: Globe,
    items: [
      {
        slug: "website-development",
        icon: Globe,
        title: "Premium Website Development",
        body: "Hand-engineered marketing sites built to software-company standards.",
        overview: "We design and build your public website as a real product — typed, tested, instrumented, and deployed on the same modern stack we use for the rest of the Apex platform. No page builders, no template debt, no surprise rebuilds.",
        includes: [
          "Custom design system aligned to your brand",
          "Responsive, accessible, SEO-ready architecture",
          "CMS-backed pages for the content you update often",
          "Analytics, tracking, and conversion events wired in",
        ],
        outcomes: [
          "A site you're proud to send to enterprise buyers",
          "Faster load times and stronger search visibility",
          "One unified platform — site, CRM, and automations connected",
        ],
      },
      {
        slug: "seo-local-discovery",
        icon: Search,
        title: "SEO & Local Discovery",
        body: "Technical SEO, content systems, and local presence engineered to compound.",
        overview: "Search is an engineering problem and a content problem. We treat both with discipline — technical fundamentals, structured data, content systems, and local listings — so your organic footprint compounds month over month.",
        includes: [
          "Technical SEO audit and remediation",
          "Schema, sitemaps, canonical and metadata strategy",
          "Local SEO and Google Business Profile optimization",
          "Content production cadence and topic clustering",
        ],
        outcomes: [
          "Higher rankings on the queries that drive revenue",
          "Consistent local visibility across maps and search",
          "Organic pipeline that doesn't depend on ad spend",
        ],
      },
      {
        slug: "brand-identity",
        icon: Palette,
        title: "Brand Identity Systems",
        body: "Logos, type, color, and visual guidelines for organizations that want consistency.",
        overview: "A brand system is the visual operating system for everything your organization ships. We build identities that work across web, print, product, and field — documented so your team can apply them without us in the loop.",
        includes: [
          "Logo, wordmark, and submark exploration",
          "Color, typography, and spacing tokens",
          "Brand guidelines document",
          "Templates for proposals, social, and email",
        ],
        outcomes: [
          "Consistency across every customer touchpoint",
          "A brand buyers take seriously",
          "A system your team can extend on their own",
        ],
      },
      {
        slug: "landing-pages",
        icon: LayoutTemplate,
        title: "Landing Pages",
        body: "Campaign-grade, conversion-tuned landing surfaces wired to your CRM.",
        overview: "Purpose-built pages for specific audiences, campaigns, and offers — each one tracked, A/B-tested, and connected to your CRM so every lead is captured and attributed.",
        includes: [
          "Audience and offer-specific page design",
          "Form capture wired to the Apex CRM",
          "UTM, attribution, and conversion tracking",
          "Optional A/B testing framework",
        ],
        outcomes: [
          "Higher conversion on paid and outbound traffic",
          "Clean attribution from click to closed deal",
          "Fast iteration on offers without engineering bottlenecks",
        ],
      },
      {
        slug: "conversion-optimization",
        icon: MousePointerClick,
        title: "Conversion Optimization",
        body: "Experimentation, analytics, and continuous improvement of every funnel.",
        overview: "Conversion isn't a project — it's a practice. We instrument every step of the funnel, prioritize the highest-leverage experiments, and ship measured improvements on a quarterly cadence.",
        includes: [
          "Funnel analytics and event instrumentation",
          "Heatmaps, session replay, and qualitative review",
          "Hypothesis backlog and experiment design",
          "Quarterly conversion improvement cycles",
        ],
        outcomes: [
          "Measurable lift on the metrics that matter",
          "Decisions backed by data, not opinions",
          "A funnel that gets sharper every quarter",
        ],
      },
      {
        slug: "reputation-management",
        icon: Star,
        title: "Reputation Management",
        body: "Review velocity, response automation, and visible social proof.",
        overview: "Reviews are the modern referral. We automate the request, route the response, and surface the proof on the pages where buyers decide — turning happy customers into ongoing pipeline.",
        includes: [
          "Automated review requests across SMS and email",
          "Response templates and escalation workflows",
          "Reputation dashboard across Google, Yelp, and verticals",
          "Embedded review widgets on key pages",
        ],
        outcomes: [
          "More 5-star reviews, faster",
          "Lower customer acquisition cost",
          "Visible social proof on the pages that matter",
        ],
      },
    ],
  },
  {
    id: "engagement",
    name: "Customer Engagement",
    tagline: "Every conversation, captured and continued.",
    icon: MessagesSquare,
    items: [
      {
        slug: "ai-receptionist",
        icon: Bot,
        title: "AI Receptionist",
        body: "A natural-sounding AI that answers, qualifies, and routes every call 24/7.",
        overview: "An always-on AI voice agent trained on your services, pricing, and intake logic. It greets callers, answers common questions, books appointments, and only escalates to your team when it should.",
        includes: [
          "Custom voice persona and scripts",
          "Knowledge base trained on your services",
          "Calendar and CRM integration",
          "Live transcripts, call summaries, and routing rules",
        ],
        outcomes: [
          "Zero missed calls — even after hours",
          "Qualified leads booked while you sleep",
          "Lower receptionist and call-center overhead",
        ],
      },
      {
        slug: "ai-phone-systems",
        icon: PhoneCall,
        title: "AI Phone Systems",
        body: "Programmable voice with intelligent escalation paths to your team.",
        overview: "A full programmable phone stack — IVR, routing, recording, and AI handoff — that replaces legacy PBXs and brittle call trees with logic you can actually change.",
        includes: [
          "Provisioned business numbers",
          "Smart IVR and call routing",
          "Recording, transcription, and search",
          "Seamless AI-to-human handoff",
        ],
        outcomes: [
          "Faster, smarter call handling",
          "Every conversation captured in the CRM",
          "Phone operations that scale with the team",
        ],
      },
      {
        slug: "sms-automation",
        icon: MessageSquare,
        title: "SMS Automation",
        body: "Two-way SMS journeys that follow up until the lead converts.",
        overview: "Two-way SMS sequences that nurture, qualify, and convert — without spamming. Each conversation lives in the CRM and triggers downstream automations when intent shifts.",
        includes: [
          "Compliant, branded SMS sending",
          "Two-way conversational threads in the CRM",
          "Trigger-based sequences for nurture and follow-up",
          "Opt-in, opt-out, and quiet-hours handling",
        ],
        outcomes: [
          "Higher reply rates than email",
          "Leads that don't fall through the cracks",
          "Compliant SMS your team can actually run",
        ],
      },
      {
        slug: "email-automation",
        icon: Mail,
        title: "Email Automation",
        body: "Lifecycle and outreach automations that run on their own.",
        overview: "Lifecycle email — welcome, onboarding, nurture, retention, win-back — built on top of your CRM data, with deliverability, branding, and analytics handled.",
        includes: [
          "Transactional and lifecycle email design",
          "Deliverability setup (SPF, DKIM, DMARC)",
          "Segmentation driven by CRM signals",
          "Open, click, and reply analytics",
        ],
        outcomes: [
          "Email that lands in inboxes, not spam",
          "Customers who stay engaged longer",
          "Revenue from journeys that run themselves",
        ],
      },
      {
        slug: "live-chat",
        icon: MessagesSquare,
        title: "Live Chat",
        body: "Web chat with human and AI handoff, fully wired into the CRM.",
        overview: "On-site chat that starts with AI, hands off to humans when it should, and logs every conversation back to the contact record — so context follows the customer wherever they go.",
        includes: [
          "Embeddable chat widget",
          "AI first-touch with human escalation",
          "Unified inbox shared with SMS and email",
          "CRM contact and conversation logging",
        ],
        outcomes: [
          "Faster response on the highest-intent visitors",
          "One inbox across every channel",
          "More conversations captured, fewer lost",
        ],
      },
      {
        slug: "appointment-scheduling",
        icon: CalendarCheck2,
        title: "Appointment Scheduling",
        body: "Online booking, smart routing, reminders, and calendar sync.",
        overview: "A scheduling layer that respects team calendars, service rules, and travel time — and reminds customers automatically so no-shows go down.",
        includes: [
          "Customer-facing booking pages",
          "Round-robin and skills-based routing",
          "Two-way calendar sync (Google, Microsoft)",
          "Reminders, reschedules, and no-show flows",
        ],
        outcomes: [
          "More booked appointments, fewer no-shows",
          "Less back-and-forth scheduling",
          "Calendars that mirror operational reality",
        ],
      },
      {
        slug: "review-automation",
        icon: ThumbsUp,
        title: "Review Automation",
        body: "Trigger-based review requests that grow your reputation passively.",
        overview: "The moment a job, appointment, or invoice is marked complete, the customer is asked for a review — through the right channel, at the right time, with the right link.",
        includes: [
          "Trigger-driven review requests",
          "Multi-channel sending (SMS and email)",
          "Smart routing to the right review platform",
          "Reporting on review velocity and rating",
        ],
        outcomes: [
          "Reviews compound without manual effort",
          "Higher conversion from search and maps",
          "A real-time view of customer sentiment",
        ],
      },
    ],
  },
  {
    id: "operations",
    name: "Operations Platform",
    tagline: "The internal systems that keep the organization running.",
    icon: Workflow,
    items: [
      {
        slug: "crm",
        icon: Database,
        title: "CRM",
        body: "One source of truth for contacts, organizations, projects, and revenue.",
        overview: "The Apex CRM is the system of record for every lead, contact, organization, project, and dollar. It's not a generic SaaS — it's the relational core the rest of the platform reads from and writes to.",
        includes: [
          "Leads, contacts, and organization records",
          "Projects, deals, and pipeline tracking",
          "Timelines, notes, and activity history",
          "Role-based access and audit logs",
        ],
        outcomes: [
          "One place leadership can trust",
          "Cleaner handoffs between sales, ops, and delivery",
          "No more spreadsheets to reconcile",
        ],
      },
      {
        slug: "workflow-automation",
        icon: Workflow,
        title: "Workflow Automation",
        body: "Custom automations that eliminate intake, dispatch, reminders, and invoicing busywork.",
        overview: "An automation engine that listens to every event in the platform — leads, projects, payments, conversations — and runs the rules your team would otherwise run manually.",
        includes: [
          "20+ trigger types across CRM, billing, and ops",
          "11 action types — email, SMS, tasks, webhooks, more",
          "Conditional logic and approval steps",
          "Run history, retries, and observability",
        ],
        outcomes: [
          "Hours of admin work eliminated weekly",
          "Consistent execution on every record",
          "Logic the team can change without engineering",
        ],
      },
      {
        slug: "scheduling",
        icon: CalendarDays,
        title: "Scheduling",
        body: "Online booking, smart routing, and team calendars in one place.",
        overview: "Team-wide scheduling with rules for service type, availability, and capacity. Designed for organizations whose calendar is the bottleneck of the business.",
        includes: [
          "Team calendars and availability rules",
          "Service-type and duration mapping",
          "Customer-facing booking surfaces",
          "Capacity and utilization reporting",
        ],
        outcomes: [
          "Higher booked utilization",
          "Less calendar Tetris for managers",
          "Visibility into where capacity is constrained",
        ],
      },
      {
        slug: "dispatch",
        icon: Truck,
        title: "Dispatch",
        body: "Job assignment, routing, and field communications, automated.",
        overview: "Assign jobs based on skills, location, and availability. Push schedules to mobile, update customers automatically, and watch the day unfold on one board.",
        includes: [
          "Job board with status and assignment",
          "Skills- and location-based routing",
          "Customer ETA notifications",
          "Mobile-friendly tech view",
        ],
        outcomes: [
          "More jobs completed per day",
          "Fewer angry customers waiting on updates",
          "A clear picture of the day in one view",
        ],
      },
      {
        slug: "customer-portal",
        icon: UserSquare2,
        title: "Customer Portal",
        body: "Branded portal where customers track projects, invoices, and conversations.",
        overview: "A premium, branded workspace where your customers see their projects, documents, agreements, invoices, and messages — without an email thread in sight.",
        includes: [
          "Project timeline and milestone tracking",
          "Document and agreement signing",
          "Invoice review and payment",
          "Direct messaging with the Apex team",
        ],
        outcomes: [
          "Customers who feel taken care of",
          "Fewer status-update emails for your team",
          "An experience that matches the price point",
        ],
      },
      {
        slug: "team-portal",
        icon: UsersRound,
        title: "Team Portal",
        body: "Employee workspaces for projects, messages, and operational tasks.",
        overview: "The internal workspace for your team — projects they own, messages they need to respond to, tasks they need to ship — scoped to their role and permissions.",
        includes: [
          "Project assignment and progress views",
          "Internal messaging and notifications",
          "Role-based access controls",
          "Activity feed and audit trail",
        ],
        outcomes: [
          "Clear ownership across the team",
          "Less context-switching between tools",
          "Operational state visible to leadership",
        ],
      },
      {
        slug: "invoicing",
        icon: Receipt,
        title: "Invoicing",
        body: "Quotes, invoices, payment links, and subscriptions — connected to the CRM.",
        overview: "Quoting, invoicing, payments, and subscriptions tied directly to CRM records — so every dollar is attributable to a contact, project, and source.",
        includes: [
          "Quotes and approval flows",
          "Invoices with hosted payment links",
          "Recurring billing and subscriptions",
          "Stripe, Square, and ACH support",
        ],
        outcomes: [
          "Faster collections, fewer accounting errors",
          "Subscription revenue without a separate tool",
          "Finance and ops working from the same data",
        ],
      },
      {
        slug: "internal-operations",
        icon: Settings2,
        title: "Internal Operations",
        body: "Custom modules to model your unique back-office processes.",
        overview: "Some processes don't fit a generic SaaS. The Apex platform extends with custom modules — built to model the back-office logic that makes your organization unique.",
        includes: [
          "Bespoke modules modeled to your process",
          "Custom dashboards and reports",
          "Approval, escalation, and SLA logic",
          "Integration with the rest of the platform",
        ],
        outcomes: [
          "Software that matches how you actually operate",
          "No more spreadsheets duct-taped to SaaS tools",
          "A platform that bends to you, not the other way",
        ],
      },
    ],
  },
  {
    id: "intelligence",
    name: "Business Intelligence",
    tagline: "Make the numbers visible — and useful.",
    icon: LineChart,
    items: [
      {
        slug: "executive-dashboards",
        icon: BarChart3,
        title: "Executive Dashboards",
        body: "Real-time leadership dashboards spanning every Apex module.",
        overview: "Leadership-grade dashboards that pull from every module — pipeline, revenue, ops, and customer health — into one view designed for the people who run the organization.",
        includes: [
          "Cross-module KPI dashboards",
          "Drill-downs to underlying records",
          "Scheduled email and Slack summaries",
          "Role-based dashboard sharing",
        ],
        outcomes: [
          "Faster, better-informed decisions",
          "One source of truth for the leadership team",
          "Operational reality visible in real time",
        ],
      },
      {
        slug: "revenue-analytics",
        icon: TrendingUp,
        title: "Revenue Analytics",
        body: "Pipeline, conversion, retention, and lifetime value at a glance.",
        overview: "Revenue analytics built on top of your CRM and billing data — pipeline, win rates, retention, LTV, and cohort analysis — without a separate BI project.",
        includes: [
          "Pipeline and forecast views",
          "Win/loss and conversion analytics",
          "Cohort retention and LTV",
          "Source and channel attribution",
        ],
        outcomes: [
          "Clarity on what's actually driving revenue",
          "Smarter investment in the channels that work",
          "Forecasts you can defend to a board",
        ],
      },
      {
        slug: "kpi-monitoring",
        icon: Activity,
        title: "KPI Monitoring",
        body: "Health scoring across leads, organizations, projects, and operations.",
        overview: "Composite health scores that surface the records — leads, organizations, projects — that need attention before they slip, so the team works on the right things first.",
        includes: [
          "Configurable health scoring",
          "Watchlists and alerting",
          "Trend lines and anomaly detection",
          "Owner-level accountability views",
        ],
        outcomes: [
          "Fewer surprises in QBRs",
          "Earlier intervention on at-risk accounts",
          "A culture that runs on measurable signals",
        ],
      },
      {
        slug: "forecasting",
        icon: LineChart,
        title: "Forecasting",
        body: "Predictive views of demand, capacity, and revenue runway.",
        overview: "Forward-looking views of demand, capacity, and revenue — informed by historical patterns and current pipeline — so planning isn't a guessing game.",
        includes: [
          "Revenue and bookings forecasts",
          "Capacity and utilization planning",
          "Scenario modeling",
          "Variance reporting vs. plan",
        ],
        outcomes: [
          "Hiring and investment decisions grounded in data",
          "Earlier visibility into demand shifts",
          "A planning rhythm that holds up",
        ],
      },
      {
        slug: "ai-decision-support",
        icon: Brain,
        title: "AI Decision Support",
        body: "Custom AI assistants trained on your organization's data and context.",
        overview: "Private AI assistants trained on your CRM, documents, and operational data — so leadership and operators can ask real questions and get grounded answers, not generic chatbot output.",
        includes: [
          "Private LLM workspace for your data",
          "Retrieval over CRM, docs, and tickets",
          "Role-scoped access and audit logs",
          "Custom prompts for specific workflows",
        ],
        outcomes: [
          "Answers in seconds, not analyst-days",
          "AI that knows your organization, not the internet",
          "A safer way to put LLMs to work",
        ],
      },
      {
        slug: "operational-reporting",
        icon: FileBarChart2,
        title: "Operational Reporting",
        body: "Scheduled, exportable reports for finance, ops, and the board.",
        overview: "Reports that go out on schedule, in the formats finance, ops, and the board actually want — without anyone exporting CSVs at midnight.",
        includes: [
          "Scheduled email and PDF reports",
          "CSV and spreadsheet exports",
          "Board-ready summary packages",
          "Custom report builder",
        ],
        outcomes: [
          "Reporting that runs itself",
          "Consistent numbers across the organization",
          "Reclaimed hours for the operators",
        ],
      },
    ],
  },
  {
    id: "engineering",
    name: "Engineering",
    tagline: "Bespoke software for needs the catalog doesn't cover.",
    icon: Code2,
    items: [
      {
        slug: "custom-software",
        icon: Code2,
        title: "Custom Software",
        body: "Internal tools, member portals, and full custom platforms.",
        overview: "When the catalog doesn't cover it, we build it. Real engineering — typed, tested, deployed — for the internal tools and member-facing platforms that don't exist off the shelf.",
        includes: [
          "Discovery, design, and architecture",
          "Full-stack web and platform engineering",
          "Auth, roles, and audit out of the box",
          "Hosted, monitored, and supported by Apex",
        ],
        outcomes: [
          "Software shaped to your operation",
          "A long-term partner, not a one-off vendor",
          "Code you own and can extend",
        ],
      },
      {
        slug: "ai-systems",
        icon: Cpu,
        title: "AI Systems",
        body: "Specialized AI agents and pipelines tailored to your operation.",
        overview: "Production AI — agents, pipelines, evaluators, and guardrails — built for specific operational outcomes, not demos. We ship AI that earns its line item.",
        includes: [
          "Agent and pipeline design",
          "Tooling, retrieval, and memory layers",
          "Evaluation harnesses and guardrails",
          "Cost, latency, and quality monitoring",
        ],
        outcomes: [
          "AI that performs in production, not just demos",
          "Measurable impact on cost or throughput",
          "Safe deployment with real oversight",
        ],
      },
      {
        slug: "api-integrations",
        icon: Plug,
        title: "API Integrations",
        body: "Connect Apex to anything — ERPs, payment processors, vertical SaaS.",
        overview: "Bidirectional, observable integrations between Apex and the systems you can't (or shouldn't) replace — ERPs, vertical SaaS, payment processors, vendor APIs.",
        includes: [
          "OAuth and API key management",
          "Bidirectional data sync",
          "Webhooks and event bridging",
          "Sync history, retries, and alerts",
        ],
        outcomes: [
          "Systems that finally talk to each other",
          "Less manual data entry and reconciliation",
          "Confidence the data is consistent",
        ],
      },
      {
        slug: "internal-platforms",
        icon: Building2,
        title: "Internal Platforms",
        body: "Multi-tenant internal apps for distributed teams and franchises.",
        overview: "Multi-tenant platforms for organizations with franchises, locations, or partners — one codebase, scoped data, branded experiences.",
        includes: [
          "Multi-tenant architecture",
          "Per-tenant branding and configuration",
          "Roll-up reporting across tenants",
          "Tenant-level access and billing",
        ],
        outcomes: [
          "Consistent operations across locations",
          "Visibility into the whole network",
          "A platform that scales with the org",
        ],
      },
      {
        slug: "mobile-apps",
        icon: Smartphone,
        title: "Mobile Apps",
        body: "Native and cross-platform mobile experiences wired into your data.",
        overview: "Mobile experiences for field teams, customers, or members — wired into the same data and identity layer as the rest of the platform.",
        includes: [
          "Cross-platform or native builds",
          "Offline-friendly data sync",
          "Push notifications and deep links",
          "App store deployment and updates",
        ],
        outcomes: [
          "Field teams who can work anywhere",
          "Customers who carry your brand in their pocket",
          "A mobile experience that matches the web",
        ],
      },
      {
        slug: "automation-engines",
        icon: Zap,
        title: "Automation Engines",
        body: "Event-driven engines that power complex business logic at scale.",
        overview: "When workflow automation isn't enough, we build engines — event-driven systems with state machines, queues, and observability — to run the most critical business logic.",
        includes: [
          "Event sourcing and state machines",
          "Durable queues and retries",
          "Observability and alerting",
          "SLA-grade reliability",
        ],
        outcomes: [
          "Business logic that runs reliably at scale",
          "Visibility into every state transition",
          "Confidence in mission-critical workflows",
        ],
      },
    ],
  },
  {
    id: "infrastructure",
    name: "Infrastructure",
    tagline: "Enterprise-grade foundations included by default.",
    icon: Cloud,
    items: [
      {
        slug: "cloud-hosting",
        icon: Cloud,
        title: "Cloud Hosting",
        body: "Global edge hosting with managed deployments and zero-downtime releases.",
        overview: "Global edge hosting with managed deployments, preview environments, and zero-downtime releases — the same operational quality the best software companies expect.",
        includes: [
          "Global edge network",
          "Preview environments per branch",
          "Zero-downtime deployments",
          "Custom domains and TLS",
        ],
        outcomes: [
          "Fast experiences for every region",
          "Safe deploys, easy rollbacks",
          "Infrastructure your team doesn't have to think about",
        ],
      },
      {
        slug: "security",
        icon: ShieldCheck,
        title: "Security",
        body: "RLS, audit logging, secret management, and security reviews on every build.",
        overview: "Security isn't a checkbox at the end — it's built in. Row-level security, audit logs, secret management, and security review are part of every Apex engagement.",
        includes: [
          "Row-level security on every table",
          "Audit logs across the platform",
          "Secret and key management",
          "Security reviews on releases",
        ],
        outcomes: [
          "A platform you can defend to a security team",
          "Clear answers when auditors ask",
          "Lower exposure across the stack",
        ],
      },
      {
        slug: "monitoring",
        icon: MonitorSmartphone,
        title: "Monitoring",
        body: "Application, infrastructure, and uptime observability on one pane.",
        overview: "Application performance, infrastructure health, and uptime — observed in one place — so we see issues before customers do.",
        includes: [
          "Application performance monitoring",
          "Infrastructure metrics and logs",
          "Synthetic uptime checks",
          "On-call alerting",
        ],
        outcomes: [
          "Issues caught before customers feel them",
          "Faster mean time to resolution",
          "Operational confidence",
        ],
      },
      {
        slug: "disaster-recovery",
        icon: LifeBuoy,
        title: "Disaster Recovery",
        body: "Automated backups, restore drills, and recovery runbooks.",
        overview: "Backups that are tested, runbooks that are rehearsed, and recovery times that are written down — so when something goes wrong, recovery is boring.",
        includes: [
          "Automated, encrypted backups",
          "Periodic restore drills",
          "Documented recovery runbooks",
          "Defined RPO and RTO targets",
        ],
        outcomes: [
          "Confidence the data is safe",
          "Recovery that actually works when tested",
          "A story you can tell a board or auditor",
        ],
      },
      {
        slug: "identity-management",
        icon: KeyRound,
        title: "Identity Management",
        body: "SSO, role-based access, and lifecycle management.",
        overview: "Identity is the foundation of the platform — SSO, roles, invitations, and offboarding — managed centrally so access reflects the org chart in real time.",
        includes: [
          "Single sign-on options",
          "Role-based access controls",
          "Invite, suspend, and offboard flows",
          "Audit trail on access changes",
        ],
        outcomes: [
          "The right people see the right things",
          "Clean offboarding when people leave",
          "Identity that scales with the team",
        ],
      },
      {
        slug: "managed-infrastructure",
        icon: Server,
        title: "Managed Infrastructure",
        body: "We own the uptime so your team owns the outcomes.",
        overview: "Apex owns the infrastructure — provisioning, patching, scaling, on-call — so your team can focus on the work that actually moves the organization forward.",
        includes: [
          "Provisioning and capacity planning",
          "Patching and upgrades",
          "Scaling and cost optimization",
          "On-call and incident response",
        ],
        outcomes: [
          "No infra team required",
          "Predictable cost and performance",
          "A partner accountable for uptime",
        ],
      },
    ],
  },
];

export function getCapabilityBySlug(slug: string) {
  for (const area of capabilityAreas) {
    const item = area.items.find((i) => i.slug === slug);
    if (item) return { area, item };
  }
  return null;
}

export function getAllCapabilitySlugs() {
  return capabilityAreas.flatMap((a) => a.items.map((i) => i.slug));
}
