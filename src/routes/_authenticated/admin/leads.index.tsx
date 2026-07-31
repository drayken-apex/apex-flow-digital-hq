import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Empty, StatusBadge, formatDate } from "./index";
import { BulkActionBar, SelectCheckbox, useBulkSelection, type BulkAction } from "@/components/admin/BulkActions";

export const Route = createFileRoute("/_authenticated/admin/leads/")({
  // Filters live in the URL so dashboard tiles can deep-link into a
  // pre-filtered view (e.g. /admin/leads?status=new).
  validateSearch: (s: Record<string, unknown>) => ({
    status: typeof s.status === "string" ? s.status : "all",
    source: typeof s.source === "string" ? s.source : "all",
    q: typeof s.q === "string" ? s.q : "",
  }),
  component: LeadsList,
});

type Lead = {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  business_name: string | null;
  source: string;
  status: string;
  created_at: string;
};

const STATUSES = ["all", "new", "contacted", "qualified", "consultation_scheduled", "converted", "lost"] as const;
const BULK_STATUSES = ["contacted", "qualified", "consultation_scheduled", "converted", "lost"] as const;
const SOURCES = ["all", "contact", "demo", "consultation", "roi_calculator", "build_wizard", "newsletter", "other"] as const;

function LeadsList() {
  const navigate = useNavigate();
  const { status, source, q } = Route.useSearch();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);

  const setFilter = (patch: { status?: string; source?: string; q?: string }) => {
    navigate({
      to: "/admin/leads",
      search: (prev: { status: string; source: string; q: string }) => ({ ...prev, ...patch }),
      replace: true,
    });
  };



  const load = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("leads")
      .select("id, full_name, email, phone, business_name, source, status, created_at")
      .order("created_at", { ascending: false });
    setLeads((data as Lead[]) ?? []);
    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, []);

  const filtered = useMemo(() => {
    const ql = q.trim().toLowerCase();
    return leads.filter((l) => {
      if (status !== "all" && l.status !== status) return false;
      if (source !== "all" && l.source !== source) return false;
      if (!ql) return true;
      return (
        l.full_name.toLowerCase().includes(ql) ||
        l.email.toLowerCase().includes(ql) ||
        (l.business_name ?? "").toLowerCase().includes(ql) ||
        (l.phone ?? "").toLowerCase().includes(ql)
      );
    });
  }, [leads, q, status, source]);

  const selection = useBulkSelection(filtered.map((l) => l.id));

  // Bulk status changes: apply the new status to every selected lead at once.
  const bulkActions: BulkAction[] = BULK_STATUSES.map((next) => ({
    key: next,
    label: `Mark ${next.replace(/_/g, " ")}`,
    tone: next === "lost" ? ("danger" as const) : next === "converted" ? ("primary" as const) : ("default" as const),
    run: async (ids) => {
      const { error } = await supabase
        .from("leads")
        .update({ status: next as Lead["status"] })
        .in("id", ids);
      if (error) throw new Error(error.message);
    },
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-silver-bright">Leads</h1>
          <p className="text-sm text-silver-dim">{filtered.length} of {leads.length} shown</p>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-[1fr_auto_auto]">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-silver-dim" />
          <input
            value={q}
            onChange={(e) => setFilter({ q: e.target.value })}
            placeholder="Search by name, email, business, phone…"
            className="w-full rounded-xl border border-white/10 bg-white/[0.02] py-2.5 pl-9 pr-4 text-sm text-silver-bright outline-none transition-colors focus:border-primary/50"
          />
        </div>
        <Select value={status} onChange={(v) => setFilter({ status: v })} options={STATUSES} label="Status" />
        <Select value={source} onChange={(v) => setFilter({ source: v })} options={SOURCES} label="Source" />

      </div>

      <div className="rounded-2xl surface-card overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-silver-dim">Loading…</div>
        ) : filtered.length === 0 ? (
          <Empty message={leads.length === 0 ? "No leads yet. Public form submissions will appear here." : "No leads match these filters."} />
        ) : (
          <table className="w-full text-sm">
            <thead className="border-b border-white/[0.06] bg-white/[0.02] text-xs uppercase tracking-wider text-silver-dim">
              <tr>
                <th className="px-5 py-3 text-left font-medium">
                  <SelectCheckbox
                    checked={selection.allSelected}
                    indeterminate={selection.someSelected}
                    onChange={selection.toggleAll}
                    label="Select all leads in this view"
                  />
                </th>
                <th className="px-5 py-3 text-left font-medium">Name</th>
                <th className="px-5 py-3 text-left font-medium">Contact</th>
                <th className="px-5 py-3 text-left font-medium">Source</th>
                <th className="px-5 py-3 text-left font-medium">Status</th>
                <th className="px-5 py-3 text-left font-medium">Received</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04]">
              {filtered.map((l) => (
                <tr key={l.id} className={`transition-colors hover:bg-white/[0.02] ${selection.isSelected(l.id) ? "bg-primary/[0.06]" : ""}`}>
                  <td className="px-5 py-3">
                    <SelectCheckbox
                      checked={selection.isSelected(l.id)}
                      onChange={() => selection.toggle(l.id)}
                      label={`Select ${l.full_name}`}
                    />
                  </td>
                  <td className="px-5 py-3">
                    <Link to="/admin/leads/$id" params={{ id: l.id }} className="font-medium text-silver-bright hover:text-primary">
                      {l.full_name}
                    </Link>
                    {l.business_name && <div className="text-xs text-silver-dim">{l.business_name}</div>}
                  </td>
                  <td className="px-5 py-3 text-silver-dim">
                    <div>{l.email}</div>
                    {l.phone && <div className="text-xs">{l.phone}</div>}
                  </td>
                  <td className="px-5 py-3 text-silver-dim capitalize">{l.source.replace(/_/g, " ")}</td>
                  <td className="px-5 py-3"><StatusBadge status={l.status} /></td>
                  <td className="px-5 py-3 text-silver-dim">{formatDate(l.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <BulkActionBar
        noun="lead"
        count={selection.count}
        ids={selection.ids}
        actions={bulkActions}
        onClear={selection.clear}
        onDone={load}
      />
    </div>
  );
}

function Select({
  value,
  onChange,
  options,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  options: readonly string[];
  label: string;
}) {
  return (
    <label className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-dim">
      <span className="text-xs uppercase tracking-wider">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="bg-transparent text-silver-bright outline-none capitalize"
      >
        {options.map((o) => (
          <option key={o} value={o} className="bg-[#0b0f14]">
            {o.replace(/_/g, " ")}
          </option>
        ))}
      </select>
    </label>
  );
}
