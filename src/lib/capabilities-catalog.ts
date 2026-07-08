import {
  Globe, Search, Palette, LayoutTemplate, MousePointerClick, Star,
  PhoneCall, Bot, MessageSquare, Mail, MessagesSquare, CalendarCheck2, ThumbsUp,
  Database, Workflow, CalendarDays, Truck, UserSquare2, UsersRound, Receipt, Settings2,
  LineChart, BarChart3, Activity, TrendingUp, Brain, FileBarChart2,
  Code2, Cpu, Plug, Building2, Smartphone, Zap,
  Cloud, ShieldCheck, MonitorSmartphone, LifeBuoy, KeyRound, Server,
} from "lucide-react";

export type DemoKey =
  | "receptionist"
  | "workflow"
  | "website"
  | "seo"
  | "review"
  | "crm"
  | "dashboard"
  | "scheduling"
  | "process";

export type CapabilityDetail = {
  slug: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  /** Short one-line marketing description (used on cards). */
  body: string;
  /** Plain-English, honest description on the detail page. */
  realTalk: string;
  /** Longer narrative shown on the detail page */
  overview: string;
  /** What's actually included in this module */
  includes: string[];
  /** When this is NOT the right fit — transparency block */
  notFor: string[];
  /** How we build / ship it */
  process: { step: string; detail: string }[];
  /** Honest delivery window */
  timeline: string;
  /** Where it sits in the platform pricing maturity */
  tier: string;
  /** Outcomes the customer can expect */
  outcomes: string[];
  /** 3 honest, specific FAQs */
  faq: { q: string; a: string }[];
  /** Which interactive walkthrough to render (default: "process") */
  demoKey?: DemoKey;
};

export type CapabilityArea = {
  id: string;
  name: string;
  tagline: string;
  icon: React.ComponentType<{ className?: string }>;
  items: CapabilityDetail[];
};

const HONEST_PRICING_NOTE =
  "Apex doesn't publish per-module pricing. Modules are included in maturity-based platform tiers — Starter, Growth, Professional, Enterprise, Platform. Discovery models the right tier for your organization.";

