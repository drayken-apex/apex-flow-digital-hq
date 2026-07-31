import { useCallback, useMemo, useState } from "react";
import { Loader2, X } from "lucide-react";

/**
 * Selection state shared by the admin list views. Selection is scoped to the
 * ids currently visible under the active filters, so switching a filter never
 * leaves invisible rows selected.
 */
export function useBulkSelection(visibleIds: string[]) {
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const visibleKey = visibleIds.join(",");
  // Selected ids that are still visible under the current filters.
  const effective = useMemo(() => {
    const visible = new Set(visibleIds);
    return new Set([...selected].filter((id) => visible.has(id)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, visibleKey]);

  const toggle = useCallback((id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const clear = useCallback(() => setSelected(new Set()), []);

  const allSelected = visibleIds.length > 0 && effective.size === visibleIds.length;

  const toggleAll = useCallback(() => {
    setSelected(allSelected ? new Set() : new Set(visibleIds));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allSelected, visibleKey]);

  return {
    ids: [...effective],
    count: effective.size,
    isSelected: (id: string) => effective.has(id),
    toggle,
    toggleAll,
    allSelected,
    someSelected: effective.size > 0 && !allSelected,
    clear,
  };
}

export function SelectCheckbox({
  checked,
  indeterminate,
  onChange,
  label,
}: {
  checked: boolean;
  indeterminate?: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <input
      type="checkbox"
      checked={checked}
      aria-label={label}
      ref={(el) => {
        if (el) el.indeterminate = Boolean(indeterminate) && !checked;
      }}
      onChange={onChange}
      onClick={(e) => e.stopPropagation()}
      className="h-4 w-4 cursor-pointer rounded border-white/20 bg-white/[0.04] accent-[color:var(--color-primary)]"
    />
  );
}

export type BulkAction = {
  key: string;
  label: string;
  /** Confirmation copy; when present the action asks before running. */
  confirm?: string;
  tone?: "default" | "primary" | "danger";
  run: (ids: string[]) => Promise<void>;
};

/**
 * Sticky action bar shown once rows are selected. Runs one action at a time and
 * reports the outcome inline so the owner never has to guess whether it applied.
 */
export function BulkActionBar({
  count,
  ids,
  actions,
  onClear,
  onDone,
  noun,
}: {
  count: number;
  ids: string[];
  actions: BulkAction[];
  onClear: () => void;
  onDone: () => void | Promise<void>;
  noun: string;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  // Keep the outcome visible even after a bulk change empties the filtered view.
  if (count === 0) {
    if (!result) return null;
    return (
      <div className="sticky bottom-4 z-30 flex items-center gap-3 rounded-2xl border border-white/10 bg-[color:var(--surface-1)]/95 px-4 py-3 shadow-2xl backdrop-blur-xl">
        <p className={`text-xs ${result.ok ? "text-emerald-300" : "text-rose-300"}`}>{result.message}</p>
        <button
          type="button"
          onClick={() => setResult(null)}
          className="ml-auto inline-flex items-center gap-1 text-xs text-silver-dim hover:text-silver-bright"
        >
          <X className="h-3 w-3" /> Dismiss
        </button>
      </div>
    );
  }

  const handle = async (action: BulkAction) => {
    if (action.confirm && !confirm(action.confirm.replace("{n}", String(count)))) return;
    setBusy(action.key);
    setResult(null);
    try {
      await action.run(ids);
      await onDone();
      setResult({ ok: true, message: `${action.label} applied to ${count} ${noun}${count === 1 ? "" : "s"}.` });
      onClear();
    } catch (err) {
      setResult({
        ok: false,
        message: err instanceof Error ? err.message : "That bulk update didn't go through. Try again.",
      });
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="sticky bottom-4 z-30 rounded-2xl border border-primary/25 bg-[color:var(--surface-1)]/95 p-4 shadow-2xl backdrop-blur-xl">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm font-medium text-silver-bright">
          {count} {noun}
          {count === 1 ? "" : "s"} selected
        </span>
        <div className="flex flex-wrap items-center gap-2">
          {actions.map((a) => (
            <button
              key={a.key}
              type="button"
              disabled={busy !== null}
              onClick={() => handle(a)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-50 ${
                a.tone === "danger"
                  ? "border border-rose-400/30 text-rose-300 hover:bg-rose-400/10"
                  : a.tone === "primary"
                    ? "bg-primary text-primary-foreground hover:bg-primary/90"
                    : "border border-white/10 text-silver-bright hover:bg-white/[0.06]"
              }`}
            >
              {busy === a.key && <Loader2 className="h-3 w-3 animate-spin" />}
              {a.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            setResult(null);
            onClear();
          }}
          className="ml-auto inline-flex items-center gap-1 text-xs text-silver-dim hover:text-silver-bright"
        >
          <X className="h-3 w-3" /> Clear selection
        </button>
      </div>
      {result && (
        <p className={`mt-2 text-xs ${result.ok ? "text-emerald-300" : "text-rose-300"}`}>{result.message}</p>
      )}
    </div>
  );
}
