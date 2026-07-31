import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Plus, Trash2, Eye, EyeOff, Save, Star } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Empty, formatDate } from "./index";
import { BulkActionBar, SelectCheckbox, useBulkSelection, type BulkAction } from "@/components/admin/BulkActions";

export const Route = createFileRoute("/_authenticated/admin/testimonials")({
  // ?view=published|draft|all lets dashboard tiles deep-link to a filtered list.
  validateSearch: (s: Record<string, unknown>) => ({
    view: s.view === "published" || s.view === "draft" ? (s.view as "published" | "draft") : ("all" as const),
  }),
  component: TestimonialsAdmin,
});


type T = {
  id: string;
  author_name: string;
  author_title: string | null;
  company: string | null;
  quote: string;
  rating: number | null;
  is_published: boolean;
  is_featured: boolean;
  created_at: string;
};

const EMPTY: Omit<T, "id" | "created_at"> = {
  author_name: "",
  author_title: "",
  company: "",
  quote: "",
  rating: 5,
  is_published: false,
  is_featured: false,
};

function TestimonialsAdmin() {
  const { view } = Route.useSearch();
  const [items, setItems] = useState<T[]>([]);
  const [editing, setEditing] = useState<(typeof EMPTY & { id?: string }) | null>(null);


  const load = async () => {
    const { data } = await supabase
      .from("testimonials")
      .select("id, author_name, author_title, company, quote, rating, is_published, is_featured, created_at")
      .order("created_at", { ascending: false });
    setItems((data as T[]) ?? []);
  };

  useEffect(() => {
    load();
  }, []);

  const save = async () => {
    if (!editing) return;
    const payload = {
      author_name: editing.author_name.trim(),
      author_title: editing.author_title?.trim() || null,
      company: editing.company?.trim() || null,
      quote: editing.quote.trim(),
      rating: editing.rating,
      is_published: editing.is_published,
      is_featured: editing.is_featured,
    };
    if (editing.id) {
      await supabase.from("testimonials").update(payload).eq("id", editing.id);
    } else {
      await supabase.from("testimonials").insert(payload);
    }
    setEditing(null);
    load();
  };

  const togglePublish = async (t: T) => {
    await supabase.from("testimonials").update({ is_published: !t.is_published }).eq("id", t.id);
    load();
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this testimonial?")) return;
    await supabase.from("testimonials").delete().eq("id", id);
    load();
  };

  const visible = items.filter((i) =>
    view === "all" ? true : view === "published" ? i.is_published : !i.is_published,
  );

  const selection = useBulkSelection(visible.map((i) => i.id));

  // Bulk publish state + delete, applied to whatever is selected in this view.
  const bulkActions: BulkAction[] = [
    {
      key: "publish",
      label: "Publish",
      tone: "primary",
      run: async (ids) => {
        const { error } = await supabase.from("testimonials").update({ is_published: true }).in("id", ids);
        if (error) throw new Error(error.message);
      },
    },
    {
      key: "unpublish",
      label: "Unpublish",
      run: async (ids) => {
        const { error } = await supabase.from("testimonials").update({ is_published: false }).in("id", ids);
        if (error) throw new Error(error.message);
      },
    },
    {
      key: "feature",
      label: "Feature",
      run: async (ids) => {
        const { error } = await supabase.from("testimonials").update({ is_featured: true }).in("id", ids);
        if (error) throw new Error(error.message);
      },
    },
    {
      key: "unfeature",
      label: "Remove feature",
      run: async (ids) => {
        const { error } = await supabase.from("testimonials").update({ is_featured: false }).in("id", ids);
        if (error) throw new Error(error.message);
      },
    },
    {
      key: "delete",
      label: "Delete",
      tone: "danger",
      confirm: "Delete {n} selected testimonial(s)? This cannot be undone.",
      run: async (ids) => {
        const { error } = await supabase.from("testimonials").delete().in("id", ids);
        if (error) throw new Error(error.message);
      },
    },
  ];

  return (

    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-silver-bright">Testimonials</h1>
          <p className="text-sm text-silver-dim">{items.length} total · {items.filter((i) => i.is_published).length} published</p>
        </div>
        <button
          onClick={() => setEditing({ ...EMPTY })}
          className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-[#08111c] hover:bg-primary/90"
        >
          <Plus className="h-4 w-4" /> New testimonial
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {(["all", "published", "draft"] as const).map((v) => (
          <Link
            key={v}
            to="/admin/testimonials"
            search={{ view: v }}
            className={`rounded-full px-3 py-1.5 text-xs capitalize transition-colors ${
              view === v ? "bg-primary/15 text-primary" : "border border-white/10 text-silver-dim hover:text-silver-bright"
            }`}
          >
            {v}
          </Link>
        ))}
        {visible.length > 0 && (
          <label className="ml-auto inline-flex cursor-pointer items-center gap-2 text-xs text-silver-dim hover:text-silver-bright">
            <SelectCheckbox
              checked={selection.allSelected}
              indeterminate={selection.someSelected}
              onChange={selection.toggleAll}
              label="Select all testimonials in this view"
            />
            Select all {visible.length}
          </label>
        )}
      </div>

      {visible.length === 0 ? (
        <Empty
          message={
            items.length === 0
              ? "No testimonials yet. Create your first draft to start building social proof."
              : `No ${view} testimonials.`
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {visible.map((t) => (

            <div
              key={t.id}
              className={`rounded-2xl surface-card p-6 transition-colors ${selection.isSelected(t.id) ? "border-primary/40 bg-primary/[0.05]" : ""}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <SelectCheckbox
                    checked={selection.isSelected(t.id)}
                    onChange={() => selection.toggle(t.id)}
                    label={`Select testimonial from ${t.author_name}`}
                  />
                  <div>
                  <div className="font-semibold text-silver-bright">{t.author_name}</div>
                  <div className="text-xs text-silver-dim">{[t.author_title, t.company].filter(Boolean).join(" · ") || "—"}</div>
                  </div>
                </div>
                <span className={`rounded-full px-2 py-0.5 text-[10px] uppercase tracking-wider ${t.is_published ? "bg-emerald-400/15 text-emerald-300" : "bg-white/10 text-silver-dim"}`}>
                  {t.is_published ? "Published" : "Draft"}
                </span>
              </div>
              <p className="mt-3 line-clamp-3 text-sm text-silver">{t.quote}</p>
              {t.rating ? (
                <div className="mt-3 flex gap-0.5 text-primary">
                  {Array.from({ length: t.rating }).map((_, i) => <Star key={i} className="h-3 w-3 fill-current" />)}
                </div>
              ) : null}
              <div className="mt-4 flex flex-wrap gap-2 text-xs">
                <button onClick={() => setEditing(t)} className="rounded-full border border-white/10 px-3 py-1.5 text-silver-bright hover:bg-white/[0.04]">Edit</button>
                <button onClick={() => togglePublish(t)} className="inline-flex items-center gap-1 rounded-full border border-white/10 px-3 py-1.5 text-silver-bright hover:bg-white/[0.04]">
                  {t.is_published ? <><EyeOff className="h-3 w-3" /> Unpublish</> : <><Eye className="h-3 w-3" /> Publish</>}
                </button>
                <button onClick={() => remove(t.id)} className="inline-flex items-center gap-1 rounded-full border border-white/10 px-3 py-1.5 text-rose-300 hover:bg-rose-400/10">
                  <Trash2 className="h-3 w-3" /> Delete
                </button>
                <span className="ml-auto text-silver-dim">{formatDate(t.created_at)}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      <BulkActionBar
        noun="testimonial"
        count={selection.count}
        ids={selection.ids}
        actions={bulkActions}
        onClear={selection.clear}
        onDone={load}
      />

      {editing && (
        <Modal onClose={() => setEditing(null)} title={editing.id ? "Edit testimonial" : "New testimonial"}>
          <Input label="Author name" value={editing.author_name} onChange={(v) => setEditing({ ...editing, author_name: v })} />
          <Input label="Title / role" value={editing.author_title ?? ""} onChange={(v) => setEditing({ ...editing, author_title: v })} />
          <Input label="Company" value={editing.company ?? ""} onChange={(v) => setEditing({ ...editing, company: v })} />
          <Textarea label="Quote" value={editing.quote} onChange={(v) => setEditing({ ...editing, quote: v })} />
          <div className="grid grid-cols-2 gap-4">
            <label className="text-xs uppercase tracking-wider text-silver-dim">
              Rating
              <input
                type="number"
                min={1}
                max={5}
                value={editing.rating ?? 5}
                onChange={(e) => setEditing({ ...editing, rating: Number(e.target.value) })}
                className="mt-1 w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none focus:border-primary/50"
              />
            </label>
            <div className="flex flex-col gap-2 pt-5">
              <Toggle label="Published" value={editing.is_published} onChange={(v) => setEditing({ ...editing, is_published: v })} />
              <Toggle label="Featured" value={editing.is_featured} onChange={(v) => setEditing({ ...editing, is_featured: v })} />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button onClick={() => setEditing(null)} className="rounded-full border border-white/10 px-4 py-2 text-sm text-silver-bright hover:bg-white/[0.04]">Cancel</button>
            <button onClick={save} className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-[#08111c] hover:bg-primary/90">
              <Save className="h-4 w-4" /> Save
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-2xl rounded-2xl surface-card p-6 max-h-[90vh] overflow-y-auto">
        <h2 className="mb-4 font-display text-xl font-semibold text-silver-bright">{title}</h2>
        <div className="space-y-4">{children}</div>
      </div>
    </div>
  );
}

export function Input({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="block text-xs uppercase tracking-wider text-silver-dim">
      {label}
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none focus:border-primary/50"
      />
    </label>
  );
}

export function Textarea({ label, value, onChange, rows = 4 }: { label: string; value: string; onChange: (v: string) => void; rows?: number }) {
  return (
    <label className="block text-xs uppercase tracking-wider text-silver-dim">
      {label}
      <textarea
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none focus:border-primary/50"
      />
    </label>
  );
}

export function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="inline-flex items-center gap-2 text-sm text-silver-bright">
      <input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 accent-[color:var(--color-primary)]" />
      {label}
    </label>
  );
}
