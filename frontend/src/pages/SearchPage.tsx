import { FormEvent, Fragment, useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  Clock,
  Crosshair,
  Search,
  Wrench,
} from "lucide-react";
import { api } from "../api";
import type {
  DashboardSummary,
  DocType,
  PartMaster,
  SearchResponse,
} from "../types";
import { DocTypeBadge, RevisionStatusBadge } from "../components/Badge";

const SAMPLE_QUESTIONS = [
  "What feeds and speeds worked best on Part #402-B in titanium?",
  "Why did IMP-8840 have splitter blade chatter on 2nd shift?",
  "What coolant concentration and ceramic parameters does Inconel 718-A require?",
  "Compare actual vs planned run times and warmup rules for SFT-2190",
  "What fixture torque prevents floor bow on 7075 aluminum HSG-5520?",
];

interface SearchPageProps {
  summary: DashboardSummary | null;
  parts: PartMaster[];
  activeDocCode: string | null;
  onSelectDoc: (docCode: string, openMobile?: boolean) => void;
}

function renderGroundedLine(
  line: string,
  activeDocCode: string | null,
  onSelectDoc: (docCode: string, openMobile?: boolean) => void
) {
  const segments = line.split(/(\*\*\[[A-Z0-9-]+\]\*\*|\[[A-Z0-9-]+\]|\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return segments.map((seg, idx) => {
    const boldCite = seg.match(/^\*\*\[([A-Z0-9-]+)\]\*\*$/);
    const plainCite = seg.match(/^\[([A-Z0-9-]+)\]$/);
    if (boldCite || plainCite) {
      const code = (boldCite || plainCite)![1];
      const isSelected = activeDocCode === code;
      return (
        <button
          key={idx}
          type="button"
          onClick={() => onSelectDoc(code, true)}
          className={`mx-0.5 inline-flex items-center gap-0.5 rounded border px-1.5 py-0.5 font-mono text-[11px] font-semibold transition ${
            isSelected
              ? "border-brand bg-brand text-white"
              : "border-brand-border bg-brand-soft text-brand-text hover:border-brand"
          }`}
        >
          {code}
          <ArrowUpRight className="h-3 w-3" />
        </button>
      );
    }
    if (seg.startsWith("**") && seg.endsWith("**")) {
      return (
        <strong key={idx} className="font-semibold text-ink">
          {seg.slice(2, -2)}
        </strong>
      );
    }
    if (seg.startsWith("*") && seg.endsWith("*") && seg.length > 2) {
      return (
        <span key={idx} className="font-mono text-[11px] text-muted">
          {seg.slice(1, -1)}
        </span>
      );
    }
    return <Fragment key={idx}>{seg}</Fragment>;
  });
}

export function SearchPage({
  summary,
  parts,
  activeDocCode,
  onSelectDoc,
}: SearchPageProps) {
  const [query, setQuery] = useState(SAMPLE_QUESTIONS[0]);
  const [partFilter, setPartFilter] = useState("");
  const [docTypeFilter, setDocTypeFilter] = useState<DocType | "">("");
  const [includeSuperseded, setIncludeSuperseded] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SearchResponse | null>(null);

  async function executeQuery(q: string) {
    if (!q.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.searchKnowledge({
        query: q.trim(),
        part_number: partFilter || null,
        doc_type: docTypeFilter || null,
        include_superseded: includeSuperseded,
        top_k: 6,
      });
      setResult(res);
      if (res.citations.length > 0) {
        onSelectDoc(res.citations[0].doc_code, false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Query failed");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void executeQuery(SAMPLE_QUESTIONS[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void executeQuery(query);
  }

  return (
    <div className="space-y-5">
      {/* Editorial Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="provenance">
            FROM CHROMADB + SQL ARCHIVE · {summary?.total_documents ?? 18} LEGACY RECORDS
          </span>
          <h1 className="mt-1 font-serif text-2xl font-semibold tracking-tight text-ink">
            Machinist Knowledge Search
          </h1>
          <p className="mt-0.5 text-xs text-muted">
            Retrieve verified feeds, speeds, tooling, and shift-log fixes with inline source
            provenance and live revision checks.
          </p>
        </div>

        {/* Hairline Telemetry Strip */}
        {summary && (
          <div className="inline-flex divide-x divide-line rounded-control border border-line bg-surface text-xs">
            <div className="px-3 py-1.5">
              <div className="micro">Records</div>
              <div className="font-mono text-sm font-semibold tabular text-ink">
                {summary.total_documents}
              </div>
            </div>
            <div className="px-3 py-1.5">
              <div className="micro">Tooling</div>
              <div className="font-mono text-sm font-semibold tabular text-ink">
                {summary.total_tooling_records}
              </div>
            </div>
            <div className="px-3 py-1.5">
              <div className="micro">Rev Holds</div>
              <div
                className={`font-mono text-sm font-semibold tabular ${
                  summary.blocked_orders_count > 0 ? "text-red-700" : "text-emerald-700"
                }`}
              >
                {summary.blocked_orders_count}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Query Composer */}
      <section className="rounded-card border border-line bg-surface">
        <form onSubmit={handleSubmit} className="flex flex-col gap-2.5 p-4 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder='Ask e.g. "What feeds and speeds worked best on Part #402-B in titanium?"'
              className="w-full rounded-control border border-line bg-subtle py-2 pl-9 pr-3 text-sm text-ink placeholder:text-muted focus:border-brand focus:bg-surface focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-control bg-brand px-4 py-2 text-xs font-semibold text-white hover:bg-brand-hover disabled:opacity-50 transition-colors"
          >
            <Crosshair className="h-3.5 w-3.5" />
            {loading ? "Retrieving..." : "Query Records"}
          </button>
        </form>

        {/* Precision Filter Bar */}
        <div className="flex flex-wrap items-center gap-3 border-t border-line bg-subtle/60 px-4 py-2.5 text-xs">
          <label className="flex items-center gap-1.5">
            <span className="micro">Part</span>
            <select
              value={partFilter}
              onChange={(e) => setPartFilter(e.target.value)}
              className="rounded-control border border-line bg-surface px-2 py-1 text-xs text-ink"
            >
              <option value="">Auto-detect</option>
              {parts.map((p) => (
                <option key={p.part_number} value={p.part_number}>
                  {p.part_number} (Rev {p.current_revision})
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-1.5">
            <span className="micro">Source</span>
            <select
              value={docTypeFilter}
              onChange={(e) => setDocTypeFilter(e.target.value as DocType | "")}
              className="rounded-control border border-line bg-surface px-2 py-1 text-xs text-ink"
            >
              <option value="">All Types</option>
              <option value="setup_sheet">Setup Sheets</option>
              <option value="traveler">Shop Travelers</option>
              <option value="shift_log">Shift Logs</option>
            </select>
          </label>

          <label className="flex cursor-pointer items-center gap-1.5 text-secondary">
            <input
              type="checkbox"
              checked={includeSuperseded}
              onChange={(e) => setIncludeSuperseded(e.target.checked)}
              className="h-3.5 w-3.5 accent-[var(--brand)]"
            />
            <span>Include superseded revisions</span>
          </label>
        </div>

        {/* Example Shop-Floor Queries */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-line px-4 py-2.5">
          <span className="micro mr-1">Queries</span>
          {SAMPLE_QUESTIONS.map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => {
                setQuery(sample);
                void executeQuery(sample);
              }}
              className="rounded-control border border-line bg-subtle px-2.5 py-1 text-[11px] text-secondary hover:border-brand-border hover:bg-brand-soft hover:text-brand-text transition-colors text-left"
            >
              {sample}
            </button>
          ))}
        </div>
      </section>

      {error && (
        <div className="rounded-card border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
          {error}
        </div>
      )}

      {result && (
        <div className="space-y-5">
          {/* Revision Guard Advisory if superseded record cited */}
          {result.revision_warnings.length > 0 && (
            <div className="flex items-start gap-2.5 rounded-card border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
              <div className="space-y-0.5">
                <div className="font-semibold">Revision Guard Advisory</div>
                {result.revision_warnings.map((w, i) => (
                  <p key={i} className="leading-relaxed">
                    {w}
                  </p>
                ))}
              </div>
            </div>
          )}

          {/* Grounded Synthesis Panel */}
          <section className="rounded-card border border-line bg-surface">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-subtle/60 px-5 py-2.5">
              <div className="flex items-center gap-2">
                <span className="provenance">GROUNDED SYNTHESIS</span>
                {result.detected_part_number && (
                  <span className="rounded border border-brand-border bg-brand-soft px-1.5 py-0.5 font-mono text-[10px] font-semibold text-brand-text">
                    PART #{result.detected_part_number}
                  </span>
                )}
                {result.detected_material && (
                  <span className="font-mono text-[10px] text-muted">
                    · {result.detected_material}
                  </span>
                )}
              </div>
              <span className="font-mono text-[10px] text-muted tabular">
                {result.mode} · {result.citations.length} sources · {result.latency_ms} ms
              </span>
            </div>

            <div className="space-y-2 px-5 py-4 text-[13px] leading-relaxed text-secondary">
              {result.answer.split("\n").map((line, i) => {
                if (!line.trim()) return <div key={i} className="h-1" />;
                const isBullet = line.trim().startsWith("- ");
                return (
                  <p key={i} className={isBullet ? "pl-3" : ""}>
                    {renderGroundedLine(line, activeDocCode, onSelectDoc)}
                  </p>
                );
              })}
            </div>
          </section>

          {/* Extracted Tooling & Cutting Parameters Table */}
          {result.recommended_parameters.length > 0 && (
            <section className="overflow-hidden rounded-card border border-line bg-surface">
              <div className="flex items-center justify-between border-b border-line bg-subtle/60 px-5 py-2.5">
                <div className="flex items-center gap-2">
                  <Wrench className="h-3.5 w-3.5 text-brand" />
                  <h2 className="text-xs font-semibold text-ink">
                    Cutting Parameters &amp; Tooling Schedule
                  </h2>
                </div>
                <span className="provenance">SELECT ROW TO INSPECT SOURCE</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-line bg-subtle text-[10px] uppercase tracking-wider text-muted">
                    <tr>
                      <th className="px-4 py-2">Source</th>
                      <th className="px-3 py-2">Tool</th>
                      <th className="px-3 py-2">Cutter &amp; Step</th>
                      <th className="px-3 py-2 text-right">SFM</th>
                      <th className="px-3 py-2 text-right">RPM</th>
                      <th className="px-3 py-2 text-right">IPM</th>
                      <th className="px-3 py-2">Load / DOC</th>
                      <th className="px-4 py-2">Coolant</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {result.recommended_parameters.map((p, idx) => {
                      const selected = activeDocCode === p.doc_code;
                      return (
                        <tr
                          key={`${p.doc_code}-${p.tool_number}-${idx}`}
                          onClick={() => onSelectDoc(p.doc_code, true)}
                          className={`cursor-pointer transition-colors ${
                            selected
                              ? "border-l-[3px] border-l-brand bg-brand-soft/45"
                              : p.is_superseded
                              ? "bg-red-50/40 hover:bg-red-50/70"
                              : "hover:bg-subtle"
                          }`}
                        >
                          <td className="px-4 py-2.5 whitespace-nowrap">
                            <div className="font-mono font-semibold text-brand-text">
                              {p.doc_code}
                            </div>
                            <div className="font-mono text-[10px] text-muted">
                              Rev {p.revision}
                              {p.is_superseded ? " · old" : ""}
                            </div>
                          </td>
                          <td className="px-3 py-2.5 font-mono font-semibold text-ink">
                            {p.tool_number}
                          </td>
                          <td className="px-3 py-2.5">
                            <div className="font-medium text-ink">{p.tool_description}</div>
                            <div className="text-[11px] text-muted">{p.operation_step}</div>
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono font-semibold tabular text-ink">
                            {p.sfm ?? "—"}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono tabular text-secondary">
                            {p.rpm ?? "—"}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono font-semibold tabular text-ink">
                            {p.feed_ipm ?? "—"}
                          </td>
                          <td className="px-3 py-2.5 font-mono text-[11px] text-secondary">
                            {[p.feed_per_tooth, p.depth_of_cut].filter(Boolean).join(" · ") || "—"}
                          </td>
                          <td className="px-4 py-2.5 text-[11px] text-secondary">
                            {p.coolant || "—"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Ranked Cited Historical Records */}
          <section className="overflow-hidden rounded-card border border-line bg-surface">
            <div className="flex items-center justify-between border-b border-line bg-subtle/60 px-5 py-2.5">
              <h2 className="text-xs font-semibold text-ink">
                Cited Historical Records ({result.citations.length})
              </h2>
              <span className="provenance">RANKED BY CHROMADB COSINE + REV CURRENCY</span>
            </div>
            <div className="divide-y divide-line">
              {result.citations.map((c) => {
                const selected = activeDocCode === c.doc_code;
                return (
                  <div
                    key={c.doc_code}
                    onClick={() => onSelectDoc(c.doc_code, true)}
                    className={`cursor-pointer px-5 py-3.5 transition-colors ${
                      selected
                        ? "border-l-[3px] border-l-brand bg-brand-soft/40"
                        : "hover:bg-subtle/80"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-xs font-semibold text-brand-text">
                          {c.doc_code}
                        </span>
                        <DocTypeBadge type={c.doc_type} />
                        <RevisionStatusBadge
                          revision={c.revision}
                          isSuperseded={c.is_superseded}
                        />
                        <span className="font-mono text-[11px] text-muted">
                          Part #{c.part_number}
                        </span>
                      </div>

                      <div className="flex items-center gap-3 font-mono text-[11px] tabular text-muted">
                        {c.actual_run_time_min != null && (
                          <span className="inline-flex items-center gap-1 text-secondary">
                            <Clock className="h-3 w-3" />
                            {c.actual_run_time_min}m act
                            {c.planned_cycle_time_min != null
                              ? ` / ${c.planned_cycle_time_min}m plan`
                              : ""}
                          </span>
                        )}
                        <span className="font-semibold text-ink">
                          {Math.round(c.relevance_score * 100)}%
                        </span>
                      </div>
                    </div>

                    <div className="mt-1.5 text-[13px] font-medium text-ink">{c.title}</div>
                    <p className="mt-1 line-clamp-2 font-mono text-[11px] leading-relaxed text-muted">
                      {c.matched_excerpt}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
