import { useEffect, useState } from "react";
import { ArrowUpRight, Clock, Database, Search, Wrench } from "lucide-react";
import { api } from "../api";
import type { DocType, DocumentSummary, PartMaster } from "../types";
import { DocTypeBadge, RevisionStatusBadge } from "../components/Badge";

interface ArchivePageProps {
  parts: PartMaster[];
  refreshKey: number;
  onInspectDoc: (docCode: string) => void;
}

export function ArchivePage({ parts, refreshKey, onInspectDoc }: ArchivePageProps) {
  const [docs, setDocs] = useState<DocumentSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [partFilter, setPartFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState<DocType | "">("");
  const [includeSuperseded, setIncludeSuperseded] = useState(true);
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
        if (!cancelled) setDocs(res);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [partFilter, typeFilter, includeSuperseded, search, refreshKey]);

  return (
    <div className="space-y-6">
      <div>
        <div className="micro">Relational + Vector Repository</div>
        <h1 className="mt-1 font-serif text-2xl font-semibold text-ink sm:text-3xl">
          Engineering Knowledge Archive
        </h1>
        <p className="mt-1 text-sm text-muted">
          Every ingested setup sheet, scanned traveler, and shift log with parsed part numbers,
          revisions, tooling tables, actual run times, and ChromaDB chunk counts.
        </p>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-card border border-line bg-surface p-4 shadow-raise text-xs">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by doc code, alloy, machine, or note..."
            className="w-full rounded-control border border-line bg-raised py-2 pl-8 pr-3 text-xs text-ink"
          />
        </div>

        <select
          value={partFilter}
          onChange={(e) => setPartFilter(e.target.value)}
          className="rounded-control border border-line bg-raised px-3 py-2 text-xs text-ink"
        >
          <option value="">All Parts ({parts.length})</option>
          {parts.map((p) => (
            <option key={p.part_number} value={p.part_number}>
              Part #{p.part_number} (Rev {p.current_revision})
            </option>
          ))}
        </select>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as DocType | "")}
          className="rounded-control border border-line bg-raised px-3 py-2 text-xs text-ink"
        >
          <option value="">All Types</option>
          <option value="setup_sheet">Setup Sheets</option>
          <option value="traveler">Scanned Travelers</option>
          <option value="shift_log">Handwritten Shift Logs</option>
        </select>

        <label className="flex cursor-pointer items-center gap-2 text-secondary">
          <input
            type="checkbox"
            checked={includeSuperseded}
            onChange={(e) => setIncludeSuperseded(e.target.checked)}
            className="h-3.5 w-3.5 accent-[var(--accent)]"
          />
          <span>Show superseded</span>
        </label>
      </div>

      {/* Archive Table */}
      <div className="rounded-card border border-line bg-surface shadow-raise overflow-hidden">
        <div className="flex items-center justify-between border-b border-line bg-rail px-5 py-3">
          <span className="text-xs font-semibold text-ink">
            {loading ? "Loading archive..." : `${docs.length} manufacturing records`}
          </span>
          <span className="micro">Click any row to open full source &amp; tooling drawer</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-line bg-raised text-[11px] uppercase tracking-wider text-muted">
              <tr>
                <th className="px-4 py-3">Record</th>
                <th className="px-4 py-3">Part &amp; Rev</th>
                <th className="px-4 py-3">Material &amp; Machine</th>
                <th className="px-4 py-3 text-right">Actual / Plan</th>
                <th className="px-4 py-3 text-right">Extracted</th>
                <th className="px-4 py-3 text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {!loading && docs.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-muted">
                    No records match the active filter.
                  </td>
                </tr>
              )}
              {docs.map((doc) => (
                <tr
                  key={doc.id}
                  onClick={() => onInspectDoc(doc.doc_code)}
                  className={`cursor-pointer transition ${
                    doc.is_superseded ? "bg-bad-soft/15 hover:bg-bad-soft/25" : "hover:bg-raised/70"
                  }`}
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-accent-ink">{doc.doc_code}</span>
                      <DocTypeBadge type={doc.doc_type} />
                    </div>
                    <div className="mt-1 font-medium text-ink">{doc.title}</div>
                    <div className="text-[11px] text-muted">
                      {doc.author}
                      {doc.recorded_date ? ` · ${doc.recorded_date}` : ""}
                    </div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="font-mono font-semibold text-ink">
                      Part #{doc.part_number}
                    </div>
                    <div className="mt-1">
                      <RevisionStatusBadge
                        revision={doc.revision}
                        isSuperseded={doc.is_superseded}
                      />
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-ink">{doc.material}</div>
                    <div className="text-[11px] text-muted">{doc.machine}</div>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap font-mono tabular">
                    <div className="inline-flex items-center gap-1 text-ink font-semibold">
                      <Clock className="h-3 w-3 text-muted" />
                      {doc.actual_run_time_min != null ? `${doc.actual_run_time_min}m` : "—"}
                    </div>
                    <div className="text-[11px] text-muted">
                      plan: {doc.planned_cycle_time_min != null ? `${doc.planned_cycle_time_min}m` : "—"}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap font-mono tabular">
                    <div className="inline-flex items-center gap-1 text-secondary">
                      <Wrench className="h-3 w-3 text-muted" />
                      {doc.tooling_count} tools
                    </div>
                    <div className="inline-flex items-center gap-1 text-[11px] text-muted ml-2">
                      <Database className="h-3 w-3" />
                      {doc.chunk_count} chunks
                    </div>
                    <div className="text-[11px] text-muted">
                      {Math.round(doc.extraction_confidence * 100)}% conf
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <span className="inline-flex items-center gap-1 font-semibold text-accent-ink">
                      View <ArrowUpRight className="h-3.5 w-3.5" />
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
