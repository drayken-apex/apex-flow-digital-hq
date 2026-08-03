import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Quote, ArrowUpRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

/**
 * Renders published proof (testimonials + case studies) wherever it's dropped.
 * Renders nothing at all while there is no published proof, so no page ever
 * shows an empty or fabricated proof block.
 */
export function ProofStrip({
  title = "What organizations say",
  className = "",
}: {
  title?: string;
  className?: string;
}) {
  const { data } = useQuery({
    queryKey: ["proof-strip"],
    queryFn: async () => {
      const [t, c] = await Promise.all([
        supabase
          .from("testimonials")
          .select("id, quote, author_name, author_title, company")
          .eq("is_published", true)
          .eq("is_demo", false)
          .order("is_featured", { ascending: false })
          .limit(3),
        supabase
          .from("case_studies")
          .select("id, slug, title, summary")
          .eq("is_published", true)
          .limit(3),
      ]);
      return {
        testimonials: t.data ?? [],
        caseStudies: c.data ?? [],
      };
    },
    staleTime: 5 * 60 * 1000,
  });

  const testimonials = data?.testimonials ?? [];
  const caseStudies = data?.caseStudies ?? [];
  if (testimonials.length === 0 && caseStudies.length === 0) return null;

  return (
    <section className={`container-page py-14 md:py-20 ${className}`}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 className="font-display text-2xl font-semibold text-silver-bright md:text-3xl">{title}</h2>
        <Link to="/proof" className="inline-flex items-center gap-2 text-sm font-semibold text-primary">
          Trust center <ArrowUpRight className="h-4 w-4" />
        </Link>
      </div>

      {testimonials.length > 0 && (
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {testimonials.map((t) => (
            <figure key={t.id} className="surface-card rounded-2xl p-6">
              <Quote className="h-5 w-5 text-primary/60" />
              <blockquote className="mt-4 text-sm leading-relaxed text-silver">{t.quote}</blockquote>
              <figcaption className="mt-5 text-xs text-silver-dim">
                <span className="text-silver-bright">{t.author_name}</span>
                {t.author_title ? ` · ${t.author_title}` : ""}
                {t.company ? ` · ${t.company}` : ""}
              </figcaption>
            </figure>
          ))}
        </div>
      )}

      {caseStudies.length > 0 && (
        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {caseStudies.map((c) => (
            <article key={c.id} className="surface-card rounded-2xl p-6">
              <h3 className="font-semibold text-silver-bright">{c.title}</h3>
              {c.summary ? (
                <p className="mt-2 text-sm leading-relaxed text-silver-dim">{c.summary}</p>
              ) : null}
              <Link
                to="/proof"
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary"
              >
                Read the story <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
