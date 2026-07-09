import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { PageHero, Section, SectionHeader, CTAButton } from "@/components/site/Section";
import { ShieldCheck, Quote, Star, Award } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/proof")({
  head: () => ({
    meta: [
      { title: "Proof — Apex Flow Solutions" },
      { name: "description", content: "Testimonials, case studies, trust metrics, and founder transparency. The Apex trust center." },
      { property: "og:title", content: "Proof — Apex Trust Center" },
      { property: "og:description", content: "Trust, testimonials, case studies, and transparency." },
      { property: "og:url", content: "https://www.apexflowsolutions.org/proof" },
      { property: "og:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
      { name: "twitter:image", content: "https://www.apexflowsolutions.org/og-image.jpg" },
    ],
    links: [{ rel: "canonical", href: "https://www.apexflowsolutions.org/proof" }],
  }),
  component: Page,
});

function Page() {
  const testimonialsQ = useQuery({
    queryKey: ["public-testimonials"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("testimonials")
        .select("id, quote, author_name, author_title, company")
        .eq("is_published", true)
        .eq("is_demo", false)
        .order("is_featured", { ascending: false })
        .limit(9);
      if (error) throw error;
      return data ?? [];
    },
  });

  const caseStudiesQ = useQuery({
    queryKey: ["public-case-studies"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("case_studies")
        .select("id, slug, title, summary, metrics")
        .eq("is_published", true)
        .limit(6);
      if (error) throw error;
      return data ?? [];
    },
  });

  const testimonials = testimonialsQ.data ?? [];
  const caseStudies = caseStudiesQ.data ?? [];

  return (
    <>
      <PageHero
        eyebrow="Proof"
        title={<>Trust, earned in public.</>}
        description="Apex is a young company with a long-term vision. We share what we can — honestly — and we'll never fabricate what we can't."
      >
        <CTAButton to="/consultation">Start Discovery</CTAButton>
      </PageHero>

      {/* Trust metrics */}
      <Section>
        <div className="grid gap-5 md:grid-cols-4">
          {[
            { k: "U.S.", v: "Operated & owned" },
            { k: "LLC", v: "Missouri registered" },
            { k: "2026", v: "Founded" },
            { k: "Long-term", v: "Partner mindset" },
          ].map((d) => (
            <div key={d.v} className="rounded-2xl surface-card p-6 text-center">
              <div className="text-2xl font-semibold text-silver-bright">{d.k}</div>
              <div className="mt-1 text-xs uppercase tracking-[0.14em] text-silver-dim">{d.v}</div>
            </div>
          ))}
        </div>
      </Section>

      {/* Testimonials */}
      <Section className="border-t border-white/[0.06]">
        <SectionHeader eyebrow="Testimonials" title="What partners say about working with Apex." />
        <div className="mt-12">
          {testimonialsQ.isLoading ? (
            <div className="rounded-2xl surface-card p-10 text-center text-silver-dim">Loading testimonials…</div>
          ) : testimonials.length === 0 ? (
            <div className="rounded-3xl surface-card p-10 md:p-14">
              <Quote className="h-8 w-8 text-primary/60" />
              <p className="mt-5 text-pretty text-silver-dim md:text-lg">
                Apex is in its founding year. Published testimonials will
                appear here as long-term partners give us permission to
                share their experience. We won't manufacture quotes to fill
                this space.
              </p>
              <Link to="/consultation" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-primary">
                Become a founding partner →
              </Link>
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {testimonials.map((t) => (
                <figure key={t.id} className="rounded-2xl surface-card p-7">
                  <Star className="h-5 w-5 text-primary" />
                  <blockquote className="mt-4 text-pretty text-silver-bright">"{t.quote}"</blockquote>
                  <figcaption className="mt-6 text-sm text-silver-dim">
                    <div className="font-semibold text-silver-bright">{t.author_name}</div>
                    {t.author_title && <div>{t.author_title}</div>}
                    {t.company && <div className="text-silver/60">{t.company}</div>}
                  </figcaption>
                </figure>
              ))}
            </div>
          )}
        </div>
      </Section>

      {/* Case studies */}
      <Section className="border-t border-white/[0.06]">
        <SectionHeader eyebrow="Case studies" title="Engagements, written up." />
        <div className="mt-12">
          {caseStudiesQ.isLoading ? (
            <div className="rounded-2xl surface-card p-10 text-center text-silver-dim">Loading case studies…</div>
          ) : caseStudies.length === 0 ? (
            <div className="rounded-3xl surface-card p-10 md:p-14">
              <Award className="h-8 w-8 text-primary/60" />
              <p className="mt-5 text-pretty text-silver-dim md:text-lg">
                Published case studies are in progress. As founding
                partner projects launch and stabilize, we'll publish full
                write-ups here — with their permission, in their words.
              </p>
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {caseStudies.map((c) => (
                <article key={c.id} className="rounded-2xl surface-card p-7">
                  <h3 className="font-display text-xl font-semibold text-silver-bright">{c.title}</h3>
                  {c.summary && <p className="mt-3 text-sm leading-relaxed text-silver-dim">{c.summary}</p>}
                </article>
              ))}
            </div>
          )}
        </div>
      </Section>

      {/* Founder transparency */}
      <Section className="border-t border-white/[0.06] pb-32">
        <div className="rounded-3xl surface-card p-10 md:p-14">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-primary/30 bg-primary/10 text-primary">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h2 className="mt-6 text-balance text-3xl font-semibold text-silver-bright md:text-4xl">Founder transparency.</h2>
          <p className="mt-5 max-w-3xl text-pretty text-silver-dim md:text-lg">
            Apex Flow Solutions LLC is a Missouri-registered, founder-led, U.S.-operated company (LC014751477). We are in our founding year. Rather than dress that up with borrowed logos or manufactured metrics, we're telling you exactly what we do and don't publish.
          </p>
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            <div className="rounded-2xl border border-white/[0.07] bg-white/[0.015] p-6">
              <div className="text-xs uppercase tracking-[0.16em] text-primary/80">What we publish</div>
              <ul className="mt-4 space-y-2 text-sm leading-relaxed text-silver-dim">
                <li>• A written, itemized roadmap and price before you're asked to sign anything.</li>
                <li>• Every module we build, in plain English, with what it includes and what it doesn't.</li>
                <li>• Response-time commitments in the agreement — not just marketing copy.</li>
                <li>• Documentation, credentials, and export access for your data from day one.</li>
                <li>• Testimonials and case studies only after partners approve them, in their words.</li>
              </ul>
            </div>
            <div className="rounded-2xl border border-white/[0.07] bg-white/[0.015] p-6">
              <div className="text-xs uppercase tracking-[0.16em] text-primary/80">What we will not do</div>
              <ul className="mt-4 space-y-2 text-sm leading-relaxed text-silver-dim">
                <li>• Fabricate testimonials, quotes, or client logos.</li>
                <li>• Cite statistics, awards, or partnerships we can't back up.</li>
                <li>• Claim compliance certifications we haven't earned.</li>
                <li>• Promise specific revenue numbers or ROI figures we can't guarantee.</li>
                <li>• Sell your data, share it for marketing, or train public AI models on it.</li>
              </ul>
            </div>
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            <CTAButton to="/consultation">Start Discovery</CTAButton>
            <CTAButton to="/how-it-works" variant="ghost">See what happens after Get Started</CTAButton>
            <CTAButton to="/our-approach" variant="ghost">Read our approach</CTAButton>
          </div>
        </div>
      </Section>
    </>
  );
}
