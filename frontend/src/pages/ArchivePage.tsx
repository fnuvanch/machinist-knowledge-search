import { useEffect, useState } from "react";
import { Clock, Search, Wrench } from "lucide-react";
import { api } from "../api";
import { DocTypeBadge, RevisionStatusBadge } from "../components/Badge";
import type { DashboardSummary, DocType, DocumentSummary, PartMaster } from "../types";

interface ArchivePageProps {
  parts: PartMaster[];
  summary: DashboardSummary | null;
  refreshKey: number;
  activeDocCode: string | null;
  includeSuperseded: boolean;
  onToggleIncludeSuperseded: (next: boolean) => void;
  onSelectDoc: (docCode: string, openMobile?: boolean) => void;
}

export function ArchivePage({
  parts,
  summary,
  refreshKey,
  activeDocCode,
  includeSuperseded,
  onToggleIncludeSuperseded,
  onSelectDoc,
}: ArchivePageProps) {
  const [docs, setDocs] = useState<DocumentSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [partFilter, setPartFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState<DocType | "">("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .listDocuments({
        part_number: partFilter || undefined,
        doc_type: typeFilter || undefined,
        include_superseded: includeSuperseded,
        search: search.trim() || undefined,
      })
      .then((res) => {
        if (!cancelled) {
          setDocs(res);
          if (!activeDocCode && res.length > 0) {
            onSelectDoc(res[0].doc_code, false);
          }
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [partFilter, typeFilter, includeSuperseded, search, refreshKey]);

  const currentCount = docs.filter((d) => !d.is_superseded).length;
  const supersededCount = docs.length - currentCount;

  return (
    <div className="space-y-5">
      <div>
        <span className="provenance">FROM LEGACY OCR ARCHIVE · SQL + CHROMADB</span>
        <h1 className="mt-1 font-display-serif text-2xl font-normal tracking-tight text-slate-900 sm:text-[28px]">
          Engineering Knowledge Archive
        </h1>
        <p className="mt-1 text-xs text-slate-500">
          Browse indexed setup sheets, scanned shop travelers, and shift logs. Click any row to
          inspect extracted tooling and raw transcript.
        </p>
      </div>

      {/* 4-Card Equal-Height KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="micro-label">Matching Records</p>
          <p className="mt-2 font-mono-num text-2xl font-bold text-slate-900">{docs.length}</p>
          <p className="mt-1 text-xs text-slate-500">
            {currentCount} current · {supersededCount} superseded
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="micro-label">Setup Sheets</p>
          <p className="mt-2 font-mono-num text-2xl font-bold text-slate-900">
            {summary?.setup_sheets_count ?? "—"}
          </p>
          <p className="mt-1 text-xs text-slate-500">Controlled CNC programs</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="micro-label">Travelers &amp; Logs</p>
          <p className="mt-2 font-mono-num text-2xl font-bold text-slate-900">
            {summary ? summary.travelers_count + summary.shift_logs_count : "—"}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {summary
              ? `${summary.travelers_count} travelers · ${summary.shift_logs_count} shift logs`
              : "Shop-floor notes"}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="micro-label">Indexed Vectors</p>
          <p className="mt-2 font-mono-num text-2xl font-bold text-slate-900">
            {summary?.vector_chunks_count ?? "—"}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {summary ? `${summary.total_tooling_records} SQL tooling rows` : "ChromaDB store"}
          </p>
        </div>
      </div>

      {/* Filter Strip */}
      <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by doc code, alloy, machine, or note..."
            className="t-focus w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-900 focus:border-[var(--brand,#D97706)] focus:bg-white focus:outline-none"
          />
        </div>

        <select
          value={partFilter}
          onChange={(e) => setPartFilter(e.target.value)}
          className="t-focus cursor-pointer rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900"
        >
          <option value="">All parts ({parts.length})</option>
          {parts.map((p) => (
            <option key={p.part_number} value={p.part_number}>
              Part #{p.part_number} (Rev {p.current_revision})
            </option>
          ))}
        </select>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as DocType | "")}
          className="t-focus cursor-pointer rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900"
        >
          <option value="">All record types</option>
          <option value="setup_sheet">Setup sheets</option>
          <option value="traveler">Shop travelers</option>
          <option value="shift_log">Shift logs</option>
        </select>

        <label className="flex cursor-pointer items-center gap-1.5 text-slate-600">
          <input
            type="checkbox"
            checked={includeSuperseded}
            onChange={(e) => onToggleIncludeSuperseded(e.target.checked)}
            className="h-3.5 w-3.5 cursor-pointer accent-[var(--brand,#D97706)]"
          />
          <span>Show superseded</span>
        </label>
      </div>

      {/* Master Table */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-3">
          <span className="text-xs font-semibold text-slate-900">
            {loading ? "Loading archive..." : `${docs.length} records`}
          </span>
          <span className="text-[11px] text-slate-500">Click a row to inspect transcript</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-2.5">Record</th>
                <th className="px-3 py-2.5">Part &amp; Rev</th>
                <th className="px-3 py-2.5">Material &amp; Cell</th>
                <th className="px-3 py-2.5 text-right">Act / Plan</th>
                <th className="px-4 py-2.5 text-right">Extracted</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {!loading && docs.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                    No records match the active filter.
                  </td>
                </tr>
              )}
              {docs.map((doc) => {
                const selected = activeDocCode === doc.doc_code;
                return (
                  <tr
                    key={doc.id}
                    aria-selected={selected}
                    tabIndex={0}
                    onClick={() => onSelectDoc(doc.doc_code, true)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onSelectDoc(doc.doc_code, true);
                      }
                    }}
                    className={`t-focus cursor-pointer transition-colors ${
                      selected
                        ? "border-l-[3px] border-l-[var(--brand,#D97706)] bg-[var(--brand-soft,#FEF3C7)]/40"
                        : doc.is_superseded
                        ? "border-l-[3px] border-l-transparent bg-rose-50/25 hover:bg-rose-50/50"
                        : "border-l-[3px] border-l-transparent hover:bg-slate-50"
                    }`}
                  >
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono-num font-semibold text-[var(--brand-text,#92400E)]">
                          {doc.doc_code}
                        </span>
                        <DocTypeBadge type={doc.doc_type} />
                      </div>
                      <div className="mt-1 font-medium text-slate-900">{doc.title}</div>
                      <div className="text-[11px] text-slate-500">
                        {doc.author}
                        {doc.recorded_date ? ` · ${doc.recorded_date}` : ""}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3">
                      <div className="font-mono-num font-semibold text-slate-900">
                        Part #{doc.part_number}
                      </div>
                      <div className="mt-1">
                        <RevisionStatusBadge
                          revision={doc.revision}
                          isSuperseded={doc.is_superseded}
                        />
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <div className="text-slate-900">{doc.material}</div>
                      <div className="text-[11px] text-slate-500">{doc.machine}</div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right font-mono-num">
                      <div className="inline-flex items-center gap-1 font-semibold text-slate-900">
                        <Clock className="h-3 w-3 text-slate-400" />
                        {doc.actual_run_time_min != null ? `${doc.actual_run_time_min}m` : "—"}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        plan{" "}
                        {doc.planned_cycle_time_min != null ? `${doc.planned_cycle_time_min}m` : "—"}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-mono-num">
                      <div className="inline-flex items-center gap-1 text-slate-700">
                        <Wrench className="h-3 w-3 text-slate-400" />
                        {doc.tooling_count} tools
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {doc.chunk_count} vec · {Math.round(doc.extraction_confidence * 100)}%
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
