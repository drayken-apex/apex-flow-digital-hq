import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Plus, Trash2, Eye, EyeOff, Save } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Empty, formatDate } from "./index";
import { Modal, Input, Textarea, Toggle } from "./testimonials";
import { BulkActionBar, SelectCheckbox, useBulkSelection, type BulkAction } from "@/components/admin/BulkActions";

export const Route = createFileRoute("/_authenticated/admin/case-studies")({
  // ?view=published|draft|all lets dashboard tiles deep-link to a filtered list.
  validateSearch: (s: Record<string, unknown>) => ({
    view: s.view === "published" || s.view === "draft" ? (s.view as "published" | "draft") : ("all" as const),
  }),
  component: CaseStudiesAdmin,
});


type CS = {
  id: string;
  title: string;
  slug: string;
  client_name: string | null;
  industry: string | null;
  service_category: string | null;
  challenge: string | null;
  solution: string | null;
  results: string | null;
  summary: string | null;
  is_published: boolean;
  created_at: string;
};

const EMPTY: Omit<CS, "id" | "created_at"> = {
  title: "",
  slug: "",
  client_name: "",
  industry: "",
  service_category: "",
  challenge: "",
  solution: "",
  results: "",
  summary: "",
  is_published: false,
};

function slugify(s: string) {
  return s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function CaseStudiesAdmin() {
  const { view } = Route.useSearch();
  const [items, setItems] = useState<CS[]>([]);

  const [editing, setEditing] = useState<(typeof EMPTY & { id?: string }) | null>(null);

  const load = async () => {
    const { data } = await supabase
      .from("case_studies")
      .select("id, title, slug, client_name, industry, service_category, challenge, solution, results, summary, is_published, created_at")
      .order("created_at", { ascending: false });
    setItems((data as CS[]) ?? []);
  };

  useEffect(() => {
    load();
  }, []);

  const save = async () => {
    if (!editing) return;
    const payload = {
      title: editing.title.trim(),
      slug: (editing.slug.trim() || slugify(editing.title)),
      client_name: editing.client_name?.trim() || null,
      industry: editing.industry?.trim() || null,
      service_category: editing.service_category?.trim() || null,
      challenge: editing.challenge?.trim() || null,
      solution: editing.solution?.trim() || null,
      results: editing.results?.trim() || null,
      summary: editing.summary?.trim() || null,
      is_published: editing.is_published,
    };
    if (editing.id) {
      await supabase.from("case_studies").update(payload).eq("id", editing.id);
    } else {
      await supabase.from("case_studies").insert(payload);
    }
    setEditing(null);
    load();
  };

  const togglePublish = async (c: CS) => {
    await supabase.from("case_studies").update({ is_published: !c.is_published }).eq("id", c.id);
    load();
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this case study?")) return;
    await supabase.from("case_studies").delete().eq("id", id);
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
        const { error } = await supabase.from("case_studies").update({ is_published: true }).in("id", ids);
        if (error) throw new Error(error.message);
      },
    },
    {
      key: "unpublish",
      label: "Unpublish",
      run: async (ids) => {
        const { error } = await supabase.from("case_studies").update({ is_published: false }).in("id", ids);
        if (error) throw new Error(error.message);
      },
    },
    {
      key: "delete",
      label: "Delete",
      tone: "danger",
      confirm: "Delete {n} selected case study/studies? This cannot be undone.",
      run: async (ids) => {
        const { error } = await supabase.from("case_studies").delete().in("id", ids);
        if (error) throw new Error(error.message);
      },
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-silver-bright">Case Studies</h1>
          <p className="text-sm text-silver-dim">{items.length} total · {items.filter((i) => i.is_published).length} published</p>
        </div>
        <button
          onClick={() => setEditing({ ...EMPTY })}
          className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-[#08111c] hover:bg-primary/90"
        >
          <Plus className="h-4 w-4" /> New case study
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {(["all", "published", "draft"] as const).map((v) => (
          <Link
            key={v}
            to="/admin/case-studies"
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
              label="Select all case studies in this view"
            />
            Select all {visible.length}
          </label>
        )}
      </div>

      {visible.length === 0 ? (
        <Empty
          message={
            items.length === 0
              ? "No case studies yet. Draft your first transformation story."
              : `No ${view} case studies.`
          }
        />
      ) : (
        <div className="grid gap-4">
          {visible.map((c) => (

            <div
              key={c.id}
              className={`rounded-2xl surface-card p-6 transition-colors ${selection.isSelected(c.id) ? "border-primary/40 bg-primary/[0.05]" : ""}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <SelectCheckbox
                    checked={selection.isSelected(c.id)}
                    onChange={() => selection.toggle(c.id)}
                    label={`Select ${c.title}`}
                  />
                  <div>
                  <div className="font-display text-lg font-semibold text-silver-bright">{c.title}</div>
                  <div className="text-xs text-silver-dim">
                    /{c.slug}{c.client_name ? ` · ${c.client_name}` : ""}{c.industry ? ` · ${c.industry}` : ""}
                  </div>
                  </div>
                </div>
                <span className={`rounded-full px-2 py-0.5 text-[10px] uppercase tracking-wider ${c.is_published ? "bg-emerald-400/15 text-emerald-300" : "bg-white/10 text-silver-dim"}`}>
                  {c.is_published ? "Published" : "Draft"}
                </span>
              </div>
              {c.summary && <p className="mt-3 line-clamp-2 text-sm text-silver">{c.summary}</p>}
              <div className="mt-4 flex flex-wrap gap-2 text-xs">
                <button onClick={() => setEditing(c)} className="rounded-full border border-white/10 px-3 py-1.5 text-silver-bright hover:bg-white/[0.04]">Edit</button>
                <button onClick={() => togglePublish(c)} className="inline-flex items-center gap-1 rounded-full border border-white/10 px-3 py-1.5 text-silver-bright hover:bg-white/[0.04]">
                  {c.is_published ? <><EyeOff className="h-3 w-3" /> Unpublish</> : <><Eye className="h-3 w-3" /> Publish</>}
                </button>
                <button onClick={() => remove(c.id)} className="inline-flex items-center gap-1 rounded-full border border-white/10 px-3 py-1.5 text-rose-300 hover:bg-rose-400/10">
                  <Trash2 className="h-3 w-3" /> Delete
                </button>
                <span className="ml-auto text-silver-dim">{formatDate(c.created_at)}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      <BulkActionBar
        noun="case study"
        count={selection.count}
        ids={selection.ids}
        actions={bulkActions}
        onClear={selection.clear}
        onDone={load}
      />

      {editing && (
        <Modal onClose={() => setEditing(null)} title={editing.id ? "Edit case study" : "New case study"}>
          <Input label="Title" value={editing.title} onChange={(v) => setEditing({ ...editing, title: v, slug: editing.slug || slugify(v) })} />
          <Input label="Slug" value={editing.slug} onChange={(v) => setEditing({ ...editing, slug: slugify(v) })} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Client / organization" value={editing.client_name ?? ""} onChange={(v) => setEditing({ ...editing, client_name: v })} />
            <Input label="Industry" value={editing.industry ?? ""} onChange={(v) => setEditing({ ...editing, industry: v })} />
          </div>
          <Input label="Service category" value={editing.service_category ?? ""} onChange={(v) => setEditing({ ...editing, service_category: v })} />
          <Textarea label="Summary" rows={2} value={editing.summary ?? ""} onChange={(v) => setEditing({ ...editing, summary: v })} />
          <Textarea label="Challenge" value={editing.challenge ?? ""} onChange={(v) => setEditing({ ...editing, challenge: v })} />
          <Textarea label="Solution" value={editing.solution ?? ""} onChange={(v) => setEditing({ ...editing, solution: v })} />
          <Textarea label="Outcome / results" value={editing.results ?? ""} onChange={(v) => setEditing({ ...editing, results: v })} />
          <Toggle label="Published" value={editing.is_published} onChange={(v) => setEditing({ ...editing, is_published: v })} />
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
