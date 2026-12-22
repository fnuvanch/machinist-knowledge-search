import { FormEvent, Fragment, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  Clock,
  Copy,
  Crosshair,
  Search,
  Wrench,
} from "lucide-react";
import { api } from "../api";
import { DocTypeBadge, RevisionStatusBadge } from "../components/Badge";
import {
  CitationRelevanceChart,
  RetrievalPipelineStrip,
} from "../components/RetrievalChart";
import { useBrandTheme } from "../lib/brand-theme";
import type {
  DashboardSummary,
  DocType,
  PartMaster,
  SearchResponse,
} from "../types";

const SAMPLE_QUESTIONS = [
  "What feeds and speeds worked best on Part #402-B in titanium?",
  "Why did IMP-8840 have splitter blade chatter on 2nd shift?",
  "What coolant concentration and ceramic parameters does Inconel 718-A require?",
  "Compare actual vs planned run times and warmup rules for SFT-2190",
  "What fixture torque prevents floor bow on 7075 aluminum HSG-5520?",
];

const CORPUS_SCOPES: { id: DocType | ""; label: string }[] = [
  { id: "", label: "All records" },
  { id: "setup_sheet", label: "Setup sheets" },
  { id: "traveler", label: "Shop travelers" },
  { id: "shift_log", label: "Shift logs" },
];

