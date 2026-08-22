// Export of prospect demand requests ("Asking for" chips + statuses) for records
// and reporting. Client-only: CSV via Blob, PDF via a branded print window.

import {
  DEMAND_SERVICE_LABEL,
  DEMAND_STATUS_LABEL,
  type DemandSignal,
} from "@/lib/demand-signals";

export type DemandExportCompany = {
  id: string;
  name: string;
  website?: string | null;
  location?: string | null;
  industry?: string | null;
  niche?: string | null;
  phone?: string | null;
  contact_name?: string | null;
  contact_email?: string | null;
  status?: string | null;
  call_status?: string | null;
};

export type DemandExportRow = {
  company: string;
  location: string;
  contact: string;
  email: string;
  phone: string;
  website: string;
  askingFor: string;
  requestStatus: string;
  confidence: string;
  detected: string;
  source: string;
  summary: string;
  evidence: string;
  sourceUrl: string;
};

const dash = (v: unknown) => (v == null || v === "" ? "—" : String(v));

export function buildDemandExportRows(
  companies: DemandExportCompany[],
  signals: Record<string, DemandSignal[]>,
): DemandExportRow[] {
  const rows: DemandExportRow[] = [];
  for (const c of companies) {
    for (const s of signals[c.id] ?? []) {
      rows.push({
        company: c.name,
        location: dash(c.location),
        contact: dash(c.contact_name),
        email: dash(c.contact_email),
        phone: dash(c.phone),
        website: dash(c.website),
        askingFor: DEMAND_SERVICE_LABEL[s.service] ?? s.service,
        requestStatus: DEMAND_STATUS_LABEL[s.status] ?? s.status,
        confidence: s.confidence == null ? "—" : `${Math.round(s.confidence)}%`,
        detected: s.detected_at ? new Date(s.detected_at).toLocaleDateString() : "—",
        source: dash(s.source),
        summary: dash(s.summary),
        evidence: dash(s.evidence),
        sourceUrl: dash(s.source_url),
      });
    }
  }
  return rows;
}

const HEADERS: Array<[keyof DemandExportRow, string]> = [
  ["company", "Company"],
  ["askingFor", "Asking for"],
  ["requestStatus", "Request status"],
  ["confidence", "Confidence"],
  ["detected", "Detected"],
  ["source", "Source"],
  ["location", "Location"],
  ["contact", "Contact"],
  ["email", "Email"],
  ["phone", "Phone"],
  ["website", "Website"],
  ["summary", "Summary"],
  ["evidence", "Evidence"],
  ["sourceUrl", "Source URL"],
];

const csvCell = (v: string) => `"${v.replace(/"/g, '""')}"`;

export function demandRowsToCsv(rows: DemandExportRow[]): string {
  const lines = [HEADERS.map(([, label]) => csvCell(label)).join(",")];
  for (const r of rows) lines.push(HEADERS.map(([key]) => csvCell(r[key])).join(","));
  return `\uFEFF${lines.join("\r\n")}`;
}

export function stamp() {
  return new Date().toISOString().slice(0, 10);
}

export function downloadDemandCsv(rows: DemandExportRow[]) {
  const blob = new Blob([demandRowsToCsv(rows)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `apex-demand-requests-${stamp()}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const esc = (v: string) =>
  v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function statusColor(label: string) {
  if (/won/i.test(label)) return "#0f7a4d";
  if (/pitched/i.test(label)) return "#1f6feb";
  if (/elsewhere|lost/i.test(label)) return "#b4232a";
  if (/not worth/i.test(label)) return "#6b7280";
  return "#8a6a12";
}

/** Opens a print-ready report; the browser's print dialog saves it as PDF. */
export function printDemandReport(rows: DemandExportRow[], note?: string) {
  const byStatus = new Map<string, number>();
  const byService = new Map<string, number>();
  for (const r of rows) {
    byStatus.set(r.requestStatus, (byStatus.get(r.requestStatus) ?? 0) + 1);
    byService.set(r.askingFor, (byService.get(r.askingFor) ?? 0) + 1);
  }
  const summaryChips = [...byService.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([k, n]) => `<span class="chip">${esc(k)} · ${n}</span>`)
    .join("");
  const statusChips = [...byStatus.entries()]
    .map(
      ([k, n]) =>
        `<span class="chip" style="border-color:${statusColor(k)};color:${statusColor(k)}">${esc(k)} · ${n}</span>`,
    )
    .join("");

  const body = rows
    .map(
      (r) => `<tr>
        <td><strong>${esc(r.company)}</strong><div class="muted">${esc(r.location)}</div></td>
        <td><span class="chip">${esc(r.askingFor)}</span></td>
        <td><span class="chip" style="border-color:${statusColor(r.requestStatus)};color:${statusColor(
          r.requestStatus,
        )}">${esc(r.requestStatus)}</span></td>
        <td>${esc(r.confidence)}</td>
        <td>${esc(r.detected)}</td>
        <td>${esc(r.contact)}<div class="muted">${esc(r.email)}<br/>${esc(r.phone)}</div></td>
        <td class="note">${esc(r.summary)}</td>
      </tr>`,
    )
    .join("");

  const html = `<!doctype html><html><head><meta charset="utf-8" />
  <title>Apex Flow Solutions — Demand Requests ${stamp()}</title>
  <style>
    @page { size: landscape; margin: 14mm; }
    body { font-family: Georgia, "Times New Roman", serif; color:#111; margin:0; }
    header { border-bottom:2px solid #c8a24a; padding-bottom:10px; margin-bottom:14px; }
    h1 { font-size:20px; margin:0 0 4px; letter-spacing:.02em; }
    .meta { font-size:11px; color:#555; }
    .chips { margin:10px 0 4px; }
    .chip { display:inline-block; border:1px solid #c8a24a; color:#7a5f14; border-radius:999px;
            padding:2px 8px; font-size:10px; margin:0 4px 4px 0; font-family:Helvetica,Arial,sans-serif; }
    table { width:100%; border-collapse:collapse; font-family:Helvetica,Arial,sans-serif; font-size:10.5px; }
    th { text-align:left; text-transform:uppercase; letter-spacing:.08em; font-size:9px; color:#555;
         border-bottom:1px solid #ccc; padding:6px 6px; }
    td { padding:7px 6px; border-bottom:1px solid #eee; vertical-align:top; }
    tr { page-break-inside:avoid; }
    .muted { color:#666; font-size:9.5px; margin-top:2px; }
    .note { max-width:280px; }
    footer { margin-top:14px; font-size:9.5px; color:#666; font-family:Helvetica,Arial,sans-serif; }
  </style></head><body>
  <header>
    <h1>Apex Flow Solutions — Prospect demand requests</h1>
    <div class="meta">${rows.length} request${rows.length === 1 ? "" : "s"} · generated ${new Date().toLocaleString()}${
      note ? ` · ${esc(note)}` : ""
    }</div>
    <div class="chips">${statusChips}</div>
    <div class="chips">${summaryChips}</div>
  </header>
  <table><thead><tr>
    <th>Company</th><th>Asking for</th><th>Status</th><th>Confidence</th><th>Detected</th><th>Contact</th><th>Summary</th>
  </tr></thead><tbody>${body || `<tr><td colspan="7">No requests in the current view.</td></tr>`}</tbody></table>
  <footer>Confidential — internal pipeline record. apexflowsolutions.org</footer>
  <script>window.onload = () => { window.focus(); window.print(); };</script>
  </body></html>`;

  const w = window.open("", "_blank", "width=1100,height=800");
  if (!w) return false;
  w.document.open();
  w.document.write(html);
  w.document.close();
  return true;
}
