import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHero, Section, SectionHeader, CTAButton } from "@/components/site/Section";
import {
  Globe, Search, Palette, LayoutTemplate, MousePointerClick, Star,
  PhoneCall, Bot, MessageSquare, Mail, MessagesSquare, CalendarCheck2, ThumbsUp,
  Database, Workflow, CalendarDays, Truck, UserSquare2, UsersRound, Receipt, Settings2,
  LineChart, BarChart3, Activity, TrendingUp, Brain, FileBarChart2,
  Code2, Cpu, Plug, Building2, Smartphone, Zap,
  Cloud, ShieldCheck, MonitorSmartphone, LifeBuoy, KeyRound, Server,
  Layers, ArrowUpRight, Sparkles,
} from "lucide-react";

export const Route = createFileRoute("/capabilities")({
  head: () => ({
    meta: [
      { title: "Capabilities — Apex Flow Solutions" },
      { name: "description", content: "Every product inside the Apex operating platform — Digital Presence, Customer Engagement, Operations, Business Intelligence, Engineering, and Infrastructure." },
      { property: "og:title", content: "Apex Capabilities — One Connected Platform" },
      { property: "og:description", content: "Every Apex product is a module inside one connected operating platform." },
      { property: "og:url", content: "/capabilities" },
    ],
    links: [{ rel: "canonical", href: "/capabilities" }],
  }),
  component: Page,
});

type Capability = {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  body: string;
  href?: string;
};

type Area = {
  id: string;
  name: string;
  tagline: string;
  icon: React.ComponentType<{ className?: string }>;
  items: Capability[];
};

