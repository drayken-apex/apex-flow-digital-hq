import { useEffect, useState } from "react";
import { Star, Quote } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

type Testimonial = {
  id: string;
  author_name: string;
  author_title: string | null;
  company: string | null;
  quote: string;
  rating: number | null;
  avatar_url: string | null;
};

export function Testimonials({ limit = 3 }: { limit?: number }) {
  const [items, setItems] = useState<Testimonial[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase
      .from("testimonials")
      .select("id, author_name, author_title, company, quote, rating, avatar_url")
      .eq("is_published", true)
      .order("is_featured", { ascending: false })
      .order("display_order", { ascending: true })
      .limit(limit)
      .then(({ data }) => {
        setItems((data as Testimonial[]) ?? []);
        setLoading(false);
      });
  }, [limit]);

  if (loading || items.length === 0) return null;

  return (
    <div className="grid gap-6 md:grid-cols-3">
      {items.map((t) => (
        <figure key={t.id} className="rounded-2xl surface-card p-8">
          <Quote className="h-6 w-6 text-primary/60" />
          <blockquote className="mt-4 text-sm leading-relaxed text-silver">
            "{t.quote}"
          </blockquote>
          {t.rating ? (
            <div className="mt-4 flex gap-1 text-primary">
              {Array.from({ length: t.rating }).map((_, i) => (
                <Star key={i} className="h-3.5 w-3.5 fill-current" />
              ))}
            </div>
          ) : null}
          <figcaption className="mt-5 border-t border-white/[0.06] pt-4">
            <div className="font-semibold text-silver-bright">{t.author_name}</div>
            <div className="text-xs text-silver-dim">
              {[t.author_title, t.company].filter(Boolean).join(" · ")}
            </div>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