interface SearchPageProps {
  summary: DashboardSummary | null;
  parts: PartMaster[];
  activeDocCode: string | null;
  includeSuperseded: boolean;
  onToggleIncludeSuperseded: (next: boolean) => void;
  onSearchResult: (res: SearchResponse) => void;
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
          aria-pressed={isSelected}
          onClick={() => onSelectDoc(code, true)}
          className={`t-press t-focus mx-0.5 inline-flex cursor-pointer items-center gap-0.5 rounded-full border px-2 py-0.5 font-mono-num text-[11px] font-semibold ${
            isSelected
              ? "border-[var(--brand,#D97706)] bg-[var(--brand,#D97706)] text-white"
              : "border-[var(--brand-border,#FDE68A)] bg-[var(--brand-soft,#FEF3C7)] text-[var(--brand-text,#92400E)] hover:border-[var(--brand,#D97706)]"
          }`}
        >
          {code}
          <ArrowUpRight className="h-3 w-3" />
        </button>
      );
    }
    if (seg.startsWith("**") && seg.endsWith("**")) {
      return (
        <strong key={idx} className="font-semibold text-slate-900">
          {seg.slice(2, -2)}
        </strong>
      );
    }
    if (seg.startsWith("*") && seg.endsWith("*") && seg.length > 2) {
      return (
        <span key={idx} className="font-mono-num text-[11px] text-slate-500">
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
  includeSuperseded,
  onToggleIncludeSuperseded,
  onSearchResult,
  onSelectDoc,
}: SearchPageProps) {
  const { preset } = useBrandTheme();
  const [query, setQuery] = useState(SAMPLE_QUESTIONS[0]);
  const [partFilter, setPartFilter] = useState("");
  const [docTypeFilter, setDocTypeFilter] = useState<DocType | "">("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SearchResponse | null>(null);
  const [copiedSynthesis, setCopiedSynthesis] = useState(false);
  const [runCounter, setRunCounter] = useState(0);
  const initialMount = useRef(true);

  async function executeQuery(
    q: string,
    overrides?: {
      part?: string;
      docType?: DocType | "";
      superseded?: boolean;
    }
  ) {
    if (!q.trim()) return;
    setLoading(true);
    setError(null);
    setCopiedSynthesis(false);
    try {
      const res = await api.searchKnowledge({
        query: q.trim(),
        part_number: (overrides?.part ?? partFilter) || null,
        doc_type: (overrides?.docType ?? docTypeFilter) || null,
        include_superseded: overrides?.superseded ?? includeSuperseded,
        top_k: 6,
      });
      setResult(res);
      setRunCounter((c) => c + 1);
      onSearchResult(res);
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

  // Re-run active query when Zone C superseded scope switch toggles
  useEffect(() => {
    if (initialMount.current) {
      initialMount.current = false;
      return;
    }
    if (query.trim()) {
      void executeQuery(query, { superseded: includeSuperseded });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [includeSuperseded]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void executeQuery(query);
  }

  async function handleCopySynthesis() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.answer);
      setCopiedSynthesis(true);
      window.setTimeout(() => setCopiedSynthesis(false), 1800);
    } catch {
      // Ignore clipboard unavailability
    }
  }

  return (
    <div className="space-y-5">
      {/* Editorial Serif Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="provenance">
            FROM {preset.erp.toUpperCase()} · {summary?.total_documents ?? 18} INDEXED RECORDS
          </span>
          <h1 className="mt-1 font-display-serif text-2xl font-normal tracking-tight text-slate-900 sm:text-[28px]">
            Machinist Knowledge Search
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Search verified feeds, speeds, tooling schedules, and shift-log fixes with live
            revision checks.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 self-start rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-800 sm:self-auto">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
          Hybrid index ready
        </div>
      </div>

      {/* 4-Card Equal-Height KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="micro-label">Indexed Records</p>
          <p className="mt-2 font-mono-num text-2xl font-bold text-slate-900">
            {summary?.total_documents ?? "—"}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {summary
              ? `${summary.setup_sheets_count} setup · ${summary.travelers_count} trav · ${summary.shift_logs_count} logs`
              : "Loading corpus counts"}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="micro-label">Normalized Tooling</p>
          <p className="mt-2 font-mono-num text-2xl font-bold text-slate-900">
            {summary?.total_tooling_records ?? "—"}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {summary ? `${summary.vector_chunks_count} ChromaDB chunks` : "SQL + vector store"}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="micro-label">Query Latency</p>
          <p
            key={`lat-${runCounter}`}
            className="t-score-pop mt-2 font-mono-num text-2xl font-bold text-slate-900"
          >
            {result ? `${result.latency_ms} ms` : "—"}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {result ? `${result.citations.length} ranked citations` : "Hybrid semantic + SQL"}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="micro-label">Revision Holds</p>
          <p
            className={`mt-2 font-mono-num text-2xl font-bold ${
              (summary?.blocked_orders_count ?? 0) > 0 ? "text-rose-700" : "text-emerald-700"
            }`}
          >
            {summary?.blocked_orders_count ?? "—"}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {summary
              ? `${summary.open_revision_alerts_count} open ECN alert${
                  summary.open_revision_alerts_count === 1 ? "" : "s"
                }`
              : "Revision Guard interlock"}
          </p>
        </div>
      </div>

      {/* Inline SVG Retrieval Pipeline Indicator */}
      <RetrievalPipelineStrip
        queryKey={`pipe-${runCounter}`}
        latencyMs={result?.latency_ms}
        sourceCount={result?.citations.length ?? 0}
        vectorBackend={summary?.vector_backend ?? "chromadb-persistent"}
        mode={result?.mode ?? summary?.llm_mode ?? "grounded"}
      />

      {/* Query Console (Flat Single Card with Internal Hairline Dividers) */}
      <section className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-200">
        <form onSubmit={handleSubmit} className="flex flex-col gap-2.5 p-4 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder='Ask e.g. "What feeds and speeds worked best on Part #402-B in titanium?"'
              className="t-focus w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[var(--brand,#D97706)] focus:bg-white focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="t-press t-focus inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[var(--brand,#D97706)] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[var(--brand-hover,#B45309)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Crosshair className="h-3.5 w-3.5" />
            {loading ? "Searching..." : "Search index"}
          </button>
        </form>

        {/* Corpus Scope Pills & Part Filter */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50/70 px-4 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Corpus scope">
            <span className="micro-label mr-1">Scope</span>
            {CORPUS_SCOPES.map((scope) => {
              const active = docTypeFilter === scope.id;
              return (
                <button
                  key={scope.id || "all"}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setDocTypeFilter(scope.id);
                    void executeQuery(query, { docType: scope.id });
                  }}
                  className={`t-press t-focus cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                    active
                      ? "border-[var(--brand,#D97706)] bg-[var(--brand,#D97706)] text-white"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  {scope.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-1.5">
              <span className="micro-label">Part</span>
              <select
                value={partFilter}
                onChange={(e) => {
                  const next = e.target.value;
                  setPartFilter(next);
                  void executeQuery(query, { part: next });
                }}
                className="t-focus cursor-pointer rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-800"
              >
                <option value="">Auto-detect</option>
                {parts.map((p) => (
                  <option key={p.part_number} value={p.part_number}>
                    {p.part_number} (Rev {p.current_revision})
                  </option>
                ))}
              </select>
            </label>

            <label className="flex cursor-pointer items-center gap-1.5 text-slate-600">
              <input
                type="checkbox"
                checked={includeSuperseded}
                onChange={(e) => onToggleIncludeSuperseded(e.target.checked)}
                className="h-3.5 w-3.5 cursor-pointer accent-[var(--brand,#D97706)]"
              />
              <span>Include superseded</span>
            </label>
          </div>
        </div>

        {/* Example Shop-Floor Queries */}
        <div className="flex flex-wrap items-center gap-1.5 px-4 py-2.5">
          <span className="micro-label mr-1">Common floor queries</span>
          {SAMPLE_QUESTIONS.map((sample) => {
            const isCurrent = query.trim() === sample;
            return (
              <button
                key={sample}
                type="button"
                aria-pressed={isCurrent}
                onClick={() => {
                  setQuery(sample);
                  void executeQuery(sample);
                }}
                className={`t-press t-focus cursor-pointer rounded-lg border px-2.5 py-1 text-left text-[11px] font-medium ${
                  isCurrent
                    ? "border-[var(--brand-border,#FDE68A)] bg-[var(--brand-soft,#FEF3C7)] text-[var(--brand-text,#92400E)]"
                    : "border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:bg-white hover:text-slate-900"
                }`}
              >
                {sample}
              </button>
            );
          })}
        </div>
      </section>

      {error && (
        <div className="t-drawer-in rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
          {error}
        </div>
      )}

      {result && (
        <div className="space-y-5">
          {/* Revision Guard Advisory if superseded record cited */}
          {result.revision_warnings.length > 0 && (
            <div className="t-drawer-in flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" />
              <div className="space-y-0.5">
                <div className="font-semibold">Superseded revision cited</div>
                {result.revision_warnings.map((w, i) => (
                  <p key={i} className="leading-relaxed">
                    {w}
                  </p>
                ))}
              </div>
            </div>
          )}

          {/* Grounded Synthesis Panel */}
          <section className="rounded-xl border border-slate-200 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="provenance">GROUNDED ANSWER · FROM CHROMADB + SQL</span>
                {result.detected_part_number && (
                  <span className="rounded-full border border-[var(--brand-border,#FDE68A)] bg-[var(--brand-soft,#FEF3C7)] px-2 py-0.5 font-mono-num text-[10px] font-semibold text-[var(--brand-text,#92400E)]">
                    Part #{result.detected_part_number}
                  </span>
                )}
                {result.detected_material && (
                  <span className="font-mono-num text-[11px] text-slate-500">
                    · {result.detected_material}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2.5">
                <span className="font-mono-num text-[11px] text-slate-500">
                  {result.citations.length} sources · {result.latency_ms} ms
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopySynthesis()}
                  className={`t-press t-focus inline-flex cursor-pointer items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                    copiedSynthesis
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  }`}
                >
                  {copiedSynthesis ? (
                    <>
                      <Check className="h-3 w-3" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      Copy answer
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="space-y-2 px-5 py-4 text-[13px] leading-relaxed text-slate-600">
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

          {/* EvilCharts-Style SVG Citation Relevance Distribution */}
          <CitationRelevanceChart
            citations={result.citations}
            activeDocCode={activeDocCode}
            onSelectDoc={onSelectDoc}
          />

          {/* Extracted Tooling & Cutting Parameters Table */}
          {result.recommended_parameters.length > 0 && (
            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-3">
                <div className="flex items-center gap-2">
                  <Wrench className="h-3.5 w-3.5" style={{ color: "var(--brand, #D97706)" }} />
                  <h2 className="text-xs font-semibold text-slate-900">
                    Cutting Parameters &amp; Tooling Schedule
                  </h2>
                </div>
                <span className="text-[11px] text-slate-500">Click a row to inspect source</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-4 py-2.5">Source</th>
                      <th className="px-3 py-2.5">Tool</th>
                      <th className="px-3 py-2.5">Cutter &amp; Step</th>
                      <th className="px-3 py-2.5 text-right">SFM</th>
                      <th className="px-3 py-2.5 text-right">RPM</th>
                      <th className="px-3 py-2.5 text-right">IPM</th>
                      <th className="px-3 py-2.5">Load / DOC</th>
                      <th className="px-4 py-2.5">Coolant</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {result.recommended_parameters.map((p, idx) => {
                      const selected = activeDocCode === p.doc_code;
                      return (
                        <tr
                          key={`${p.doc_code}-${p.tool_number}-${idx}`}
                          role="row"
                          aria-selected={selected}
                          tabIndex={0}
                          onClick={() => onSelectDoc(p.doc_code, true)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              onSelectDoc(p.doc_code, true);
                            }
                          }}
                          className={`t-focus cursor-pointer transition-colors ${
                            selected
                              ? "border-l-[3px] border-l-[var(--brand,#D97706)] bg-[var(--brand-soft,#FEF3C7)]/40"
                              : p.is_superseded
                              ? "border-l-[3px] border-l-transparent bg-rose-50/40 hover:bg-rose-50/70"
                              : "border-l-[3px] border-l-transparent hover:bg-slate-50"
                          }`}
                        >
                          <td className="whitespace-nowrap px-4 py-2.5">
                            <div className="font-mono-num font-semibold text-[var(--brand-text,#92400E)]">
                              {p.doc_code}
                            </div>
                            <div className="font-mono-num text-[10px] text-slate-500">
                              Rev {p.revision}
                              {p.is_superseded ? " · old" : ""}
                            </div>
                          </td>
                          <td className="px-3 py-2.5 font-mono-num font-semibold text-slate-900">
                            {p.tool_number}
                          </td>
                          <td className="px-3 py-2.5">
                            <div className="font-medium text-slate-900">{p.tool_description}</div>
                            <div className="text-[11px] text-slate-500">{p.operation_step}</div>
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono-num font-semibold text-slate-900">
                            {p.sfm ?? "—"}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono-num text-slate-600">
                            {p.rpm ?? "—"}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono-num font-semibold text-slate-900">
                            {p.feed_ipm ?? "—"}
                          </td>
                          <td className="px-3 py-2.5 font-mono-num text-[11px] text-slate-600">
                            {[p.feed_per_tooth, p.depth_of_cut].filter(Boolean).join(" · ") || "—"}
                          </td>
                          <td className="px-4 py-2.5 text-[11px] text-slate-600">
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

          {/* Ranked Cited Historical Records Master List */}
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-3">
              <h2 className="text-xs font-semibold text-slate-900">
                Cited Historical Records ({result.citations.length})
              </h2>
              <span className="text-[11px] text-slate-500">
                Ranked by semantic match and revision currency
              </span>
            </div>
            <div className="divide-y divide-slate-200" role="listbox" aria-label="Cited records">
              {result.citations.map((c) => {
                const selected = activeDocCode === c.doc_code;
                return (
                  <div
                    key={c.doc_code}
                    role="option"
                    aria-selected={selected}
                    tabIndex={0}
                    onClick={() => onSelectDoc(c.doc_code, true)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onSelectDoc(c.doc_code, true);
                      }
                    }}
                    className={`t-focus cursor-pointer px-5 py-3.5 transition-colors ${
                      selected
                        ? "border-l-[3px] border-l-[var(--brand,#D97706)] bg-[var(--brand-soft,#FEF3C7)]/40"
                        : "border-l-[3px] border-l-transparent hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono-num text-xs font-semibold text-[var(--brand-text,#92400E)]">
                          {c.doc_code}
                        </span>
                        <DocTypeBadge type={c.doc_type} />
                        <RevisionStatusBadge
                          revision={c.revision}
                          isSuperseded={c.is_superseded}
                        />
                        <span className="font-mono-num text-[11px] text-slate-500">
                          Part #{c.part_number}
                        </span>
                      </div>

                      <div className="flex items-center gap-3 font-mono-num text-[11px] text-slate-500">
                        {c.actual_run_time_min != null && (
                          <span className="inline-flex items-center gap-1 text-slate-600">
                            <Clock className="h-3 w-3" />
                            {c.actual_run_time_min}m act
                            {c.planned_cycle_time_min != null
                              ? ` / ${c.planned_cycle_time_min}m plan`
                              : ""}
                          </span>
                        )}
                        <span className="font-semibold text-slate-900">
                          {Math.round(c.relevance_score * 100)}%
                        </span>
                      </div>
                    </div>

                    <div className="mt-1.5 text-[13px] font-medium text-slate-900">{c.title}</div>
                    <p className="mt-1 line-clamp-2 font-mono text-[11px] leading-relaxed text-slate-500">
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