const areas: Area[] = [
  {
    id: "presence",
    name: "Digital Presence",
    tagline: "How your organization shows up — and converts.",
    icon: Globe,
    items: [
      { icon: Globe, title: "Premium Website Development", body: "Hand-engineered marketing sites built to software-company standards.", href: "/services/website-development" },
      { icon: Search, title: "SEO & Local Discovery", body: "Technical SEO, content systems, and local presence engineered to compound.", href: "/services/digital-growth" },
      { icon: Palette, title: "Brand Identity Systems", body: "Logos, type, color, and visual guidelines for organizations that want consistency." },
      { icon: LayoutTemplate, title: "Landing Pages", body: "Campaign-grade, conversion-tuned landing surfaces wired to your CRM." },
      { icon: MousePointerClick, title: "Conversion Optimization", body: "Experimentation, analytics, and continuous improvement of every funnel." },
      { icon: Star, title: "Reputation Management", body: "Review velocity, response automation, and visible social proof." },
    ],
  },
  {
    id: "engagement",
    name: "Customer Engagement",
    tagline: "Every conversation, captured and continued.",
    icon: MessagesSquare,
    items: [
      { icon: Bot, title: "AI Receptionist", body: "A natural-sounding AI that answers, qualifies, and routes every call 24/7.", href: "/services/ai-phone" },
      { icon: PhoneCall, title: "AI Phone Systems", body: "Programmable voice with intelligent escalation paths to your team." },
      { icon: MessageSquare, title: "SMS Automation", body: "Two-way SMS journeys that follow up until the lead converts.", href: "/services/ai-communication" },
      { icon: Mail, title: "Email Automation", body: "Lifecycle and outreach automations that run on their own." },
      { icon: MessagesSquare, title: "Live Chat", body: "Web chat with human and AI handoff, fully wired into the CRM." },
      { icon: CalendarCheck2, title: "Appointment Scheduling", body: "Online booking, smart routing, reminders, and calendar sync.", href: "/services/scheduling" },
      { icon: ThumbsUp, title: "Review Automation", body: "Trigger-based review requests that grow your reputation passively." },
    ],
  },
  {
    id: "operations",
    name: "Operations Platform",
    tagline: "The internal systems that keep the organization running.",
    icon: Workflow,
    items: [
      { icon: Database, title: "CRM", body: "One source of truth for contacts, organizations, projects, and revenue.", href: "/services/crm-workflows" },
      { icon: Workflow, title: "Workflow Automation", body: "Custom automations that eliminate intake, dispatch, reminders, and invoicing busywork.", href: "/services/business-automation" },
      { icon: CalendarDays, title: "Scheduling", body: "Online booking, smart routing, and team calendars in one place." },
      { icon: Truck, title: "Dispatch", body: "Job assignment, routing, and field communications, automated." },
      { icon: UserSquare2, title: "Customer Portal", body: "Branded portal where customers track projects, invoices, and conversations." },
      { icon: UsersRound, title: "Team Portal", body: "Employee workspaces for projects, messages, and operational tasks." },
      { icon: Receipt, title: "Invoicing", body: "Quotes, invoices, payment links, and subscriptions — connected to the CRM." },
      { icon: Settings2, title: "Internal Operations", body: "Custom modules to model your unique back-office processes." },
    ],
  },
  {
    id: "intelligence",
    name: "Business Intelligence",
    tagline: "Make the numbers visible — and useful.",
    icon: LineChart,
    items: [
      { icon: BarChart3, title: "Executive Dashboards", body: "Real-time leadership dashboards spanning every Apex module." },
      { icon: TrendingUp, title: "Revenue Analytics", body: "Pipeline, conversion, retention, and lifetime value at a glance." },
      { icon: Activity, title: "KPI Monitoring", body: "Health scoring across leads, organizations, projects, and operations." },
      { icon: LineChart, title: "Forecasting", body: "Predictive views of demand, capacity, and revenue runway." },
      { icon: Brain, title: "AI Decision Support", body: "Custom AI assistants trained on your organization's data and context." },
      { icon: FileBarChart2, title: "Operational Reporting", body: "Scheduled, exportable reports for finance, ops, and the board." },
    ],
  },
  {
    id: "engineering",
    name: "Engineering",
    tagline: "Bespoke software for needs the catalog doesn't cover.",
    icon: Code2,
    items: [
      { icon: Code2, title: "Custom Software", body: "Internal tools, member portals, and full custom platforms." },
      { icon: Cpu, title: "AI Systems", body: "Specialized AI agents and pipelines tailored to your operation." },
      { icon: Plug, title: "API Integrations", body: "Connect Apex to anything — ERPs, payment processors, vertical SaaS." },
      { icon: Building2, title: "Internal Platforms", body: "Multi-tenant internal apps for distributed teams and franchises." },
      { icon: Smartphone, title: "Mobile Apps", body: "Native and cross-platform mobile experiences wired into your data." },
      { icon: Zap, title: "Automation Engines", body: "Event-driven engines that power complex business logic at scale." },
    ],
  },
  {
    id: "infrastructure",
    name: "Infrastructure",
    tagline: "Enterprise-grade foundations included by default.",
    icon: Cloud,
    items: [
      { icon: Cloud, title: "Cloud Hosting", body: "Global edge hosting with managed deployments and zero-downtime releases." },
      { icon: ShieldCheck, title: "Security", body: "RLS, audit logging, secret management, and security reviews on every build." },
      { icon: MonitorSmartphone, title: "Monitoring", body: "Application, infrastructure, and uptime observability on one pane." },
      { icon: LifeBuoy, title: "Disaster Recovery", body: "Automated backups, restore drills, and recovery runbooks." },
      { icon: KeyRound, title: "Identity Management", body: "SSO, role-based access, and lifecycle management." },
      { icon: Server, title: "Managed Infrastructure", body: "We own the uptime so your team owns the outcomes." },
    ],
  },
];

