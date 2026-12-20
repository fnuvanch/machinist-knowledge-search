import { FormEvent, Fragment, useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  Clock,
  FileSearch,
  Search,
  Sparkles,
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

const PRESET_QUERIES = [
  "What feeds and speeds worked best on Part #402-B in titanium?",
  "Why did IMP-8840 have splitter blade chatter on 2nd shift and how was it fixed?",
  "What coolant concentration and ceramic parameters does Inconel 718-A require?",
  "Compare actual vs planned run times and thermal warmup rules for SFT-2190",
  "What fixture torque prevents floor bow on 7075 aluminum HSG-5520?",
];

interface SearchPageProps {
  summary: DashboardSummary | null;
  parts: PartMaster[];
  onInspectDoc: (docCode: string) => void;
}

function renderFormattedLine(
  line: string,
  onInspectDoc: (docCode: string) => void
) {
  // Split on **[DOC-CODE]**, [DOC-CODE], or **bold**
  const parts = line.split(/(\*\*\[[A-Z0-9-]+\]\*\*|\[[A-Z0-9-]+\]|\*\*[^*]+\*\*)/g);
  return parts.map((segment, idx) => {
    const citedBold = segment.match(/^\*\*\[([A-Z0-9-]+)\]\*\*$/);
    const citedPlain = segment.match(/^\[([A-Z0-9-]+)\]$/);
    if (citedBold || citedPlain) {
      const code = (citedBold || citedPlain)![1];
      return (
        <button
          key={idx}
          type="button"
          onClick={() => onInspectDoc(code)}
          className="mx-0.5 inline-flex items-center gap-0.5 rounded bg-accent-soft px-1.5 py-0.5 font-mono text-[11px] font-semibold text-accent-ink hover:bg-accent hover:text-white transition"
        >
          {code}
          <ArrowUpRight className="h-3 w-3" />
        </button>
      );
    }
    if (segment.startsWith("**") && segment.endsWith("**")) {
      return (
        <strong key={idx} className="font-semibold text-ink">
          {segment.slice(2, -2)}
        </strong>
      );
    }
    return <Fragment key={idx}>{segment}</Fragment>;
  });
}

export function SearchPage({ summary, parts, onInspectDoc }: SearchPageProps) {
  const [query, setQuery] = useState(PRESET_QUERIES[0]);
  const [partFilter, setPartFilter] = useState<string>("");
  const [docTypeFilter, setDocTypeFilter] = useState<DocType | "">("");
  const [includeSuperseded, setIncludeSuperseded] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SearchResponse | null>(null);

  async function runSearch(q: string) {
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
    } catch (err) {
      setError(err instanceof Error ? err.message : "Search failed");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // Run the canonical titanium Part #402-B query on initial load so the workbench is live immediately
    void runSearch(PRESET_QUERIES[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void runSearch(query);
  }

  return (
    <div className="space-y-6">
      {/* Header + KPI Strip */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="micro">Context-Aware Shop-Floor RAG</div>
          <h1 className="mt-1 font-serif text-2xl font-semibold text-ink sm:text-3xl">
            Ask the Engineering Knowledge Base
          </h1>
          <p className="mt-1 text-sm text-muted">
            Query legacy CNC setup sheets, scanned shop travelers, and handwritten shift logs with
            verified source citations and live revision status.
          </p>
        </div>

        {summary && (
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
            <div className="rounded-control border border-line bg-surface px-3.5 py-2 shadow-raise">
              <div className="micro">Records</div>
              <div className="font-mono text-lg font-semibold tabular text-ink">
                {summary.total_documents}
              </div>
            </div>
            <div className="rounded-control border border-line bg-surface px-3.5 py-2 shadow-raise">
              <div className="micro">Tooling Rows</div>
              <div className="font-mono text-lg font-semibold tabular text-ink">
                {summary.total_tooling_records}
              </div>
            </div>
            <div className="rounded-control border border-line bg-surface px-3.5 py-2 shadow-raise">
              <div className="micro">Rev Blocks</div>
              <div
                className={`font-mono text-lg font-semibold tabular ${
                  summary.blocked_orders_count > 0 ? "text-bad" : "text-good"
                }`}
              >
                {summary.blocked_orders_count}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Search Form Card */}
      <div className="rounded-card border border-line bg-surface p-5 shadow-raise space-y-4">
        <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder='Ask e.g. "What feeds and speeds worked best on Part #402-B in titanium?"'
              className="w-full rounded-control border border-line bg-raised py-2.5 pl-10 pr-4 text-sm text-ink placeholder:text-muted focus:border-accent focus:bg-surface focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-control bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-50 transition"
          >
            <Sparkles className="h-4 w-4" />
            {loading ? "Searching..." : "Search Knowledge"}
          </button>
        </form>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3 border-t border-line pt-3 text-xs">
          <label className="flex items-center gap-2 text-secondary">
            <span className="micro">Part</span>
            <select
              value={partFilter}
              onChange={(e) => setPartFilter(e.target.value)}
              className="rounded-control border border-line bg-raised px-2.5 py-1.5 text-xs text-ink"
            >
              <option value="">Auto-detect / All Parts</option>
              {parts.map((p) => (
                <option key={p.part_number} value={p.part_number}>
                  {p.part_number} (Rev {p.current_revision}) — {p.part_name}
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-2 text-secondary">
            <span className="micro">Record Type</span>
            <select
              value={docTypeFilter}
              onChange={(e) => setDocTypeFilter(e.target.value as DocType | "")}
              className="rounded-control border border-line bg-raised px-2.5 py-1.5 text-xs text-ink"
            >
              <option value="">All Record Types</option>
              <option value="setup_sheet">CNC Setup Sheets</option>
              <option value="traveler">Scanned Shop Travelers</option>
              <option value="shift_log">Handwritten Shift Logs</option>
            </select>
          </label>

          <label className="ml-auto flex cursor-pointer items-center gap-2 text-secondary">
            <input
              type="checkbox"
              checked={includeSuperseded}
              onChange={(e) => setIncludeSuperseded(e.target.checked)}
              className="h-3.5 w-3.5 rounded accent-[var(--accent)]"
            />
            <span>Include superseded revisions (with warnings)</span>
          </label>
        </div>

        {/* Preset Machinist Chips */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="micro mr-1">Try asking:</span>
          {PRESET_QUERIES.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => {
                setQuery(preset);
                void runSearch(preset);
              }}
              className="rounded-pill border border-line bg-raised px-3 py-1 text-xs text-secondary hover:border-accent/40 hover:bg-accent-soft hover:text-accent-ink transition text-left"
            >
              {preset}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-card border border-bad/30 bg-bad-soft p-4 text-sm text-bad">
          {error}
        </div>
      )}

      {/* Results Area */}
      {result && (
        <div className="space-y-6">
          {/* Revision Guard Warnings */}
          {result.revision_warnings.length > 0 && (
            <div className="rounded-card border border-bad/30 bg-bad-soft p-4 text-sm text-bad">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <div className="space-y-1">
                  <div className="font-semibold">
                    Revision Guard Advisory — Superseded Record Cited
                  </div>
                  {result.revision_warnings.map((w, i) => (
                    <p key={i} className="text-xs leading-relaxed">
                      {w}
                    </p>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Grounded Answer Card */}
          <div className="rounded-card border border-line bg-surface p-6 shadow-raise">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
              <div className="flex items-center gap-2">
                <FileSearch className="h-4 w-4 text-accent" />
                <h2 className="font-serif text-lg font-semibold text-ink">
                  Grounded Machinist Answer
                </h2>
                {result.detected_part_number && (
                  <span className="rounded-pill bg-accent-soft px-2.5 py-0.5 font-mono text-[11px] font-semibold text-accent-ink">
                    Part #{result.detected_part_number}
                  </span>
                )}
                {result.detected_material && (
                  <span className="rounded-pill bg-raised px-2.5 py-0.5 text-[11px] font-medium text-secondary ring-1 ring-line">
                    {result.detected_material}
                  </span>
                )}
              </div>
              <div className="font-mono text-[11px] text-muted tabular">
                {result.mode} · {result.citations.length} cited records · {result.latency_ms} ms
              </div>
            </div>

            <div className="space-y-2 text-sm leading-relaxed text-secondary">
              {result.answer.split("\n").map((line, i) => {
                if (!line.trim()) return <div key={i} className="h-1" />;
                const isBullet = line.trim().startsWith("- ");
                return (
                  <p key={i} className={isBullet ? "pl-3" : ""}>
                    {renderFormattedLine(line, onInspectDoc)}
                  </p>
                );
              })}
            </div>
          </div>

          {/* Recommended Feeds & Speeds Structured Table */}
          {result.recommended_parameters.length > 0 && (
            <div className="rounded-card border border-line bg-surface shadow-raise overflow-hidden">
              <div className="flex items-center justify-between border-b border-line bg-rail px-5 py-3.5">
                <div className="flex items-center gap-2">
                  <Wrench className="h-4 w-4 text-accent" />
                  <h3 className="text-sm font-semibold text-ink">
                    Extracted Feeds, Speeds &amp; Tooling Parameters
                  </h3>
                </div>
                <span className="micro">Click source badge to inspect full setup sheet</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-line bg-raised text-[11px] uppercase tracking-wider text-muted">
                    <tr>
                      <th className="px-4 py-2.5">Source</th>
                      <th className="px-4 py-2.5">Tool</th>
                      <th className="px-4 py-2.5">Cutter &amp; Operation</th>
                      <th className="px-4 py-2.5 text-right">SFM</th>
                      <th className="px-4 py-2.5 text-right">RPM</th>
                      <th className="px-4 py-2.5 text-right">IPM</th>
                      <th className="px-4 py-2.5">Chip Load / DOC</th>
                      <th className="px-4 py-2.5">Coolant</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {result.recommended_parameters.map((p, idx) => (
                      <tr
                        key={`${p.doc_code}-${p.tool_number}-${idx}`}
                        className={p.is_superseded ? "bg-bad-soft/20" : "hover:bg-raised/60"}
                      >
                        <td className="px-4 py-2.5 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onInspectDoc(p.doc_code)}
                            className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-accent-ink hover:underline"
                          >
                            {p.doc_code}
                            <ArrowUpRight className="h-3 w-3" />
                          </button>
                          <div className="mt-0.5 text-[10px] font-mono text-muted">
                            Rev {p.revision}
                            {p.is_superseded ? " (old)" : " (active)"}
                          </div>
                        </td>
                        <td className="px-4 py-2.5 font-mono font-semibold text-ink">
                          {p.tool_number}
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="font-medium text-ink">{p.tool_description}</div>
                          <div className="text-[11px] text-muted">{p.operation_step}</div>
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono font-semibold tabular text-ink">
                          {p.sfm ?? "—"}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono tabular text-secondary">
                          {p.rpm ?? "—"}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono font-semibold tabular text-ink">
                          {p.feed_ipm ?? "—"}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-[11px] text-secondary">
                          {[p.feed_per_tooth, p.depth_of_cut].filter(Boolean).join(" · ") || "—"}
                        </td>
                        <td className="px-4 py-2.5 text-[11px] text-secondary">
                          {p.coolant || "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Cited Historical Records Grid */}
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-ink">
                Cited Historical Records ({result.citations.length})
              </h3>
              <span className="micro">Ranked by ChromaDB cosine similarity + part/rev alignment</span>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {result.citations.map((c) => (
                <article
                  key={c.doc_code}
                  onClick={() => onInspectDoc(c.doc_code)}
                  className="group cursor-pointer rounded-card border border-line bg-surface p-4 shadow-raise hover:border-accent/50 transition space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-xs font-bold text-accent-ink group-hover:underline">
                        {c.doc_code}
                      </span>
                      <DocTypeBadge type={c.doc_type} />
                      <RevisionStatusBadge
                        revision={c.revision}
                        isSuperseded={c.is_superseded}
                      />
                    </div>
                    <span className="font-mono text-[11px] font-semibold tabular text-muted">
                      {Math.round(c.relevance_score * 100)}% match
                    </span>
                  </div>

                  <div>
                    <h4 className="font-medium text-sm text-ink group-hover:text-accent-ink">
                      {c.title}
                    </h4>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                      <span className="font-mono text-secondary">Part #{c.part_number}</span>
                      <span>{c.machine}</span>
                      {c.actual_run_time_min != null && (
                        <span className="inline-flex items-center gap-1 font-mono text-secondary">
                          <Clock className="h-3 w-3" />
                          {c.actual_run_time_min}m actual
                          {c.planned_cycle_time_min != null
                            ? ` / ${c.planned_cycle_time_min}m plan`
                            : ""}
                        </span>
                      )}
                    </div>
                  </div>

                  <pre className="whitespace-pre-wrap rounded-control border border-line bg-raised px-3 py-2 font-mono text-[11px] leading-relaxed text-secondary line-clamp-4">
                    {c.matched_excerpt}
                  </pre>

                  <div className="flex items-center justify-between text-[11px] text-accent-ink font-medium">
                    <span>
                      {c.tooling_records.length > 0
                        ? `${c.tooling_records.length} tooling entries parsed`
                        : "Inspect full OCR transcript"}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      Open source sheet <ArrowUpRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