export const capabilityAreas: CapabilityArea[] = [
  // ────────────────────────────────────────────────────────────────────────────
  // DIGITAL PRESENCE
  // ────────────────────────────────────────────────────────────────────────────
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
        realTalk:
          "We don't use page builders, templates, or drag-and-drop platforms. We design and build your site as a real product — typed, version-controlled, tested, and deployed on the same modern stack as the rest of the Apex platform.",
        overview:
          "Your website is the front door to the platform. It should load instantly, look like the brand you want to be, and be wired directly into your CRM and automation layer — so every visitor becomes a tracked, attributable signal, not a lost click.",
        includes: [
          "Custom design system aligned to your brand",
          "Responsive, accessible, SEO-ready architecture",
          "CMS-backed pages for the content you update often",
          "Analytics, tracking, and conversion events wired into the CRM",
        ],
        notFor: [
          "You want a $99/month template you'll edit yourself in a drag-and-drop tool",
          "You're not willing to participate in a 1-hour discovery and content review",
          "You need a brochure site disconnected from your CRM and operations",
        ],
        process: [
          { step: "Discovery", detail: "We map your buyers, offers, and the actions your site needs to drive." },
          { step: "Design", detail: "Custom design system reviewed against real content — not lorem ipsum." },
          { step: "Build", detail: "Engineered on a modern stack, instrumented for analytics from day one." },
          { step: "Launch", detail: "We migrate DNS, redirect old URLs, and watch traffic for the first week." },
        ],
        timeline: "Typically 3–6 weeks from kickoff to launch.",
        tier: "Included from Starter tier and up.",
        outcomes: [
          "A site you're proud to send to enterprise buyers",
          "Faster load times and stronger search visibility",
          "Every form submission lands in the CRM, attributed and routed",
        ],
        faq: [
          { q: "Do we own the code and the content?", a: "Yes. The codebase, design system, and content are yours. You can take everything with you if you ever leave Apex." },
          { q: "Can our team update content without engineering?", a: "Yes. The pages you update often are CMS-backed. Pages with custom logic or layout we update with you on request." },
          { q: "Will SEO carry over from our old site?", a: "We audit the old site first, preserve URLs where it makes sense, and put 301 redirects in place for everything else. Rankings hold." },
        ],
        demoKey: "website",
      },
      {
        slug: "seo-local-discovery",
        icon: Search,
        title: "SEO & Local Discovery",
        body: "Technical SEO, content systems, and local presence engineered to compound.",
        realTalk:
          "We won't promise you page-one rankings in 30 days. SEO is technical hygiene plus consistent content plus time. We do the first two correctly and honestly tell you what month three through twelve actually look like.",
        overview:
          "Search is an engineering problem and a content problem. We treat both with discipline — technical fundamentals, structured data, content systems, and local listings — so your organic footprint compounds month over month instead of flatlining.",
        includes: [
          "Technical SEO audit and remediation",
          "Schema, sitemaps, canonical, and metadata strategy",
          "Local SEO and Google Business Profile optimization",
          "Content production cadence and topic clustering",
        ],
        notFor: [
          "You want guaranteed #1 rankings in 30 days — that's not how Google works",
          "You're unwilling to publish or approve content on a regular cadence",
          "Your business model has no real local or organic search demand",
        ],
        process: [
          { step: "Audit", detail: "Technical, on-page, off-page, and local presence baselined in week one." },
          { step: "Fix the foundation", detail: "Site speed, schema, internal linking, and crawl issues remediated." },
          { step: "Content engine", detail: "Topic clusters and a publishing cadence your team can actually sustain." },
          { step: "Measure", detail: "Monthly rank, traffic, and conversion reporting tied to revenue, not vanity." },
        ],
        timeline: "Foundation fixes ship in 4–6 weeks. Compounding gains over 3–9 months.",
        tier: "Available from Growth tier and up.",
        outcomes: [
          "Higher rankings on the queries that drive revenue",
          "Consistent local visibility across maps and search",
          "Organic pipeline that doesn't depend on ad spend",
        ],
        faq: [
          { q: "How long until we see results?", a: "Technical lift is visible in 4–8 weeks. Content-driven ranking gains take 3–9 months depending on competition." },
          { q: "Do you do link building?", a: "Only earned and editorial links through real content and digital PR. No paid link networks, ever. They get sites penalized." },
          { q: "What about AI-generated content?", a: "We use AI as a research and outline tool — never as a final draft. Every published piece is human-reviewed for accuracy and voice." },
        ],
        demoKey: "seo",
      },
      {
        slug: "brand-identity",
        icon: Palette,
        title: "Brand Identity Systems",
        body: "Logos, type, color, and visual guidelines for organizations that want consistency.",
        realTalk:
          "We build brand systems, not just logos. The output is a documented system your team — and any vendor you ever hire — can apply without making it look off-brand.",
        overview:
          "A brand system is the visual operating system for everything your organization ships. We build identities that work across web, print, product, and field — documented so your team can apply them without us in the loop.",
        includes: [
          "Logo, wordmark, and submark exploration",
          "Color, typography, and spacing tokens",
          "Brand guidelines document",
          "Templates for proposals, social, and email",
        ],
        notFor: [
          "You already have a working brand and just need a quick refresh",
          "You're looking for a one-off logo with no documentation",
          "You want a $200 logo from a marketplace — that's a different product",
        ],
        process: [
          { step: "Discovery", detail: "We interview leadership and customers to find the brand's real voice." },
          { step: "Direction", detail: "Two distinct creative directions presented — you pick one to refine." },
          { step: "Build the system", detail: "Logo, palette, type, spacing, and motion documented as a system." },
          { step: "Roll out", detail: "Templates and guidelines delivered so the team can ship on-brand." },
        ],
        timeline: "Typically 4–8 weeks depending on rounds and stakeholders.",
        tier: "Available as an add-on at every tier.",
        outcomes: [
          "Consistency across every customer touchpoint",
          "A brand buyers take seriously",
          "A system your team can extend on their own",
        ],
        faq: [
          { q: "Do we own the brand and source files?", a: "Yes. You get every source file — Figma, SVG, vector logo files — and a license to use them however you want." },
          { q: "Can you refresh an existing brand instead of starting over?", a: "Yes, brand evolutions are often the right call. We'll be honest about whether you need a refresh or a full rebrand." },
          { q: "Do you do print and packaging?", a: "We design for it and hand off print-ready files. Press runs are usually best with a specialized print vendor." },
        ],
      },
      {
        slug: "landing-pages",
        icon: LayoutTemplate,
        title: "Landing Pages",
        body: "Campaign-grade, conversion-tuned landing surfaces wired to your CRM.",
        realTalk:
          "A landing page is a single tool for a single job — convert a specific audience on a specific offer. We don't build 'multi-purpose' landing pages, because those don't convert.",
        overview:
          "Purpose-built pages for specific audiences, campaigns, and offers — each one tracked, A/B-testable, and connected to your CRM so every lead is captured and attributed.",
        includes: [
          "Audience and offer-specific page design",
          "Form capture wired to the Apex CRM",
          "UTM, attribution, and conversion tracking",
          "Optional A/B testing framework",
        ],
        notFor: [
          "You don't have a defined audience or offer yet — start with strategy first",
          "You want one page for 'everyone' — that's a homepage, not a landing page",
        ],
        process: [
          { step: "Define", detail: "One audience, one offer, one primary action. We refuse to dilute it." },
          { step: "Build", detail: "Designed and shipped within a week of approved copy." },
          { step: "Wire", detail: "Forms route to the CRM with UTM attribution and event tracking." },
          { step: "Iterate", detail: "Live conversion data drives the next round of changes." },
        ],
        timeline: "5–10 business days per page once copy is locked.",
        tier: "Included from Growth tier and up.",
        outcomes: [
          "Higher conversion on paid and outbound traffic",
          "Clean attribution from click to closed deal",
          "Fast iteration on offers without engineering bottlenecks",
        ],
        faq: [
          { q: "Do we need a separate landing page per ad?", a: "Usually one per audience/offer pair. We help you draw the lines so you don't drown in pages." },
          { q: "Can you write the copy?", a: "We collaborate on copy. You know your buyer best — we'll structure and sharpen what you provide." },
          { q: "How do you measure performance?", a: "Conversion rate, cost per lead, and downstream pipeline. Vanity metrics don't appear in reports." },
        ],
      },
      {
        slug: "conversion-optimization",
        icon: MousePointerClick,
        title: "Conversion Optimization",
        body: "Experimentation, analytics, and continuous improvement of every funnel.",
        realTalk:
          "Most 'CRO' is opinion. We do it as experimentation — hypothesis, test, measure, decide. Some experiments will lose. The discipline is shipping enough of them that the winners compound.",
        overview:
          "Conversion isn't a project — it's a practice. We instrument every step of the funnel, prioritize the highest-leverage experiments, and ship measured improvements on a quarterly cadence.",
        includes: [
          "Funnel analytics and event instrumentation",
          "Heatmaps, session replay, and qualitative review",
          "Hypothesis backlog and experiment design",
          "Quarterly conversion improvement cycles",
        ],
        notFor: [
          "Your funnel has fewer than ~1,000 monthly conversions — you need traffic first",
          "You want a one-time 'redesign for conversion' — CRO is ongoing or it isn't real",
        ],
        process: [
          { step: "Instrument", detail: "Every step of the funnel gets clean, reliable analytics." },
          { step: "Prioritize", detail: "Highest-traffic, highest-friction steps are tested first." },
          { step: "Test", detail: "One change at a time, sample-size honest, decision documented." },
          { step: "Compound", detail: "Winners ship permanently; losers teach us something." },
        ],
        timeline: "Ongoing — meaningful lifts typically visible within 2 quarters.",
        tier: "Available from Professional tier and up.",
        outcomes: [
          "Measurable lift on the metrics that matter",
          "Decisions backed by data, not opinions",
          "A funnel that gets sharper every quarter",
        ],
        faq: [
          { q: "How many tests run at once?", a: "Usually 1–2 concurrent on each major surface to keep statistical signal clean." },
          { q: "What if a test loses?", a: "We learn something concrete about your buyer and ship the next test sharper. Losing tests are part of the work." },
          { q: "Do we need a separate analytics tool?", a: "Often the CRM and product analytics we already wire in are enough. We'll only add a tool if it genuinely helps." },
        ],
      },
      {
        slug: "reputation-management",
        icon: Star,
        title: "Reputation Management",
        body: "Review velocity, response automation, and visible social proof.",
        realTalk:
          "We don't write fake reviews and we don't help suppress legitimate negative ones. We automate the request, route responses, and surface the real proof on the pages where it matters.",
        overview:
          "Reviews are the modern referral. We automate the request, route the response, and surface the proof on the pages where buyers decide — turning happy customers into ongoing pipeline.",
        includes: [
          "Automated review requests across SMS and email",
          "Response templates and escalation workflows",
          "Reputation dashboard across Google, Yelp, and verticals",
          "Embedded review widgets on key pages",
        ],
        notFor: [
          "You're hoping to suppress or remove honest negative reviews",
          "You don't yet have customers to ask — focus on delivery first",
        ],
        process: [
          { step: "Trigger", detail: "A completed job or invoice triggers the right request, on the right channel." },
          { step: "Route", detail: "Happy customers go to public review platforms; concerns go to your team first." },
          { step: "Respond", detail: "Templates and approval flows for fast, on-brand responses." },
          { step: "Display", detail: "Real reviews surface on the pages where buyers decide." },
        ],
        timeline: "Live in 1–2 weeks; review velocity grows over 60–90 days.",
        tier: "Included from Growth tier and up.",
        outcomes: [
          "More 5-star reviews, faster",
          "Lower customer acquisition cost",
          "Visible social proof on the pages that matter",
        ],
        faq: [
          { q: "Will you hide negative reviews?", a: "No. We help you respond well and route concerns internally before they become reviews. That's the ethical line." },
          { q: "Which review platforms?", a: "Google Business Profile and the vertical platforms that matter to your buyers. We pick based on where searches actually happen." },
          { q: "What about review gating?", a: "We use Google-compliant routing — every customer gets the chance to leave a public review. Concerns route to you first, never instead." },
        ],
        demoKey: "review",
      },
    ],
  },

  // ────────────────────────────────────────────────────────────────────────────
  // CUSTOMER ENGAGEMENT
  // ────────────────────────────────────────────────────────────────────────────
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
        realTalk:
          "It sounds like a real person, but it is not a real person — and we'll always tell callers that on request. It's tuned to your services, your pricing rules, and the questions you actually get. When it should hand off to a human, it does.",
        overview:
          "An always-on AI voice agent trained on your services, pricing, and intake logic. It greets callers, answers common questions, books appointments, and only escalates to your team when it should.",
        includes: [
          "Custom voice persona and call scripts",
          "Knowledge base trained on your services",
          "Calendar and CRM integration",
          "Live transcripts, call summaries, and routing rules",
        ],
        notFor: [
          "You want a 100% AI experience with no human escalation path",
          "You're unwilling to provide accurate service info and pricing rules",
          "Your calls require live empathy in every interaction (e.g. crisis lines)",
        ],
        process: [
          { step: "Discovery", detail: "We map the calls you actually get and how they should be handled." },
          { step: "Train", detail: "The agent is grounded in your services, pricing, and intake logic." },
          { step: "Test", detail: "We run 50+ test calls with you before a single real one comes through." },
          { step: "Tune", detail: "Weekly review of transcripts for the first month to sharpen edges." },
        ],
        timeline: "2–4 weeks from kickoff to live answering.",
        tier: "Included from Growth tier and up.",
        outcomes: [
          "Zero missed calls — even after hours",
          "Qualified leads booked while you sleep",
          "Lower receptionist and call-center overhead",
        ],
        faq: [
          { q: "Will callers know it's AI?", a: "Yes if they ask. The agent is instructed to disclose honestly. We don't pretend otherwise." },
          { q: "What happens if it can't answer?", a: "It collects the question, books a callback, or warm-transfers to a team member based on rules you set." },
          { q: "Who owns the call data?", a: "You do. Recordings, transcripts, and the trained knowledge base are yours and exportable." },
        ],
        demoKey: "receptionist",
      },
      {
        slug: "ai-phone-systems",
        icon: PhoneCall,
        title: "AI Phone Systems",
        body: "Programmable voice with intelligent escalation paths to your team.",
        realTalk:
          "It's a real phone system — provisioned numbers, routing, recording, the works — with AI woven in where it actually helps. Not an AI demo with a phone number attached.",
        overview:
          "A full programmable phone stack — IVR, routing, recording, and AI handoff — that replaces legacy PBXs and brittle call trees with logic you can actually change.",
        includes: [
          "Provisioned business numbers",
          "Smart IVR and call routing",
          "Recording, transcription, and search",
          "Seamless AI-to-human handoff",
        ],
        notFor: [
          "You're committed to an existing PBX with a long contract — wait it out first",
          "You need on-premise hardware phones with no cloud component",
        ],
        process: [
          { step: "Number plan", detail: "Provision or port numbers; map departments and overflow." },
          { step: "Routing", detail: "Build the call tree once — change it any time without a contractor." },
          { step: "AI layer", detail: "AI receptionist for after-hours, overflow, or first-touch." },
          { step: "Cutover", detail: "Parallel-run with your existing system before fully switching." },
        ],
        timeline: "2–5 weeks depending on porting and number of departments.",
        tier: "Included from Growth tier and up.",
        outcomes: [
          "Faster, smarter call handling",
          "Every conversation captured in the CRM",
          "Phone operations that scale with the team",
        ],
        faq: [
          { q: "Can we port our existing numbers?", a: "Yes, in nearly all cases. Porting takes 2–4 weeks depending on the carrier." },
          { q: "Is it reliable enough for a business that lives on the phone?", a: "Yes. The underlying carrier infrastructure is the same Twilio and Telnyx tier that powers Fortune 500 call centers." },
          { q: "Can the team take calls from a mobile app?", a: "Yes — softphone apps on mobile and desktop, plus existing hardware phones if needed." },
        ],
        demoKey: "receptionist",
      },
      {
        slug: "sms-automation",
        icon: MessageSquare,
        title: "SMS Automation",
        body: "Two-way SMS journeys that follow up until the lead converts.",
        realTalk:
          "SMS is the most-opened channel and the easiest to abuse. We set it up compliant by default — quiet hours, opt-out, frequency caps — because one TCPA complaint costs more than a year of platform.",
        overview:
          "Two-way SMS sequences that nurture, qualify, and convert — without spamming. Each conversation lives in the CRM and triggers downstream automations when intent shifts.",
        includes: [
          "Compliant, branded SMS sending",
          "Two-way conversational threads in the CRM",
          "Trigger-based sequences for nurture and follow-up",
          "Opt-in, opt-out, and quiet-hours handling",
        ],
        notFor: [
          "You want to mass-blast a purchased list — that's illegal and we won't help",
          "You can't reasonably get express written consent from recipients",
        ],
        process: [
          { step: "Registration", detail: "We register your brand and use cases with the carriers (10DLC compliance)." },
          { step: "Sequences", detail: "Build nurture, follow-up, and reminder flows based on real triggers." },
          { step: "Inbox", detail: "Replies route to your team's shared CRM inbox with assignment rules." },
          { step: "Monitor", detail: "Delivery, opt-out, and engagement metrics tracked weekly." },
        ],
        timeline: "2–3 weeks (registration is the longest part).",
        tier: "Included from Growth tier and up.",
        outcomes: [
          "Higher reply rates than email",
          "Leads that don't fall through the cracks",
          "Compliant SMS your team can actually run",
        ],
        faq: [
          { q: "Why does registration take so long?", a: "Carriers (AT&T, T-Mobile, Verizon) require 10DLC brand registration. It's slow but unavoidable for compliant business SMS." },
          { q: "Can we send marketing AND transactional?", a: "Yes, but they're registered as separate use cases with different consent rules. We handle both." },
          { q: "What about MMS and group messages?", a: "MMS supported. Group messaging is generally not — it's a different product and rarely the right tool." },
        ],
      },
      {
        slug: "email-automation",
        icon: Mail,
        title: "Email Automation",
        body: "Lifecycle and outreach automations that run on their own.",
        realTalk:
          "We don't help you spam. We build lifecycle email that earns the open — welcome, onboarding, retention, win-back — on top of the data the CRM already has.",
        overview:
          "Lifecycle email — welcome, onboarding, nurture, retention, win-back — built on top of your CRM data, with deliverability, branding, and analytics handled.",
        includes: [
          "Transactional and lifecycle email design",
          "Deliverability setup (SPF, DKIM, DMARC)",
          "Segmentation driven by CRM signals",
          "Open, click, and reply analytics",
        ],
        notFor: [
          "You want to email purchased lists — that destroys your sender reputation",
          "You don't have a usable customer list or product to email about",
        ],
        process: [
          { step: "Deliverability", detail: "DNS records and warm-up so emails land in inboxes, not spam." },
          { step: "Templates", detail: "Branded, mobile-first templates that match your site." },
          { step: "Journeys", detail: "Lifecycle flows triggered by real CRM events." },
          { step: "Iterate", detail: "Monthly review of open, click, and reply rates per journey." },
        ],
        timeline: "2–4 weeks for the foundation; ongoing journey work afterwards.",
        tier: "Included from Growth tier and up.",
        outcomes: [
          "Email that lands in inboxes, not spam",
          "Customers who stay engaged longer",
          "Revenue from journeys that run themselves",
        ],
        faq: [
          { q: "Do we need a separate email tool like Mailchimp?", a: "No. Sending happens inside the platform on top of providers like Resend or SendGrid. One less subscription." },
          { q: "What about cold outbound?", a: "Cold outbound is a different motion with different rules. We can advise but it usually runs on a separate domain to protect deliverability." },
          { q: "Can our team send manual emails too?", a: "Yes. The CRM supports one-off sends from the contact record with templates and tracking." },
        ],
      },
      {
        slug: "live-chat",
        icon: MessagesSquare,
        title: "Live Chat",
        body: "Web chat with human and AI handoff, fully wired into the CRM.",
        realTalk:
          "Most live chat is unstaffed and worse than no chat at all. We default to an AI first-touch with clear handoff rules — so visitors get an answer, and your team only gets pinged when it matters.",
        overview:
          "On-site chat that starts with AI, hands off to humans when it should, and logs every conversation back to the contact record — so context follows the customer wherever they go.",
        includes: [
          "Embeddable chat widget",
          "AI first-touch with human escalation",
          "Unified inbox shared with SMS and email",
          "CRM contact and conversation logging",
        ],
        notFor: [
          "You have no one and no AI to respond — unstaffed chat is worse than none",
          "Your buyers prefer phone or email; don't force a channel they won't use",
        ],
        process: [
          { step: "Install", detail: "Embed widget on the site; configure branding and triggers." },
          { step: "AI persona", detail: "Train the first-touch agent on your services and FAQs." },
          { step: "Handoff", detail: "Define when chats escalate — and to whom — based on signal." },
          { step: "Tune", detail: "Weekly review of transcripts to improve coverage and routing." },
        ],
        timeline: "1–2 weeks to live; tuning is ongoing.",
        tier: "Included from Growth tier and up.",
        outcomes: [
          "Faster response on the highest-intent visitors",
          "One inbox across every channel",
          "More conversations captured, fewer lost",
        ],
        faq: [
          { q: "Does it work on mobile?", a: "Yes. The widget adapts to mobile and conversations follow visitors across devices." },
          { q: "Can it book appointments?", a: "Yes. The AI can pull live availability and book directly into your calendar." },
          { q: "What if the AI says something wrong?", a: "We instrument every conversation; corrections feed into the knowledge base. The agent is grounded — it won't invent pricing or policies." },
        ],
      },
      {
        slug: "appointment-scheduling",
        icon: CalendarCheck2,
        title: "Appointment Scheduling",
        body: "Online booking, smart routing, reminders, and calendar sync.",
        realTalk:
          "A booking page is easy. A booking system that respects team calendars, service rules, and travel time is the hard part. We build the second.",
        overview:
          "A scheduling layer that respects team calendars, service rules, and travel time — and reminds customers automatically so no-shows go down.",
        includes: [
          "Customer-facing booking pages",
          "Round-robin and skills-based routing",
          "Two-way calendar sync (Google, Microsoft)",
          "Reminders, reschedules, and no-show flows",
        ],
        notFor: [
          "Your scheduling is fully relationship-driven and shouldn't be self-serve",
          "You want a free Calendly link — that's a different product, smaller scope",
        ],
        process: [
          { step: "Map services", detail: "Service types, durations, buffers, and required skills." },
          { step: "Connect calendars", detail: "Two-way sync with Google or Microsoft." },
          { step: "Routing rules", detail: "Round-robin, skills, location, capacity — your call." },
          { step: "Reminders", detail: "SMS/email reminders, reschedules, and no-show automations." },
        ],
        timeline: "2–3 weeks depending on calendar and routing complexity.",
        tier: "Included from Growth tier and up.",
        outcomes: [
          "More booked appointments, fewer no-shows",
          "Less back-and-forth scheduling",
          "Calendars that mirror operational reality",
        ],
        faq: [
          { q: "Can customers reschedule themselves?", a: "Yes. Self-serve reschedule and cancel inside policy windows you set." },
          { q: "Does it handle travel time for field teams?", a: "Yes. Buffer time and travel routing rules ensure your day is bookable, not overbooked." },
          { q: "Multiple locations?", a: "Yes. Customers can pick a location or be auto-routed by ZIP or service area." },
        ],
        demoKey: "scheduling",
      },
      {
        slug: "review-automation",
        icon: ThumbsUp,
        title: "Review Automation",
        body: "Trigger-based review requests that grow your reputation passively.",
        realTalk:
          "We send the request on the right channel at the right moment — once. We don't nag and we don't help you fake reviews. Real velocity comes from doing good work, then asking promptly.",
        overview:
          "The moment a job, appointment, or invoice is marked complete, the customer is asked for a review — through the right channel, at the right time, with the right link.",
        includes: [
          "Trigger-driven review requests",
          "Multi-channel sending (SMS and email)",
          "Smart routing to the right review platform",
          "Reporting on review velocity and rating",
        ],
        notFor: [
          "You want to incentivize or compensate reviews — both violate Google's policies",
          "You want to filter out unhappy customers from the request — that's review gating",
        ],
        process: [
          { step: "Trigger", detail: "A completed job, paid invoice, or closed ticket triggers the ask." },
          { step: "Channel", detail: "SMS or email — whichever the customer responds to." },
          { step: "Link", detail: "Direct link to the right review platform for that customer." },
          { step: "Report", detail: "Weekly review velocity and rating trends." },
        ],
        timeline: "1 week to live once SMS is registered.",
        tier: "Included from Growth tier and up.",
        outcomes: [
          "Reviews compound without manual effort",
          "Higher conversion from search and maps",
          "A real-time view of customer sentiment",
        ],
        faq: [
          { q: "How often do you ask the same customer?", a: "Once per completed job or invoice, with a long cooldown on repeat customers. We never spam." },
          { q: "Can we ask before the job is done?", a: "We don't recommend it. Asking after a real moment of delivery is what produces real 5-star reviews." },
          { q: "What if we get a 1-star review?", a: "You see it immediately and can respond. Negative reviews handled well often convert better than no reviews at all." },
        ],
        demoKey: "review",
      },
    ],
  },

  // ────────────────────────────────────────────────────────────────────────────
  // OPERATIONS PLATFORM
  // ────────────────────────────────────────────────────────────────────────────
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
        realTalk:
          "It's not a generic SaaS CRM. It's the relational core the rest of the Apex platform reads from and writes to. That means it can be shaped to your actual operation — and it means you commit to one system of record.",
        overview:
          "The Apex CRM is the system of record for every lead, contact, organization, project, and dollar. It's not a generic SaaS — it's the relational core the rest of the platform reads from and writes to.",
        includes: [
          "Leads, contacts, and organization records",
          "Projects, deals, and pipeline tracking",
          "Timelines, notes, and activity history",
          "Role-based access and audit logs",
        ],
        notFor: [
          "You're deeply committed to Salesforce or HubSpot and won't migrate",
          "You want a free CRM with a 30-second signup — different product entirely",
        ],
        process: [
          { step: "Map the schema", detail: "We model contacts, orgs, projects, and deals the way you actually work." },
          { step: "Migrate", detail: "Clean import from your existing CRM or spreadsheets." },
          { step: "Roles & access", detail: "Permissions modeled to your org chart." },
          { step: "Wire automations", detail: "Every record change can trigger downstream workflows." },
        ],
        timeline: "2–4 weeks for setup and migration; weeks of value compound after.",
        tier: "Included from Growth tier and up.",
        outcomes: [
          "One place leadership can trust",
          "Cleaner handoffs between sales, ops, and delivery",
          "No more spreadsheets to reconcile",
        ],
        faq: [
          { q: "Can we migrate from HubSpot/Salesforce/GoHighLevel?", a: "Yes. We've done all three. We map fields together and keep your team in sync during the cutover." },
          { q: "What if our data model is unusual?", a: "It usually is — that's the whole point. The Apex CRM is shaped to your operation rather than the reverse." },
          { q: "Do we own and can we export our data?", a: "Yes. Full export at any time. No lock-in beyond the platform contract itself." },
        ],
        demoKey: "crm",
      },
      {
        slug: "workflow-automation",
        icon: Workflow,
        title: "Workflow Automation",
        body: "Custom automations that eliminate intake, dispatch, reminders, and invoicing busywork.",
        realTalk:
          "You'll write fewer manual emails, hit fewer 'send' buttons, and stop forgetting follow-ups. We don't dress up Zapier — this is a real engine inside the platform with retries, logging, and observability.",
        overview:
          "An automation engine that listens to every event in the platform — leads, projects, payments, conversations — and runs the rules your team would otherwise run manually.",
        includes: [
          "20+ trigger types across CRM, billing, and ops",
          "11 action types — email, SMS, tasks, webhooks, more",
          "Conditional logic and approval steps",
          "Run history, retries, and observability",
        ],
        notFor: [
          "Your processes aren't documented yet — automate after you stabilize",
          "You want a no-code playground for non-operators to tinker with production",
        ],
        process: [
          { step: "Audit", detail: "We watch how your team works and find the 10 repeated motions." },
          { step: "Design", detail: "Each rule sketched out with the human escalation paths." },
          { step: "Ship", detail: "Rules live one at a time so we can measure each impact." },
          { step: "Observe", detail: "Run history and alerts so failures are caught, not buried." },
        ],
        timeline: "First rules live in 1–2 weeks; ongoing as new processes mature.",
        tier: "Included from Growth tier and up.",
        outcomes: [
          "Hours of admin work eliminated weekly",
          "Consistent execution on every record",
          "Logic the team can change without engineering",
        ],
        faq: [
          { q: "What if a rule fires incorrectly?", a: "Run history shows exactly what happened. Rules can be paused instantly and rolled back without data loss." },
          { q: "Can we approve before something sends?", a: "Yes. Any rule can include human approval steps before destructive or customer-facing actions." },
          { q: "Do we get notified when rules fail?", a: "Yes. Failures alert the right person; retry logic handles transient errors automatically." },
        ],
        demoKey: "workflow",
      },
      {
        slug: "scheduling",
        icon: CalendarDays,
        title: "Scheduling",
        body: "Online booking, smart routing, and team calendars in one place.",
        realTalk:
          "If calendar Tetris is what makes your business hard, this is for you. If you only book 2 things a week, this is overkill.",
        overview:
          "Team-wide scheduling with rules for service type, availability, and capacity. Designed for organizations whose calendar is the bottleneck of the business.",
        includes: [
          "Team calendars and availability rules",
          "Service-type and duration mapping",
          "Customer-facing booking surfaces",
          "Capacity and utilization reporting",
        ],
        notFor: [
          "You have very few bookings — a simple Calendly is fine",
          "Scheduling is exclusively done by a dispatcher and shouldn't be self-serve",
        ],
        process: [
          { step: "Inventory", detail: "Services, durations, required skills, and capacity rules." },
          { step: "Sync calendars", detail: "Two-way with Google or Microsoft, plus internal calendars." },
          { step: "Booking surfaces", detail: "Customer-facing pages and embedded widgets." },
          { step: "Reporting", detail: "Utilization, no-shows, and capacity dashboards." },
        ],
        timeline: "2–3 weeks; complex routing can extend.",
        tier: "Included from Growth tier and up.",
        outcomes: [
          "Higher booked utilization",
          "Less calendar Tetris for managers",
          "Visibility into where capacity is constrained",
        ],
        faq: [
          { q: "How does this differ from Appointment Scheduling?", a: "Same engine, broader scope — full team scheduling, capacity planning, and ops reporting, not just a booking page." },
          { q: "Can it block off PTO and holidays?", a: "Yes. Team-level and individual blackouts, recurring or one-off." },
          { q: "Does it handle multi-resource bookings?", a: "Yes. A booking can require multiple people, equipment, or a specific location." },
        ],
        demoKey: "scheduling",
      },
      {
        slug: "dispatch",
        icon: Truck,
        title: "Dispatch",
        body: "Job assignment, routing, and field communications, automated.",
        realTalk:
          "Built for organizations whose work happens in the field. If your team isn't going to job sites, you probably don't need this — you need scheduling.",
        overview:
          "Assign jobs based on skills, location, and availability. Push schedules to mobile, update customers automatically, and watch the day unfold on one board.",
        includes: [
          "Job board with status and assignment",
          "Skills- and location-based routing",
          "Customer ETA notifications",
          "Mobile-friendly tech view",
        ],
        notFor: [
          "Your team doesn't do field work — use Scheduling instead",
          "You need offline-first mobile with no signal — possible but a longer build",
        ],
        process: [
          { step: "Map roles & skills", detail: "Who can do what, and where." },
          { step: "Routing rules", detail: "Skills, location, capacity, and priority logic." },
          { step: "Mobile view", detail: "Field teams see today's jobs, routes, and customer info." },
          { step: "Customer comms", detail: "Automated ETA and 'on-the-way' messages." },
        ],
        timeline: "3–6 weeks depending on team size and routing complexity.",
        tier: "Included from Professional tier and up.",
        outcomes: [
          "More jobs completed per day",
          "Fewer angry customers waiting on updates",
          "A clear picture of the day in one view",
        ],
        faq: [
          { q: "Does it work without a native mobile app?", a: "Yes — the mobile-friendly web app covers most field needs. Native app is a custom build if you need it." },
          { q: "Can techs see prior work for a customer?", a: "Yes. The CRM record travels with the job so techs have full context on arrival." },
          { q: "Route optimization?", a: "Yes. Multi-stop routing factoring in service time and traffic." },
        ],
      },
      {
        slug: "customer-portal",
        icon: UserSquare2,
        title: "Customer Portal",
        body: "Branded portal where customers track projects, invoices, and conversations.",
        realTalk:
          "It's where your customers go instead of emailing 'where are we?'. If your work is one-and-done with no follow-up needed, this is overkill.",
        overview:
          "A premium, branded workspace where your customers see their projects, documents, agreements, invoices, and messages — without an email thread in sight.",
        includes: [
          "Project timeline and milestone tracking",
          "Document and agreement signing",
          "Invoice review and payment",
          "Direct messaging with the Apex team",
        ],
        notFor: [
          "Your engagements are one-and-done with nothing to track",
          "Your customers won't actually log in — measure first",
        ],
        process: [
          { step: "Branding", detail: "Portal matches your brand, not ours." },
          { step: "Modules", detail: "Turn on the modules customers actually need." },
          { step: "Invite", detail: "Magic-link invites; no passwords to lose." },
          { step: "Tune", detail: "Watch what customers click and trim what they ignore." },
        ],
        timeline: "Included with platform deployment; live in week 2–3.",
        tier: "Included from Growth tier and up.",
        outcomes: [
          "Customers who feel taken care of",
          "Fewer status-update emails for your team",
          "An experience that matches the price point",
        ],
        faq: [
          { q: "Does it work on mobile?", a: "Yes — fully responsive web. No app required." },
          { q: "Can customers sign documents?", a: "Yes. Built-in e-signature with audit trail." },
          { q: "Can they pay invoices in-portal?", a: "Yes. Stripe or Square integration with ACH and card support." },
        ],
      },
      {
        slug: "team-portal",
        icon: UsersRound,
        title: "Team Portal",
        body: "Employee workspaces for projects, messages, and operational tasks.",
        realTalk:
          "It replaces 'check Slack, then Asana, then email' with one place. Your team has to be willing to actually log in. If they won't, fix that first.",
        overview:
          "The internal workspace for your team — projects they own, messages they need to respond to, tasks they need to ship — scoped to their role and permissions.",
        includes: [
          "Project assignment and progress views",
          "Internal messaging and notifications",
          "Role-based access controls",
          "Activity feed and audit trail",
        ],
        notFor: [
          "Your team is 1–3 people and a shared spreadsheet works",
          "Your team won't adopt new tools — solve that first",
        ],
        process: [
          { step: "Roles", detail: "Define who sees and does what." },
          { step: "Modules", detail: "Turn on the panels each role actually needs." },
          { step: "Onboard", detail: "Walk each role through the day-in-the-life flow." },
          { step: "Tune", detail: "Watch usage; cut what's ignored." },
        ],
        timeline: "Included with platform deployment.",
        tier: "Included from Growth tier and up.",
        outcomes: [
          "Clear ownership across the team",
          "Less context-switching between tools",
          "Operational state visible to leadership",
        ],
        faq: [
          { q: "Can it replace Slack?", a: "For project conversations, yes. For watercooler chat, probably not — and that's fine." },
          { q: "How granular are permissions?", a: "Down to module, record type, and field where it matters." },
          { q: "Audit trail?", a: "Yes. Every action is logged, attributable, and queryable." },
        ],
      },
      {
        slug: "invoicing",
        icon: Receipt,
        title: "Invoicing",
        body: "Quotes, invoices, payment links, and subscriptions — connected to the CRM.",
        realTalk:
          "Invoices that know which CRM record they belong to. Less reconciliation, faster collections, accurate reporting. You'll still need an accountant — we don't do your books.",
        overview:
          "Quoting, invoicing, payments, and subscriptions tied directly to CRM records — so every dollar is attributable to a contact, project, and source.",
        includes: [
          "Quotes and approval flows",
          "Invoices with hosted payment links",
          "Recurring billing and subscriptions",
          "Stripe, Square, and ACH support",
        ],
        notFor: [
          "You need full accounting (GL, journal entries) — pair with QuickBooks/Xero",
          "You only invoice a handful of times a year — simpler tools exist",
        ],
        process: [
          { step: "Connect processor", detail: "Stripe, Square, or both." },
          { step: "Templates", detail: "Branded quotes and invoices that match your site." },
          { step: "Automations", detail: "Reminders, late fees, and receipt flows." },
          { step: "Sync", detail: "Optional sync with QuickBooks/Xero for accounting." },
        ],
        timeline: "1–2 weeks once processor accounts are ready.",
        tier: "Included from Growth tier and up.",
        outcomes: [
          "Faster collections, fewer accounting errors",
          "Subscription revenue without a separate tool",
          "Finance and ops working from the same data",
        ],
        faq: [
          { q: "Does it sync with QuickBooks?", a: "Yes via integration — invoices and payments flow over. Your books stay where your accountant works." },
          { q: "Recurring billing?", a: "Yes. Subscriptions with proration, upgrades/downgrades, and dunning." },
          { q: "Multi-currency?", a: "Yes if your processor supports it." },
        ],
      },
      {
        slug: "internal-operations",
        icon: Settings2,
        title: "Internal Operations",
        body: "Custom modules to model your unique back-office processes.",
        realTalk:
          "Catch-all for the things off-the-shelf tools can't model. We'll be honest about whether your process is genuinely unique or could be solved with existing modules — usually the second.",
        overview:
          "Some processes don't fit a generic SaaS. The Apex platform extends with custom modules — built to model the back-office logic that makes your organization unique.",
        includes: [
          "Bespoke modules modeled to your process",
          "Custom dashboards and reports",
          "Approval, escalation, and SLA logic",
          "Integration with the rest of the platform",
        ],
        notFor: [
          "Your process is standard — use existing modules instead",
          "You want to build software for the sake of building software",
        ],
        process: [
          { step: "Discovery", detail: "Map the process; challenge it where it's accidental complexity." },
          { step: "Design", detail: "Wireframes and data model reviewed with the team that uses it." },
          { step: "Build", detail: "Engineered and tested with real workflows." },
          { step: "Train", detail: "Documentation and runbooks for the team." },
        ],
        timeline: "Scoped per project; typical 4–10 weeks.",
        tier: "Available from Professional tier and up.",
        outcomes: [
          "Software that matches how you actually operate",
          "No more spreadsheets duct-taped to SaaS tools",
          "A platform that bends to you, not the other way",
        ],
        faq: [
          { q: "Will you talk us out of building custom?", a: "Often, yes. Custom is the right answer about 30% of the time. We'll tell you when it isn't." },
          { q: "Who owns the custom code?", a: "You do. It's part of your platform and exports with everything else." },
          { q: "Can we modify it later?", a: "Yes. We change it, or hand off the codebase and runbooks if you want internal control." },
        ],
      },
    ],
  },

  // ────────────────────────────────────────────────────────────────────────────
  // BUSINESS INTELLIGENCE
  // ────────────────────────────────────────────────────────────────────────────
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
        realTalk:
          "Dashboards are only useful if leadership actually checks them. We design for the 30-second glance, not the 10-tab BI tool.",
        overview:
          "Leadership-grade dashboards that pull from every module — pipeline, revenue, ops, and customer health — into one view designed for the people who run the organization.",
        includes: [
          "Cross-module KPI dashboards",
          "Drill-downs to underlying records",
          "Scheduled email and Slack summaries",
          "Role-based dashboard sharing",
        ],
        notFor: [
          "You need full data warehouse and ad-hoc SQL — pair with a real BI tool",
          "You haven't agreed on what KPIs matter — start with that conversation",
        ],
        process: [
          { step: "KPI alignment", detail: "We interview leadership to find the 5–7 numbers that actually matter." },
          { step: "Wire data", detail: "Pull from CRM, billing, ops, and integrations into one model." },
          { step: "Design", detail: "30-second-glance layout; drilldowns only when you ask." },
          { step: "Distribute", detail: "Daily/weekly email or Slack digests, plus live dashboard." },
        ],
        timeline: "2–4 weeks once KPIs are agreed.",
        tier: "Included from Professional tier and up.",
        outcomes: [
          "Faster, better-informed decisions",
          "One source of truth for the leadership team",
          "Operational reality visible in real time",
        ],
        faq: [
          { q: "Can we customize what we see?", a: "Yes. Each leader can have a personalized dashboard with shared underlying data." },
          { q: "Does it work on mobile?", a: "Yes. Designed mobile-first because most leaders check it on a phone." },
          { q: "What about board reporting?", a: "Yes — scheduled PDF/email digests with the metrics your board actually reviews." },
        ],
        demoKey: "dashboard",
      },
      {
        slug: "revenue-analytics",
        icon: TrendingUp,
        title: "Revenue Analytics",
        body: "Pipeline, conversion, retention, and lifetime value at a glance.",
        realTalk:
          "We don't make up numbers. If your CRM data is messy, the analytics will surface that. We clean first, report second.",
        overview:
          "Revenue analytics built on top of your CRM and billing data — pipeline, win rates, retention, LTV, and cohort analysis — without a separate BI project.",
        includes: [
          "Pipeline and forecast views",
          "Win/loss and conversion analytics",
          "Cohort retention and LTV",
          "Source and channel attribution",
        ],
        notFor: [
          "Your CRM data isn't reliable yet — fix data quality first",
          "You want financial reporting (P&L, cash flow) — use accounting software",
        ],
        process: [
          { step: "Data audit", detail: "Validate CRM and billing data quality." },
          { step: "Models", detail: "Build the revenue, retention, and attribution models." },
          { step: "Dashboards", detail: "Surface them in the executive view." },
          { step: "Cadence", detail: "Weekly review process to act on the numbers." },
        ],
        timeline: "3–5 weeks after data quality is verified.",
        tier: "Included from Professional tier and up.",
        outcomes: [
          "Clarity on what's actually driving revenue",
          "Smarter investment in the channels that work",
          "Forecasts you can defend to a board",
        ],
        faq: [
          { q: "Multi-touch attribution?", a: "Yes — first touch, last touch, and weighted models available." },
          { q: "Cohort analysis?", a: "Yes by signup month, source, plan, segment, or any field you care about." },
          { q: "Forecasting?", a: "Yes — pipeline-weighted and trend-based, with confidence ranges." },
        ],
        demoKey: "dashboard",
      },
      {
        slug: "kpi-monitoring",
        icon: Activity,
        title: "KPI Monitoring",
        body: "Health scoring across leads, organizations, projects, and operations.",
        realTalk:
          "Health scores are opinions made visible. We tune them with you and adjust as you learn what actually predicts churn or success.",
        overview:
          "Composite health scores that surface the records — leads, organizations, projects — that need attention before they slip, so the team works on the right things first.",
        includes: [
          "Configurable health scoring",
          "Watchlists and alerting",
          "Trend lines and anomaly detection",
          "Owner-level accountability views",
        ],
        notFor: [
          "You don't yet have enough volume for scoring to be meaningful",
          "You want a single magic 'health number' with no inputs you control",
        ],
        process: [
          { step: "Inputs", detail: "Agree on the signals that genuinely predict health." },
          { step: "Score", detail: "Composite score with weights you can change." },
          { step: "Watch", detail: "Watchlists and alerts so attention goes to the right records." },
          { step: "Iterate", detail: "Tune weights monthly based on actual outcomes." },
        ],
        timeline: "2–3 weeks; tuning continues quarterly.",
        tier: "Included from Professional tier and up.",
        outcomes: [
          "Fewer surprises in QBRs",
          "Earlier intervention on at-risk accounts",
          "A culture that runs on measurable signals",
        ],
        faq: [
          { q: "How is the score computed?", a: "Weighted composite of signals you choose — usage, recency, NPS, support volume, payment health, etc." },
          { q: "Can we change the weights?", a: "Yes, and you should as you learn. The scoring config is transparent and editable." },
          { q: "Does it work for new accounts with little history?", a: "Partially. New accounts use onboarding signals; mature scoring needs ~30–60 days of data." },
        ],
      },
      {
        slug: "forecasting",
        icon: LineChart,
        title: "Forecasting",
        body: "Predictive views of demand, capacity, and revenue runway.",
        realTalk:
          "Forecasts are honest ranges, not single magic numbers. We show confidence bands and the assumptions behind them.",
        overview:
          "Forward-looking views of demand, capacity, and revenue — informed by historical patterns and current pipeline — so planning isn't a guessing game.",
        includes: [
          "Revenue and bookings forecasts",
          "Capacity and utilization planning",
          "Scenario modeling",
          "Variance reporting vs. plan",
        ],
        notFor: [
          "You expect a single point estimate with no uncertainty",
          "You have under ~6 months of history — wait for more data",
        ],
        process: [
          { step: "Baseline", detail: "Historical patterns and seasonality modeled." },
          { step: "Pipeline-weighted", detail: "Current deals factored with stage probabilities." },
          { step: "Scenarios", detail: "Best/expected/worst with assumptions documented." },
          { step: "Review", detail: "Monthly variance review against plan." },
        ],
        timeline: "4–6 weeks once baseline data is clean.",
        tier: "Included from Professional tier and up.",
        outcomes: [
          "Hiring and investment decisions grounded in data",
          "Earlier visibility into demand shifts",
          "A planning rhythm that holds up",
        ],
        faq: [
          { q: "How accurate is it?", a: "Forecasts are ranges. Typical 30-day accuracy within 10–15% once tuned; 90-day wider. We show confidence bands." },
          { q: "Can we model what-ifs?", a: "Yes — scenarios for hiring, pricing, or churn assumptions." },
          { q: "Who can see it?", a: "Role-scoped. Often leadership-only with summarized views shared more broadly." },
        ],
      },
      {
        slug: "ai-decision-support",
        icon: Brain,
        title: "AI Decision Support",
        body: "Custom AI assistants trained on your organization's data and context.",
        realTalk:
          "It's not ChatGPT plugged into your data. It's a retrieval-grounded assistant with permissions and audit logs — it only sees what its user can see, and it cites where answers come from.",
        overview:
          "Private AI assistants trained on your CRM, documents, and operational data — so leadership and operators can ask real questions and get grounded answers, not generic chatbot output.",
        includes: [
          "Private LLM workspace for your data",
          "Retrieval over CRM, docs, and tickets",
          "Role-scoped access and audit logs",
          "Custom prompts for specific workflows",
        ],
        notFor: [
          "Your data isn't yet organized — clean and index first",
          "You want a magic box that thinks for you — humans still decide",
        ],
        process: [
          { step: "Sources", detail: "Identify what data the assistant should read and write." },
          { step: "Index", detail: "Build retrieval over your CRM, documents, and tickets." },
          { step: "Permissions", detail: "Role-scope so users only see what they're allowed to." },
          { step: "Audit", detail: "Every prompt and answer logged for review." },
        ],
        timeline: "4–8 weeks depending on data scope.",
        tier: "Included from Enterprise tier and up.",
        outcomes: [
          "Answers in seconds, not analyst-days",
          "AI that knows your organization, not the internet",
          "A safer way to put LLMs to work",
        ],
        faq: [
          { q: "Does our data train a public model?", a: "No. Your data stays in your tenant and is never used to train shared models." },
          { q: "Which LLMs?", a: "We use the Lovable AI Gateway and route to top models (Claude, GPT, Gemini, Grok) based on the task. No per-model API key sprawl." },
          { q: "What about hallucinations?", a: "Answers are retrieval-grounded with citations. The assistant says 'I don't know' when it doesn't." },
        ],
      },
      {
        slug: "operational-reporting",
        icon: FileBarChart2,
        title: "Operational Reporting",
        body: "Scheduled, exportable reports for finance, ops, and the board.",
        realTalk:
          "Most reports are unread PDFs. We build the ones your finance, ops, and board people actually use — and we cut the ones they don't.",
        overview:
          "Reports that go out on schedule, in the formats finance, ops, and the board actually want — without anyone exporting CSVs at midnight.",
        includes: [
          "Scheduled email and PDF reports",
          "CSV and spreadsheet exports",
          "Board-ready summary packages",
          "Custom report builder",
        ],
        notFor: [
          "You want unlimited ad-hoc SQL — use a real BI tool alongside",
          "You haven't decided who reads what — start with that conversation",
        ],
        process: [
          { step: "Audit", detail: "List every existing report; cut the ones no one reads." },
          { step: "Build", detail: "Templates for finance, ops, leadership, and board." },
          { step: "Schedule", detail: "Daily, weekly, monthly cadences with the right audience." },
          { step: "Iterate", detail: "Quarterly review — keep what's used, kill what's not." },
        ],
        timeline: "2–4 weeks for the core report set.",
        tier: "Included from Professional tier and up.",
        outcomes: [
          "Reporting that runs itself",
          "Consistent numbers across the organization",
          "Reclaimed hours for the operators",
        ],
        faq: [
          { q: "Can we export to Excel?", a: "Yes. Every report has CSV/Excel export." },
          { q: "Custom report builder?", a: "Yes, with role-scoped access so only the right people build/edit." },
          { q: "Can reports drop into Slack?", a: "Yes — scheduled summaries to Slack or Teams as well as email." },
        ],
      },
    ],
  },

  // ────────────────────────────────────────────────────────────────────────────
  // ENGINEERING
  // ────────────────────────────────────────────────────────────────────────────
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
        realTalk:
          "Real engineering — typed, tested, deployed — for the internal tools and member-facing platforms that don't exist off the shelf. We do this because we're a software company first, an agency second.",
        overview:
          "When the catalog doesn't cover it, we build it. Real engineering — typed, tested, deployed — for the internal tools and member-facing platforms that don't exist off the shelf.",
        includes: [
          "Discovery, design, and architecture",
          "Full-stack web and platform engineering",
          "Auth, roles, and audit out of the box",
          "Hosted, monitored, and supported by Apex",
        ],
        notFor: [
          "An existing SaaS already solves it well — buy, don't build",
          "You want a prototype only — we build production-grade by default",
        ],
        process: [
          { step: "Discovery", detail: "Workshop the real problem, not the assumed solution." },
          { step: "Design", detail: "Wireframes, data model, and architecture reviewed with you." },
          { step: "Build", detail: "Typed code, tests, observability — like a real product." },
          { step: "Operate", detail: "We host, monitor, and improve it." },
        ],
        timeline: "Scoped per project; typical 6–16 weeks for an MVP.",
        tier: "Available from Enterprise tier and up.",
        outcomes: [
          "Software shaped to your operation",
          "A long-term partner, not a one-off vendor",
          "Code you own and can extend",
        ],
        faq: [
          { q: "Will you talk us out of building?", a: "Often. If a $50/month SaaS solves it, that's the answer. Custom is for when it genuinely doesn't." },
          { q: "Do we own the code?", a: "Yes. Full source, IP, and documentation. You can take it elsewhere if you ever leave." },
          { q: "Open source?", a: "Up to you. We can keep it private or release pieces as OSS." },
        ],
      },
      {
        slug: "ai-systems",
        icon: Cpu,
        title: "AI Systems",
        body: "Specialized AI agents and pipelines tailored to your operation.",
        realTalk:
          "We ship AI that earns its line item. Demo-quality AI is everywhere. Production AI — with evals, guardrails, and cost monitoring — is the actual work.",
        overview:
          "Production AI — agents, pipelines, evaluators, and guardrails — built for specific operational outcomes, not demos. We ship AI that earns its line item.",
        includes: [
          "Agent and pipeline design",
          "Tooling, retrieval, and memory layers",
          "Evaluation harnesses and guardrails",
          "Cost, latency, and quality monitoring",
        ],
        notFor: [
          "You want a chatbot to slap on a homepage — that's not what we do",
          "Your use case has no clear success metric — define one first",
        ],
        process: [
          { step: "Use case", detail: "Specific outcome with a measurable success metric." },
          { step: "Prototype", detail: "Quick e2e to validate feasibility." },
          { step: "Evals", detail: "Build a test set and run it on every change." },
          { step: "Ship", detail: "Production deployment with cost, latency, and quality alerts." },
        ],
        timeline: "6–12 weeks for a production-ready system.",
        tier: "Available from Enterprise tier and up.",
        outcomes: [
          "AI that performs in production, not just demos",
          "Measurable impact on cost or throughput",
          "Safe deployment with real oversight",
        ],
        faq: [
          { q: "Which models do you use?", a: "Whichever performs best on your evals. We route through the Lovable AI Gateway so we can swap without re-plumbing." },
          { q: "Data privacy?", a: "Your data stays in your tenant. We use enterprise-grade providers with no training on customer data." },
          { q: "What about cost?", a: "Monitored continuously. We architect for cost from day one — caching, routing, and fallbacks included." },
        ],
      },
      {
        slug: "api-integrations",
        icon: Plug,
        title: "API Integrations",
        body: "Connect Apex to anything — ERPs, payment processors, vertical SaaS.",
        realTalk:
          "Integrations are 80% edge cases. We treat them as real engineering projects with retries, observability, and reconciliation — not a Zapier zap.",
        overview:
          "Bidirectional, observable integrations between Apex and the systems you can't (or shouldn't) replace — ERPs, vertical SaaS, payment processors, vendor APIs.",
        includes: [
          "OAuth and API key management",
          "Bidirectional data sync",
          "Webhooks and event bridging",
          "Sync history, retries, and alerts",
        ],
        notFor: [
          "The vendor has no API — we can't conjure one",
          "You want a one-time CSV import — that's a migration, not an integration",
        ],
        process: [
          { step: "Spec", detail: "What syncs in which direction, with what conflict rules." },
          { step: "Build", detail: "Engineered with retries, idempotency, and observability." },
          { step: "Reconcile", detail: "Periodic reconciliation runs catch drift." },
          { step: "Monitor", detail: "Alerts on failures, latency, and data anomalies." },
        ],
        timeline: "2–6 weeks per integration depending on complexity.",
        tier: "Available from Professional tier and up.",
        outcomes: [
          "Systems that finally talk to each other",
          "Less manual data entry and reconciliation",
          "Confidence the data is consistent",
        ],
        faq: [
          { q: "Which vendors have you integrated with?", a: "Stripe, QuickBooks, HubSpot, Salesforce, ServiceTitan, Twilio, Google, Microsoft, and dozens more. We've built custom ones too." },
          { q: "Real-time or batch?", a: "Real-time where possible (webhooks), batch where the vendor doesn't support it." },
          { q: "What happens if the vendor changes their API?", a: "We monitor for it and update — it's part of the platform agreement, not a separate ticket." },
        ],
      },
      {
        slug: "internal-platforms",
        icon: Building2,
        title: "Internal Platforms",
        body: "Multi-tenant internal apps for distributed teams and franchises.",
        realTalk:
          "If you run 5+ locations, franchises, or sub-brands, this is for you. Below that, separate workspaces are simpler.",
        overview:
          "Multi-tenant platforms for organizations with franchises, locations, or partners — one codebase, scoped data, branded experiences.",
        includes: [
          "Multi-tenant architecture",
          "Per-tenant branding and configuration",
          "Roll-up reporting across tenants",
          "Tenant-level access and billing",
        ],
        notFor: [
          "You have one location and one team — overkill",
          "Your tenants need totally different feature sets — separate products may be better",
        ],
        process: [
          { step: "Tenancy model", detail: "Schema and access architecture that scales." },
          { step: "Branding", detail: "Per-tenant theme, domain, and configuration." },
          { step: "Roll-ups", detail: "Cross-tenant reporting for HQ." },
          { step: "Onboarding", detail: "Self-serve tenant provisioning where appropriate." },
        ],
        timeline: "10–20 weeks depending on scope.",
        tier: "Available from Enterprise tier and up.",
        outcomes: [
          "Consistent operations across locations",
          "Visibility into the whole network",
          "A platform that scales with the org",
        ],
        faq: [
          { q: "Can each tenant have its own domain?", a: "Yes. Custom domains per tenant with TLS handled." },
          { q: "Can tenants be billed independently?", a: "Yes. Per-tenant billing with central admin override." },
          { q: "Can we white-label?", a: "Yes — fully white-label with your brand, not ours." },
        ],
      },
      {
        slug: "mobile-apps",
        icon: Smartphone,
        title: "Mobile Apps",
        body: "Native and cross-platform mobile experiences wired into your data.",
        realTalk:
          "We're honest about when you don't need an app. For most service businesses, a great mobile web experience beats a rarely-installed native app. When you do need native, we build it properly.",
        overview:
          "Mobile experiences for field teams, customers, or members — wired into the same data and identity layer as the rest of the platform.",
        includes: [
          "Cross-platform or native builds",
          "Offline-friendly data sync",
          "Push notifications and deep links",
          "App store deployment and updates",
        ],
        notFor: [
          "A mobile-friendly web app would solve it just as well",
          "You haven't validated demand — start with PWA first",
        ],
        process: [
          { step: "Decide native vs web", detail: "Honest call on whether you actually need an app." },
          { step: "Design", detail: "Native patterns, not a web wrapper." },
          { step: "Build", detail: "React Native or true native, depending on requirements." },
          { step: "Ship", detail: "App store submission, updates, and crash monitoring." },
        ],
        timeline: "12–20 weeks for v1; ongoing for updates.",
        tier: "Available from Enterprise tier and up.",
        outcomes: [
          "Field teams who can work anywhere",
          "Customers who carry your brand in their pocket",
          "A mobile experience that matches the web",
        ],
        faq: [
          { q: "iOS, Android, or both?", a: "Both, almost always. Cross-platform with React Native unless you genuinely need native." },
          { q: "App Store approval?", a: "We handle submission, review responses, and policy updates as part of the build." },
          { q: "Push notifications?", a: "Yes. With user-level preferences and topic-based routing." },
        ],
      },
      {
        slug: "automation-engines",
        icon: Zap,
        title: "Automation Engines",
        body: "Event-driven engines that power complex business logic at scale.",
        realTalk:
          "This is the layer above Workflow Automation — when 'if X then Y' isn't enough and you need real event sourcing, state machines, and durable queues. Most orgs never need it. The ones that do, need it badly.",
        overview:
          "When workflow automation isn't enough, we build engines — event-driven systems with state machines, queues, and observability — to run the most critical business logic.",
        includes: [
          "Event sourcing and state machines",
          "Durable queues and retries",
          "Observability and alerting",
          "SLA-grade reliability",
        ],
        notFor: [
          "Standard workflow automation covers it — start there",
          "Your team has no engineering capacity to maintain it long-term",
        ],
        process: [
          { step: "Model the domain", detail: "Events, states, transitions, and invariants." },
          { step: "Design", detail: "Architecture review with you and the team that owns ops." },
          { step: "Build", detail: "Engineered with the discipline of a real distributed system." },
          { step: "Operate", detail: "We monitor and support it." },
        ],
        timeline: "Scoped per project; typical 10–20 weeks.",
        tier: "Available from Platform tier.",
        outcomes: [
          "Business logic that runs reliably at scale",
          "Visibility into every state transition",
          "Confidence in mission-critical workflows",
        ],
        faq: [
          { q: "When do we need this vs. Workflow Automation?", a: "When the logic has long-running state, exactly-once requirements, or compliance audit trails. We'll be honest." },
          { q: "Can we self-host?", a: "Possible. Most clients prefer Apex-hosted with full SLA coverage." },
          { q: "What's the SLA?", a: "Negotiated per engagement; typical 99.9% with documented runbooks." },
        ],
      },
    ],
  },

  // ────────────────────────────────────────────────────────────────────────────
  // INFRASTRUCTURE
  // ────────────────────────────────────────────────────────────────────────────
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
        realTalk:
          "We don't run our own data center. We use modern cloud providers (Cloudflare, AWS) at the edge and manage the operational layer for you.",
        overview:
          "Global edge hosting with managed deployments, preview environments, and zero-downtime releases — the same operational quality the best software companies expect.",
        includes: [
          "Global edge network",
          "Preview environments per branch",
          "Zero-downtime deployments",
          "Custom domains and TLS",
        ],
        notFor: [
          "You require on-prem hosting — different conversation entirely",
          "You insist on a specific cloud you currently own — we can advise but won't take it on",
        ],
        process: [
          { step: "Provision", detail: "Production, staging, and preview environments." },
          { step: "Pipeline", detail: "CI/CD with automated tests and zero-downtime deploys." },
          { step: "Domains", detail: "Custom domains and TLS handled." },
          { step: "Monitor", detail: "Uptime, latency, and error monitoring from day one." },
        ],
        timeline: "Set up in week 1 of any platform deployment.",
        tier: "Included in every tier.",
        outcomes: [
          "Fast experiences for every region",
          "Safe deploys, easy rollbacks",
          "Infrastructure your team doesn't have to think about",
        ],
        faq: [
          { q: "Where is the data hosted?", a: "Primary regions in US-East and US-West with global edge caching. Regional control available for compliance use cases." },
          { q: "Uptime guarantee?", a: "99.9% target; underlying providers offer 99.99%. We monitor and post status publicly." },
          { q: "Can we host on our own AWS/GCP?", a: "Possible for Enterprise/Platform tiers. We'll be honest about whether it's worth the operational complexity." },
        ],
      },
      {
        slug: "security",
        icon: ShieldCheck,
        title: "Security",
        body: "RLS, audit logging, secret management, and security reviews on every build.",
        realTalk:
          "We're not SOC 2 certified yet — we'll tell you that upfront. We build to the controls auditors look for, and we'll commit to a certification timeline if your buyer requires it.",
        overview:
          "Security isn't a checkbox at the end — it's built in. Row-level security, audit logs, secret management, and security review are part of every Apex engagement.",
        includes: [
          "Row-level security on every table",
          "Audit logs across the platform",
          "Secret and key management",
          "Security reviews on releases",
        ],
        notFor: [
          "You require a current SOC 2 / HIPAA cert today — we'd refer you elsewhere or commit to a timeline",
          "You expect 'security' as a magic word with no operational discipline behind it",
        ],
        process: [
          { step: "Threat model", detail: "Document what we're protecting and from whom." },
          { step: "Controls", detail: "RLS, secrets, identity, and audit as defaults." },
          { step: "Review", detail: "Security pass on every release." },
          { step: "Respond", detail: "Documented incident response and disclosure process." },
        ],
        timeline: "Built in from day one; ongoing for the life of the platform.",
        tier: "Included in every tier.",
        outcomes: [
          "A platform you can defend to a security team",
          "Clear answers when auditors ask",
          "Lower exposure across the stack",
        ],
        faq: [
          { q: "Are you SOC 2 certified?", a: "Not yet. We build to SOC 2 controls and will commit to a certification timeline for clients who need it." },
          { q: "HIPAA?", a: "We can architect to HIPAA requirements with a BAA from underlying providers, but we don't claim HIPAA certification on our own." },
          { q: "Penetration testing?", a: "Annual third-party pentest is standard at Enterprise tier. Available as an add-on otherwise." },
        ],
      },
      {
        slug: "monitoring",
        icon: MonitorSmartphone,
        title: "Monitoring",
        body: "Application, infrastructure, and uptime observability on one pane.",
        realTalk:
          "We see issues before customers do — most of the time. When we don't, you'll know we missed it. Honesty is more useful than pretending we're infallible.",
        overview:
          "Application performance, infrastructure health, and uptime — observed in one place — so we see issues before customers do.",
        includes: [
          "Application performance monitoring",
          "Infrastructure metrics and logs",
          "Synthetic uptime checks",
          "On-call alerting",
        ],
        notFor: [
          "You don't want to be alerted when something breaks at 2am",
          "You want zero-cost observability — quality monitoring isn't free",
        ],
        process: [
          { step: "Instrument", detail: "Metrics, logs, and traces from every layer." },
          { step: "Alert", detail: "Thresholds tuned to actual user impact." },
          { step: "On-call", detail: "Apex on-call by default; client on-call if requested." },
          { step: "Postmortems", detail: "Real postmortems for real incidents — no blame, all learning." },
        ],
        timeline: "Set up in week 1; alerts tune over the first 30 days.",
        tier: "Included in every tier.",
        outcomes: [
          "Issues caught before customers feel them",
          "Faster mean time to resolution",
          "Operational confidence",
        ],
        faq: [
          { q: "What tools do you use?", a: "A combination of Sentry, provider-native monitoring (Cloudflare, Supabase), and custom dashboards. No noise, just signal." },
          { q: "Will we get alerted too?", a: "Optionally. By default Apex handles alerts; you can opt into a shared on-call." },
          { q: "Status page?", a: "Yes — public status page reflecting real uptime, not marketing." },
        ],
      },
      {
        slug: "disaster-recovery",
        icon: LifeBuoy,
        title: "Disaster Recovery",
        body: "Automated backups, restore drills, and recovery runbooks.",
        realTalk:
          "Backups are useless if you never test them. We run restore drills on a schedule and write down the recovery times so they're real, not theoretical.",
        overview:
          "Backups that are tested, runbooks that are rehearsed, and recovery times that are written down — so when something goes wrong, recovery is boring.",
        includes: [
          "Automated, encrypted backups",
          "Periodic restore drills",
          "Documented recovery runbooks",
          "Defined RPO and RTO targets",
        ],
        notFor: [
          "You only want backups as a checkbox — untested backups are worthless",
          "You insist on physical tapes — we'd refer you to an enterprise managed service",
        ],
        process: [
          { step: "Backup schedule", detail: "Continuous for the database; periodic for files and configs." },
          { step: "Encryption", detail: "Encrypted at rest and in transit, with key rotation." },
          { step: "Drill", detail: "Quarterly restore drills with documented timings." },
          { step: "Runbooks", detail: "Step-by-step recovery docs that anyone on-call can follow." },
        ],
        timeline: "Set up in week 1; drills quarterly.",
        tier: "Included in every tier.",
        outcomes: [
          "Confidence the data is safe",
          "Recovery that actually works when tested",
          "A story you can tell a board or auditor",
        ],
        faq: [
          { q: "What's the RPO/RTO?", a: "Default RPO ~5 minutes (continuous DB backups); RTO under 2 hours for total restore. Better targets available at higher tiers." },
          { q: "Where are backups stored?", a: "Geographically separate from production. Encrypted and versioned." },
          { q: "Can we get a copy of our backups?", a: "Yes. On request or on schedule." },
        ],
      },
      {
        slug: "identity-management",
        icon: KeyRound,
        title: "Identity Management",
        body: "SSO, role-based access, and lifecycle management.",
        realTalk:
          "Most security incidents start with stale access. We manage onboarding, offboarding, and access changes as a real lifecycle, not a one-time setup.",
        overview:
          "Identity is the foundation of the platform — SSO, roles, invitations, and offboarding — managed centrally so access reflects the org chart in real time.",
        includes: [
          "Single sign-on options",
          "Role-based access controls",
          "Invite, suspend, and offboard flows",
          "Audit trail on access changes",
        ],
        notFor: [
          "You require AD federation but won't share a directory connection — possible but slow",
          "You want no logins at all — you do, you just don't realize it yet",
        ],
        process: [
          { step: "Identity provider", detail: "Connect Google, Microsoft, or SAML SSO." },
          { step: "Role model", detail: "Map roles to your org chart, not generic 'admin/user'." },
          { step: "Lifecycle", detail: "Invitation, suspension, and offboarding flows." },
          { step: "Audit", detail: "Every access change logged and queryable." },
        ],
        timeline: "Built in from day one; SSO live in 1–2 weeks of platform deployment.",
        tier: "SSO from Professional tier; basic identity in every tier.",
        outcomes: [
          "The right people see the right things",
          "Clean offboarding when people leave",
          "Identity that scales with the team",
        ],
        faq: [
          { q: "Which SSO providers?", a: "Google Workspace, Microsoft 365, Okta, and generic SAML/OIDC providers." },
          { q: "MFA?", a: "Yes — required by default for admin roles, available for all." },
          { q: "Offboarding?", a: "Single action revokes access across every module and integration." },
        ],
      },
      {
        slug: "managed-infrastructure",
        icon: Server,
        title: "Managed Infrastructure",
        body: "We own the uptime so your team owns the outcomes.",
        realTalk:
          "No infra team required on your side. We do the patching, scaling, and on-call. You do the business.",
        overview:
          "Apex owns the infrastructure — provisioning, patching, scaling, on-call — so your team can focus on the work that actually moves the organization forward.",
        includes: [
          "Provisioning and capacity planning",
          "Patching and upgrades",
          "Scaling and cost optimization",
          "On-call and incident response",
        ],
        notFor: [
          "You have a strong internal infra team you'd rather use",
          "You require co-management with deep change-control processes — possible at Enterprise+",
        ],
        process: [
          { step: "Provision", detail: "Capacity sized to your real traffic, not theoretical." },
          { step: "Patch", detail: "Security and dependency updates on a managed cadence." },
          { step: "Scale", detail: "Auto-scale where it makes sense; manual where it doesn't." },
          { step: "Respond", detail: "Apex on-call with documented escalation to you." },
        ],
        timeline: "Live from day one of platform deployment.",
        tier: "Included in every tier.",
        outcomes: [
          "No infra team required",
          "Predictable cost and performance",
          "A partner accountable for uptime",
        ],
        faq: [
          { q: "What's covered by 'on-call'?", a: "Production outages, security incidents, and platform-blocking bugs. Feature requests go through the normal cadence." },
          { q: "Can we see infrastructure costs?", a: "Yes. Infrastructure costs are documented and reviewable at every billing cycle." },
          { q: "Disaster scenarios?", a: "Covered by the Disaster Recovery program — backups, drills, and documented RTO/RPO." },
        ],
      },
    ],
  },
];

