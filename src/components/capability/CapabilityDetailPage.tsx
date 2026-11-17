import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeft, ArrowUpRight, CheckCircle2, AlertCircle, Sparkles, Calendar, Layers,
  Plus, Minus, Mail, Compass,
  AlertTriangle, ShieldCheck, HandshakeIcon, Gauge, TrendingUp, Clock, DollarSign,
  Building2, HeartHandshake, Church, Stethoscope, GraduationCap, Landmark, Factory,
  Target,
} from "lucide-react";
import { CTAButton, Section } from "@/components/site/Section";
import {
  HONEST_PRICING_NOTE,
  getRelatedCapabilities,
  type CapabilityDetail,
  type CapabilityArea,
} from "@/lib/capabilities-catalog";
import { CapabilityInteractive } from "@/components/capability/CapabilityInteractive";
import { ProofStrip } from "@/components/site/ProofStrip";

type Props = {
  item: CapabilityDetail;
  area: CapabilityArea;
  /** Route prefix for internal links (e.g. "/services" or "/capabilities"). */
  basePath: "/services" | "/capabilities";
  /** Where the "back" link points (usually the index of `basePath`). */
  indexPath: string;
  indexLabel: string;
};

export function CapabilityDetailPage({ item, area, basePath, indexPath, indexLabel }: Props) {
  const Icon = item.icon;
  const curated = getRelatedCapabilities(item.slug);
  const related = curated.length > 0
    ? curated.slice(0, 4)
    : area.items
        .filter((i) => i.slug !== item.slug)
        .slice(0, 4)
        .map((i) => ({ item: i, area }));

  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden border-b border-white/[0.06]">
        <div aria-hidden className="pointer-events-none absolute inset-0 [background:var(--gradient-hero)] opacity-60" />
        <div aria-hidden className="pointer-events-none absolute inset-0 grid-bg" />
        <div className="container-page relative pt-14 pb-12 md:pt-20 md:pb-16">
          <Link to={indexPath} className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.16em] text-silver-dim hover:text-silver-bright">
            <ArrowLeft className="h-3.5 w-3.5" /> {indexLabel}
          </Link>
          <div className="mt-6 grid items-start gap-8 lg:grid-cols-[1.4fr_1fr]">
            <div>
              <div className="chip mb-4 inline-flex">
                <area.icon className="h-3.5 w-3.5" /> {area.name}
              </div>
              <div className="flex items-start gap-5">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10 text-primary">
                  <Icon className="h-7 w-7" />
                </div>
                <div>
                  <h1 className="text-balance font-display text-4xl font-semibold leading-tight text-silver-bright md:text-5xl">
                    {item.title}
                  </h1>
                  <p className="mt-4 max-w-2xl text-pretty text-lg leading-relaxed text-silver-dim">
                    {item.body}
                  </p>
                  <Link
                    to="/contact"
                    search={{ service: item.slug, from: `/services/${item.slug}` }}
                    className="mt-5 inline-flex rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90"
                  >
                    Request a quote
                  </Link>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5">
              <div className="text-xs uppercase tracking-[0.16em] text-primary/80">At a glance</div>
              <dl className="mt-4 space-y-3 text-sm">
                <Fact icon={Calendar} label="Timeline" value={item.timeline} />
                <Fact icon={Layers} label="Pricing" value="Quoted for your project" />
                <Fact icon={Compass} label="Inside" value={`${area.name}`} />
              </dl>
            </div>
          </div>
        </div>
      </section>

      {/* PROBLEM — the operational pain this capability resolves */}
      <Section className="!pb-0">
        <div className="rounded-2xl border border-amber-400/20 bg-amber-400/[0.03] p-6 md:p-10">
          <div className="grid gap-8 lg:grid-cols-[280px_1fr]">
            <div>
              <div className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-amber-300/90">
                <AlertTriangle className="h-3.5 w-3.5" /> The problem
              </div>
              <h2 className="mt-3 font-display text-2xl font-semibold text-silver-bright">
                Where organizations lose ground without {item.title.toLowerCase()}.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-silver-dim">
                Most organizations don't fail here because their team isn't working hard enough. They fail here because the work has outgrown the tools they inherited. {area.name.toLowerCase()} is where that friction shows up first.
              </p>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2">
              {[
                "Signals get lost between disconnected tools — nothing has one place to live.",
                "Team members duplicate work because no single source of truth exists.",
                "Leadership can't see what's actually happening in real time.",
                "The people you serve feel the gap before you do.",
              ].map((line) => (
                <li
                  key={line}
                  className="flex items-start gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] p-4 text-sm leading-relaxed text-silver"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Section>


      <Section className="!pb-0">
        <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
          <div className="rounded-2xl border border-primary/20 bg-primary/[0.04] p-6 md:p-8">
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-primary/80">
              <Sparkles className="h-3.5 w-3.5" /> Straight talk
            </div>
            <p className="mt-3 text-pretty text-lg leading-relaxed text-silver-bright">
              {item.realTalk}
            </p>
          </div>
          <div className="rounded-2xl border border-white/[0.07] bg-white/[0.015] p-6 md:p-8">
            <div className="text-xs uppercase tracking-[0.18em] text-silver-dim">Overview</div>
            <p className="mt-3 text-pretty leading-relaxed text-silver">{item.overview}</p>
          </div>
        </div>
      </Section>

      <Section>
        <CapabilityInteractive item={item} />
      </Section>

      <Section className="!pt-0">
        <div className="grid gap-5 lg:grid-cols-3">
          <Panel label="What's included" tone="primary"
            items={item.includes.map((t) => ({ text: t, icon: CheckCircle2 }))} />
          <Panel label="When this is NOT for you" tone="warn"
            items={item.notFor.map((t) => ({ text: t, icon: AlertCircle }))} />
          <Panel label="Outcomes" tone="primary"
            items={item.outcomes.map((t) => ({ text: t, icon: Sparkles }))} />
        </div>
      </Section>

      {/* WHY APEX — the case for choosing us for this specific capability */}
      <Section className="!pt-0">
        <div className="rounded-2xl border border-primary/20 bg-primary/[0.04] p-6 md:p-10">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-primary/80">
              <ShieldCheck className="h-3.5 w-3.5" /> Why Apex
            </div>
            <h2 className="mt-3 font-display text-2xl font-semibold text-silver-bright md:text-3xl">
              Most vendors sell a feature. Apex delivers a system that keeps compounding.
            </h2>
            <p className="mt-3 text-pretty leading-relaxed text-silver-dim">
              {item.title} shouldn't live in a silo. Inside Apex, it's a module on the same architecture, identity, and automation layer as everything else your organization runs on — so every new capability makes the whole operation smarter, not just longer.
            </p>
          </div>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: Layers, t: "One connected platform", b: "Every Apex module shares one data model, one identity layer, and one automation engine — by design, not by integration." },
              { icon: ShieldCheck, t: "Engineered, not assembled", b: "Typed, tested, version-controlled, and documented. Built to the standards of the software companies you admire." },
              { icon: HandshakeIcon, t: "Long-term partnership", b: "Continuous improvement is included. We measure success in years — your platform gets sharper, never staler." },
              { icon: Gauge, t: "Transparent by default", b: "Predictable timelines, honest pricing, every milestone visible in your portal. No black boxes." },
            ].map((c) => (
              <div key={c.t} className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-5">
                <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-primary/30 bg-primary/10 text-primary">
                  <c.icon className="h-4 w-4" />
                </div>
                <div className="mt-3 font-display text-base font-semibold text-silver-bright">{c.t}</div>
                <p className="mt-1.5 text-sm leading-relaxed text-silver-dim">{c.b}</p>
              </div>
            ))}
          </div>
        </div>
      </Section>

      {/* BENEFITS — what changes for the human/team, not just the metric */}
      <Section className="!pt-0">
        <div className="rounded-2xl border border-white/[0.07] bg-white/[0.015] p-6 md:p-10">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-primary/80">
              <TrendingUp className="h-3.5 w-3.5" /> What changes for your organization
            </div>
            <h2 className="mt-3 font-display text-2xl font-semibold text-silver-bright md:text-3xl">
              Fewer moving parts. More time on the work that actually matters.
            </h2>
            <p className="mt-3 text-pretty leading-relaxed text-silver-dim">
              The point of {item.title.toLowerCase()} inside Apex isn't the feature itself — it's what your team stops doing, what your leadership starts seeing, and how the people you serve start experiencing you.
            </p>
          </div>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { icon: Clock, t: "Hours reclaimed weekly", b: "Manual copy-paste, chasing status updates, and reconciling tools disappears. Your team spends time on judgment, not upkeep." },
              { icon: Target, t: "Signals stop slipping through", b: "Every lead, message, task, and follow-up lands in one place — with an owner and a next step attached." },
              { icon: TrendingUp, t: "Leadership sees the truth in real time", b: "One dashboard, one source of truth. No more asking three people to reconstruct what happened last week." },
            ].map((c) => (
              <div key={c.t} className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-5">
                <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-primary/30 bg-primary/10 text-primary">
                  <c.icon className="h-4 w-4" />
                </div>
                <div className="mt-3 font-display text-base font-semibold text-silver-bright">{c.t}</div>
                <p className="mt-1.5 text-sm leading-relaxed text-silver-dim">{c.b}</p>
              </div>
            ))}
          </div>
        </div>
      </Section>


      <Section className="!pt-0">
        <div className="rounded-2xl border border-white/[0.07] bg-white/[0.015] p-6 md:p-10">
          <div className="grid gap-8 lg:grid-cols-[280px_1fr]">
            <div>
              <div className="text-xs uppercase tracking-[0.18em] text-primary/80">How we build it</div>
              <h2 className="mt-3 font-display text-2xl font-semibold text-silver-bright">A predictable, transparent process.</h2>
              <p className="mt-3 text-sm leading-relaxed text-silver-dim">{item.timeline}</p>
            </div>
            <ol className="grid gap-4 sm:grid-cols-2">
              {item.process.map((p, i) => (
                <li key={p.step} className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-5">
                  <div className="font-mono text-xs uppercase tracking-[0.16em] text-primary/80">Step {i + 1}</div>
                  <div className="mt-1.5 font-display text-base font-semibold text-silver-bright">{p.step}</div>
                  <p className="mt-2 text-sm leading-relaxed text-silver-dim">{p.detail}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </Section>

      {/* WHO IT'S FOR — organization types + trigger signals */}
      <Section className="!pt-0">
        <div className="rounded-2xl border border-white/[0.07] bg-white/[0.015] p-6 md:p-10">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-primary/80">
              <Compass className="h-3.5 w-3.5" /> Who it's for
            </div>
            <h2 className="mt-3 font-display text-2xl font-semibold text-silver-bright md:text-3xl">
              Built for organizations that run on people, not paperwork.
            </h2>
            <p className="mt-3 text-pretty leading-relaxed text-silver-dim">
              {item.title} inside Apex is calibrated to your sector during Discovery. It fits businesses, nonprofits, churches, municipalities, contractors, healthcare organizations, educational institutions, and manufacturers — anywhere daily operations depend on communications, workflows, or accountability.
            </p>
          </div>

          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: Building2, t: "Businesses" },
              { icon: HeartHandshake, t: "Nonprofits" },
              { icon: Church, t: "Churches & ministries" },
              { icon: Landmark, t: "Municipalities" },
              { icon: Stethoscope, t: "Healthcare" },
              { icon: GraduationCap, t: "Education" },
              { icon: Factory, t: "Manufacturing" },
              { icon: Compass, t: "Growing organizations" },
            ].map((o) => (
              <div key={o.t} className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-primary/30 bg-primary/10 text-primary">
                  <o.icon className="h-4 w-4" />
                </span>
                <span className="text-sm font-medium text-silver-bright">{o.t}</span>
              </div>
            ))}
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-5">
              <div className="text-xs uppercase tracking-[0.16em] text-primary/80">You'll get real value if…</div>
              <ul className="mt-3 space-y-2 text-sm leading-relaxed text-silver">
                {[
                  "Your team is stitching together spreadsheets, inboxes, and disconnected SaaS to run daily operations.",
                  "You lose visibility the moment work leaves one tool and enters another.",
                  "You want a technology partner accountable for outcomes, not a vendor accountable for tickets.",
                ].map((line) => (
                  <li key={line} className="flex items-start gap-3">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border border-amber-400/20 bg-amber-400/[0.03] p-5">
              <div className="text-xs uppercase tracking-[0.16em] text-amber-300/90">Probably not a fit if…</div>
              <ul className="mt-3 space-y-2 text-sm leading-relaxed text-silver">
                {item.notFor.slice(0, 3).map((line) => (
                  <li key={line} className="flex items-start gap-3">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </Section>

      {/* ROI — value framing: cost avoided, revenue captured, time reclaimed */}
      <Section className="!pt-0">
        <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-[oklch(0.13_0.02_252)] to-[oklch(0.09_0.018_252)] p-6 md:p-10">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-primary/80">
              <DollarSign className="h-3.5 w-3.5" /> The ROI conversation
            </div>
            <h2 className="mt-3 font-display text-2xl font-semibold text-silver-bright md:text-3xl">
              The three places {item.title.toLowerCase()} pays for itself.
            </h2>
            <p className="mt-3 text-pretty leading-relaxed text-silver-dim">
              Apex doesn't publish generic ROI numbers — every organization runs different math. During Discovery we model yours honestly. Here's the shape of where the return typically shows up.
            </p>
          </div>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {[
              { icon: DollarSign, t: "Subscriptions replaced", b: "Every module that consolidates a paid tool retires a line item. Most Apex organizations replace three to eight subscriptions inside their first year." },
              { icon: TrendingUp, t: "Revenue captured, not lost", b: "Missed calls, slow follow-ups, and dropped handoffs stop leaking out of the pipeline. Every signal has a next step and an owner." },
              { icon: Clock, t: "Hours returned to your team", b: "Manual work that used to eat a person's week gets automated. That capacity goes back to the work only humans can do." },
            ].map((c) => (
              <div key={c.t} className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-5">
                <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-primary/30 bg-primary/10 text-primary">
                  <c.icon className="h-4 w-4" />
                </div>
                <div className="mt-3 font-display text-base font-semibold text-silver-bright">{c.t}</div>
                <p className="mt-1.5 text-sm leading-relaxed text-silver-dim">{c.b}</p>
              </div>
            ))}
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <CTAButton to="/roi-calculator" variant="ghost">Run the ROI calculator</CTAButton>
            <CTAButton to="/consultation">Model my numbers in Discovery</CTAButton>
          </div>
        </div>
      </Section>


      <Section className="!pt-0">
        <div className="rounded-2xl border border-white/[0.07] bg-gradient-to-br from-[oklch(0.11_0.012_252)] to-[oklch(0.09_0.018_252)] p-6 md:p-8">
          <div className="grid items-center gap-6 md:grid-cols-[1.5fr_1fr]">
            <div>
              <div className="text-xs uppercase tracking-[0.18em] text-primary/80">Pricing transparency</div>
              <p className="mt-2 text-base leading-relaxed text-silver">
                <span className="text-silver-bright">{item.tier}</span> {HONEST_PRICING_NOTE}
              </p>
            </div>
            <div className="flex flex-wrap gap-3 md:justify-end">
              <CTAButton to="/pricing" variant="ghost">See how pricing works</CTAButton>
              <CTAButton to="/contact">Discuss your project</CTAButton>
            </div>
          </div>
        </div>
      </Section>

      <Section className="!pt-0">
        <div className="mx-auto max-w-3xl">
          <div className="text-xs uppercase tracking-[0.18em] text-primary/80">Honest answers</div>
          <h2 className="mt-2 font-display text-2xl font-semibold text-silver-bright md:text-3xl">Frequently asked.</h2>
          <div className="mt-6 divide-y divide-white/[0.07] rounded-2xl border border-white/[0.07] bg-white/[0.015]">
            {item.faq.map((f, i) => (
              <FaqRow key={f.q} q={f.q} a={f.a} defaultOpen={i === 0} />
            ))}
          </div>
        </div>
      </Section>

      <Section className="!pt-0">
        <div className="rounded-3xl border border-primary/20 bg-gradient-to-br from-[oklch(0.14_0.04_252)] to-[oklch(0.08_0.02_252)] p-8 md:p-12">
          <h2 className="font-display text-2xl font-semibold text-silver-bright md:text-3xl">
            The next step is a conversation, not a contract.
          </h2>
          <p className="mt-3 max-w-2xl text-silver-dim">
            Discovery is a short, honest working session — we map how your organization runs today, where {item.title.toLowerCase()} fits inside the wider Apex platform, and what a realistic first phase looks like. No slides. No commitment. You leave with a clearer picture either way.
          </p>
          <div className="mt-7 grid gap-4 md:grid-cols-3">
            <NextStep to="/consultation" icon={Compass} title="Book a Discovery call"
              body="A free 20-minute working session. We diagnose what you'd build first — and why — with no sales script." />
            <NextStep to="/how-it-works" icon={HandshakeIcon} title="See what happens after Get Started"
              body="Six stages, plain-English — onboarding, migration, AI setup, training, launch, and ongoing support, with the timelines and commitments spelled out." />
            <NextStep
              href={`mailto:apex@apexflowsolutions.org?subject=Question%20about%20${encodeURIComponent(item.title)}`}
              icon={Mail} title="Email the founder"
              body="One specific question, one human reply. No demo gate, no sales sequence." />
          </div>
        </div>
      </Section>

      <ProofStrip title="Proof from organizations running Apex" className="border-t border-white/[0.06]" />

      <Section className="border-t border-white/[0.06] pb-32">
        <div className="flex items-end justify-between gap-4 flex-wrap">
          <div>
            <div className="text-xs uppercase tracking-[0.18em] text-primary/80">Connects with</div>
            <h2 className="mt-2 font-display text-2xl font-semibold text-silver-bright">Related capabilities across the platform</h2>
            <p className="mt-2 max-w-2xl text-sm text-silver-dim">
              Every Apex module shares the same identity, data, and automation layer. These are the capabilities most often wired alongside {item.title}.
            </p>
          </div>
          <Link to={indexPath} className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:text-primary/80">
            View all capabilities <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {related.map((r) => {
            const RIcon = r.item.icon;
            return (
              <Link
                key={r.item.slug}
                to={`${basePath}/${r.item.slug}` as string}
                className="group rounded-2xl surface-card surface-card-hover p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-primary/30 bg-primary/10 text-primary">
                    <RIcon className="h-4 w-4" />
                  </div>
                  <span className="text-[10px] uppercase tracking-[0.14em] text-silver-dim">{r.area.name}</span>
                </div>
                <div className="mt-4 font-display text-base font-semibold text-silver-bright">{r.item.title}</div>
                <p className="mt-1.5 text-sm leading-relaxed text-silver-dim line-clamp-2">{r.item.body}</p>
                <div className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-primary opacity-80 group-hover:opacity-100">
                  Open <ArrowUpRight className="h-3 w-3" />
                </div>
              </Link>
            );
          })}
        </div>
      </Section>
    </>
  );
}

function Fact({ icon: I, label, value }: { icon: React.ComponentType<{ className?: string }>; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-white/10 bg-white/[0.02] text-primary">
        <I className="h-3.5 w-3.5" />
      </span>
      <div>
        <dt className="text-xs uppercase tracking-[0.14em] text-silver-dim">{label}</dt>
        <dd className="mt-0.5 text-sm leading-snug text-silver-bright">{value}</dd>
      </div>
    </div>
  );
}

function Panel({
  label, tone, items,
}: {
  label: string;
  tone: "primary" | "warn";
  items: { text: string; icon: React.ComponentType<{ className?: string }> }[];
}) {
  const accent = tone === "warn" ? "border-amber-400/20 bg-amber-400/[0.03]" : "border-white/[0.07] bg-white/[0.015]";
  const iconColor = tone === "warn" ? "text-amber-300" : "text-primary";
  const eyebrowColor = tone === "warn" ? "text-amber-300/80" : "text-primary/80";
  return (
    <div className={`rounded-2xl border ${accent} p-6`}>
      <div className={`text-xs uppercase tracking-[0.18em] ${eyebrowColor}`}>{label}</div>
      <ul className="mt-4 space-y-3">
        {items.map((it) => (
          <li key={it.text} className="flex items-start gap-3 text-sm leading-relaxed text-silver">
            <it.icon className={`mt-0.5 h-4 w-4 shrink-0 ${iconColor}`} />
            <span>{it.text}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function FaqRow({ q, a, defaultOpen = false }: { q: string; a: string; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div>
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open}
        className="flex w-full items-center justify-between gap-6 px-5 py-4 text-left transition-colors hover:bg-white/[0.02]">
        <span className="text-sm font-semibold text-silver-bright md:text-base">{q}</span>
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/10 text-silver">
          {open ? <Minus className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
        </span>
      </button>
      {open && (
        <div className="px-5 pb-5 -mt-1 animate-fade-in">
          <p className="text-sm leading-relaxed text-silver-dim md:text-base">{a}</p>
        </div>
      )}
    </div>
  );
}

function NextStep({
  to, href, icon: I, title, body,
}: {
  to?: string;
  href?: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  body: string;
}) {
  const inner = (
    <>
      <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-primary/30 bg-primary/10 text-primary">
        <I className="h-5 w-5" />
      </div>
      <div className="mt-4 font-display text-base font-semibold text-silver-bright">{title}</div>
      <p className="mt-2 text-sm leading-relaxed text-silver-dim">{body}</p>
      <div className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-primary opacity-80 group-hover:opacity-100">
        Continue <ArrowUpRight className="h-3 w-3" />
      </div>
    </>
  );
  const className = "group block rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5 transition-colors hover:border-primary/30";
  if (href) return <a href={href} className={className}>{inner}</a>;
  return <Link to={to!} className={className}>{inner}</Link>;
}

export type { Props as CapabilityDetailPageProps };
