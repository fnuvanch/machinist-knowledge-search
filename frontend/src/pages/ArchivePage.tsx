import { useEffect, useState } from "react";
import { Clock, Search, Wrench } from "lucide-react";
import { api } from "../api";
import type { DocType, DocumentSummary, PartMaster } from "../types";
import { DocTypeBadge, RevisionStatusBadge } from "../components/Badge";

interface ArchivePageProps {
  parts: PartMaster[];
  refreshKey: number;
  activeDocCode: string | null;
  onSelectDoc: (docCode: string, openMobile?: boolean) => void;
}

export function ArchivePage({
  parts,
  refreshKey,
  activeDocCode,
  onSelectDoc,
}: ArchivePageProps) {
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

  return (
    <div className="space-y-5">
      <div>
        <span className="provenance">FROM LEGACY OCR ARCHIVE · SQL + CHROMADB</span>
        <h1 className="mt-1 font-serif text-2xl font-semibold tracking-tight text-ink">
          Engineering Knowledge Archive
        </h1>
        <p className="mt-0.5 text-xs text-muted">
          Indexed setup sheets, scanned shop travelers, and handwritten shift logs. Select any
          record to inspect extracted tooling and raw transcript in Zone C.
        </p>
      </div>

      {/* Filter Strip */}
      <div className="flex flex-wrap items-center gap-2.5 rounded-card border border-line bg-surface px-4 py-3 text-xs">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by doc code, alloy, machine, or note..."
            className="w-full rounded-control border border-line bg-subtle py-1.5 pl-8 pr-3 text-xs text-ink focus:border-brand focus:bg-surface focus:outline-none"
          />
        </div>

        <select
          value={partFilter}
          onChange={(e) => setPartFilter(e.target.value)}
          className="rounded-control border border-line bg-subtle px-2.5 py-1.5 text-xs text-ink"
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
          className="rounded-control border border-line bg-subtle px-2.5 py-1.5 text-xs text-ink"
        >
          <option value="">All Record Types</option>
          <option value="setup_sheet">Setup Sheets</option>
          <option value="traveler">Shop Travelers</option>
          <option value="shift_log">Shift Logs</option>
        </select>

        <label className="flex cursor-pointer items-center gap-1.5 text-secondary">
          <input
            type="checkbox"
            checked={includeSuperseded}
            onChange={(e) => setIncludeSuperseded(e.target.checked)}
            className="h-3.5 w-3.5 accent-[var(--brand)]"
          />
          <span>Show superseded</span>
        </label>
      </div>

      {/* Master Table */}
      <section className="overflow-hidden rounded-card border border-line bg-surface">
        <div className="flex items-center justify-between border-b border-line bg-subtle/60 px-5 py-2.5">
          <span className="text-xs font-semibold text-ink">
            {loading ? "Loading archive..." : `${docs.length} records`}
          </span>
          <span className="provenance">SELECT ROW FOR SIDE-BY-SIDE EVIDENCE</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-line bg-subtle text-[10px] uppercase tracking-wider text-muted">
              <tr>
                <th className="px-4 py-2.5">Record</th>
                <th className="px-3 py-2.5">Part &amp; Rev</th>
                <th className="px-3 py-2.5">Material &amp; Cell</th>
                <th className="px-3 py-2.5 text-right">Act / Plan</th>
                <th className="px-4 py-2.5 text-right">Extracted</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {!loading && docs.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-muted">
                    No records match the active filter.
                  </td>
                </tr>
              )}
              {docs.map((doc) => {
                const selected = activeDocCode === doc.doc_code;
                return (
                  <tr
                    key={doc.id}
                    onClick={() => onSelectDoc(doc.doc_code, true)}
                    className={`cursor-pointer transition-colors ${
                      selected
                        ? "border-l-[3px] border-l-brand bg-brand-soft/45"
                        : doc.is_superseded
                        ? "bg-red-50/25 hover:bg-red-50/45"
                        : "hover:bg-subtle"
                    }`}
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-semibold text-brand-text">
                          {doc.doc_code}
                        </span>
                        <DocTypeBadge type={doc.doc_type} />
                      </div>
                      <div className="mt-1 font-medium text-ink">{doc.title}</div>
                      <div className="text-[11px] text-muted">
                        {doc.author}
                        {doc.recorded_date ? ` · ${doc.recorded_date}` : ""}
                      </div>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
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
                    <td className="px-3 py-3">
                      <div className="text-ink">{doc.material}</div>
                      <div className="text-[11px] text-muted">{doc.machine}</div>
                    </td>
                    <td className="px-3 py-3 text-right whitespace-nowrap font-mono tabular">
                      <div className="inline-flex items-center gap-1 font-semibold text-ink">
                        <Clock className="h-3 w-3 text-muted" />
                        {doc.actual_run_time_min != null ? `${doc.actual_run_time_min}m` : "—"}
                      </div>
                      <div className="text-[10px] text-muted">
                        plan{" "}
                        {doc.planned_cycle_time_min != null ? `${doc.planned_cycle_time_min}m` : "—"}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap font-mono tabular">
                      <div className="inline-flex items-center gap-1 text-secondary">
                        <Wrench className="h-3 w-3 text-muted" />
                        {doc.tooling_count} tools
                      </div>
                      <div className="text-[10px] text-muted">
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