// Public/marketing slug aliases → canonical catalog slug.
// Keeps human-friendly service URLs (e.g. /services/brand-identity-systems)
// mapping onto the real capability record.
export const SERVICE_SLUG_ALIASES: Record<string, string> = {
  "brand-identity-systems": "brand-identity",
  "crm-lead-management": "crm",
  "crm-workflows": "crm",
  "lead-management": "crm",
  "customer-communication": "sms-automation",
  "customer-communications": "sms-automation",
  "ai-communication": "sms-automation",
  "ai-automation": "ai-systems",
  "ai-phone": "ai-phone-systems",
  "business-automation": "workflow-automation",
  "business-operations-platform": "internal-operations",
  "operations-platform": "internal-operations",
  "digital-growth": "seo-local-discovery",
  "analytics-reporting": "operational-reporting",
  "analytics-and-reporting": "operational-reporting",
  "team-inbox": "team-portal",
  "appointments": "appointment-scheduling",
};

export function resolveServiceSlug(slug: string): string {
  return SERVICE_SLUG_ALIASES[slug] ?? slug;
}

export function getCapabilityBySlug(slug: string) {
  const canonical = resolveServiceSlug(slug);
  for (const area of capabilityAreas) {
    const item = area.items.find((i) => i.slug === canonical);
    if (item) return { area, item };
  }
  return null;
}