function Page() {
  return (
    <>
      <PageHero
        eyebrow="Capabilities"
        title={<>Every product inside one connected platform.</>}
        description="Apex isn't a menu of services — it's an operating system. Every capability below is a module on the same architecture, sharing the same data, identity, and automation layer."
      >
        <div className="flex flex-wrap gap-3">
          <CTAButton to="/build">Build Your Platform</CTAButton>
          <CTAButton to="/ecosystem" variant="ghost">See how they connect</CTAButton>
        </div>
      </PageHero>

      {/* TOC */}
      <Section className="!pb-0">
        <div className="flex flex-wrap gap-2">
          {areas.map((a) => (
            <a key={a.id} href={`#${a.id}`} className="chip hover:border-primary/40 hover:text-silver-bright">
              <a.icon className="h-3.5 w-3.5" /> {a.name}
            </a>
          ))}
          <a href="#apex-platform" className="chip border-primary/40 text-primary hover:text-silver-bright">
            <Layers className="h-3.5 w-3.5" /> The Apex Platform
          </a>
        </div>
      </Section>

      {areas.map((area) => (
        <Section key={area.id} className="border-t border-white/[0.06]">
          <div id={area.id} className="scroll-mt-24">
            <SectionHeader eyebrow={area.name} title={area.name} description={area.tagline} />
            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {area.items.map((c) => (
                <article key={c.title} className="group rounded-2xl surface-card surface-card-hover p-6 h-full flex flex-col">
                  <div className="mb-5 inline-flex h-10 w-10 items-center justify-center rounded-lg border border-primary/30 bg-primary/10 text-primary">
                    <c.icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-display text-lg font-semibold text-silver-bright">{c.title}</h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-silver-dim">{c.body}</p>
                  {c.href && (
                    <Link to={c.href} className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary opacity-80 transition-opacity group-hover:opacity-100">
                      Learn more <ArrowUpRight className="h-4 w-4" />
                    </Link>
                  )}
                </article>
              ))}
            </div>
          </div>
        </Section>
      ))}

      {/* The Apex Platform (was Future Platform Services) */}
      <Section className="border-t border-white/[0.06]">
        <div id="apex-platform" className="scroll-mt-24">
          <div className="relative overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-br from-[oklch(0.14_0.04_252)] to-[oklch(0.08_0.02_252)] p-10 md:p-16">
            <div aria-hidden className="absolute -right-32 -top-32 h-80 w-80 rounded-full bg-primary/20 blur-3xl" />
            <div className="relative max-w-3xl">
              <div className="chip-blue mb-5"><Layers className="h-3.5 w-3.5" /> The Apex Platform</div>
              <h2 className="text-balance text-3xl font-semibold tracking-tight text-silver-bright md:text-5xl">
                Every capability Apex builds becomes part of one connected organization operating system.
              </h2>
              <p className="mt-5 text-pretty text-silver-dim md:text-lg">
                The Apex Platform is the long-term vision your investment compounds into. Every module you adopt — presence, engagement, operations, intelligence — shares one identity layer, one data model, one automation engine, and one executive view. The longer you partner with Apex, the more leverage the platform creates.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <CTAButton to="/ecosystem">See the Ecosystem</CTAButton>
                <CTAButton to="/flow-pillars" variant="ghost">View Flow Pillars</CTAButton>
              </div>
            </div>
          </div>
        </div>
      </Section>

      <Section className="border-t border-white/[0.06] pb-32">
        <div className="mx-auto max-w-2xl rounded-3xl border border-primary/20 bg-gradient-to-br from-[oklch(0.14_0.04_252)] to-[oklch(0.08_0.02_252)] p-10 text-center md:p-14">
          <h2 className="text-3xl font-semibold text-silver-bright md:text-4xl">Not sure where to start?</h2>
          <p className="mx-auto mt-4 max-w-md text-silver-dim">The Discovery Builder maps the right Apex modules to your industry, size, and goals — in under two minutes.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <CTAButton to="/build">Build Your Platform</CTAButton>
            <CTAButton to="/pricing" variant="ghost">View Pricing</CTAButton>
          </div>
        </div>
      </Section>
    </>
  );
}