export function getAllCapabilitySlugs() {
  return capabilityAreas.flatMap((a) => a.items.map((i) => i.slug));
}

/**
 * Curated cross-area "related capabilities" graph. Each capability points to
 * 3–4 other modules a visitor would naturally want to explore next — the
 * connective tissue that makes the platform feel like one ecosystem rather
 * than a menu of services. When a slug is missing here, the detail page
 * falls back to same-area siblings.
 */
export const RELATED_CAPABILITIES: Record<string, string[]> = {
  // Digital Presence
  "website-development": ["seo-local-discovery", "brand-identity", "conversion-optimization", "ai-receptionist"],
  "seo-local-discovery": ["website-development", "landing-pages", "reputation-management", "revenue-analytics"],
  "brand-identity": ["website-development", "landing-pages", "conversion-optimization", "reputation-management"],
  "landing-pages": ["website-development", "seo-local-discovery", "conversion-optimization", "email-automation"],
  "conversion-optimization": ["landing-pages", "website-development", "revenue-analytics", "sms-automation"],
  "reputation-management": ["review-automation", "seo-local-discovery", "ai-receptionist", "crm"],

  // Customer Engagement
  "ai-receptionist": ["appointment-scheduling", "crm", "sms-automation", "workflow-automation"],
  "ai-phone-systems": ["ai-receptionist", "sms-automation", "crm", "workflow-automation"],
  "sms-automation": ["email-automation", "crm", "workflow-automation", "ai-receptionist"],
  "email-automation": ["sms-automation", "crm", "workflow-automation", "landing-pages"],
  "live-chat": ["ai-receptionist", "crm", "customer-portal", "sms-automation"],
  "appointment-scheduling": ["ai-receptionist", "crm", "dispatch", "workflow-automation"],
  "review-automation": ["reputation-management", "crm", "sms-automation", "seo-local-discovery"],

  // Operations Platform
  "crm": ["workflow-automation", "appointment-scheduling", "customer-portal", "revenue-analytics"],
  "workflow-automation": ["crm", "sms-automation", "email-automation", "automation-engines"],
  "scheduling": ["appointment-scheduling", "dispatch", "team-portal", "crm"],
  "dispatch": ["scheduling", "team-portal", "crm", "mobile-apps"],
  "customer-portal": ["crm", "invoicing", "appointment-scheduling", "identity-management"],
  "team-portal": ["crm", "scheduling", "dispatch", "internal-operations"],
  "invoicing": ["crm", "customer-portal", "revenue-analytics", "workflow-automation"],
  "internal-operations": ["workflow-automation", "team-portal", "api-integrations", "custom-software"],

  // Business Intelligence
  "executive-dashboards": ["revenue-analytics", "kpi-monitoring", "ai-decision-support", "operational-reporting"],
  "revenue-analytics": ["executive-dashboards", "forecasting", "crm", "conversion-optimization"],
  "kpi-monitoring": ["executive-dashboards", "operational-reporting", "revenue-analytics", "ai-decision-support"],
  "forecasting": ["revenue-analytics", "ai-decision-support", "executive-dashboards", "kpi-monitoring"],
  "ai-decision-support": ["executive-dashboards", "forecasting", "revenue-analytics", "ai-systems"],
  "operational-reporting": ["executive-dashboards", "kpi-monitoring", "revenue-analytics", "crm"],

  // Engineering
  "custom-software": ["api-integrations", "internal-platforms", "ai-systems", "automation-engines"],
  "ai-systems": ["custom-software", "ai-decision-support", "automation-engines", "api-integrations"],
  "api-integrations": ["custom-software", "workflow-automation", "crm", "automation-engines"],
  "internal-platforms": ["custom-software", "team-portal", "api-integrations", "ai-systems"],
  "mobile-apps": ["custom-software", "team-portal", "dispatch", "api-integrations"],
  "automation-engines": ["workflow-automation", "api-integrations", "ai-systems", "custom-software"],

  // Infrastructure
  "cloud-hosting": ["security", "monitoring", "disaster-recovery", "managed-infrastructure"],
  "security": ["identity-management", "monitoring", "cloud-hosting", "disaster-recovery"],
  "monitoring": ["cloud-hosting", "security", "disaster-recovery", "managed-infrastructure"],
  "disaster-recovery": ["cloud-hosting", "security", "monitoring", "managed-infrastructure"],
  "identity-management": ["security", "customer-portal", "team-portal", "cloud-hosting"],
  "managed-infrastructure": ["cloud-hosting", "security", "monitoring", "disaster-recovery"],
};

/** Resolve a slug's curated related capabilities to full detail + area records. */
export function getRelatedCapabilities(slug: string) {
  const canonical = resolveServiceSlug(slug);
  const slugs = RELATED_CAPABILITIES[canonical] ?? [];
  const out: { item: CapabilityDetail; area: CapabilityArea }[] = [];
  for (const s of slugs) {
    const found = getCapabilityBySlug(s);
    if (found) out.push({ item: found.item, area: found.area });
  }
  return out;
}

export { HONEST_PRICING_NOTE };


