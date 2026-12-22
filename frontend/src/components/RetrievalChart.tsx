import { useState } from "react";
import type { Citation } from "../types";

interface RetrievalPipelineStripProps {
  queryKey: string;
  latencyMs?: number | null;
  sourceCount?: number;
  vectorBackend?: string;
  mode?: string;
}

export function RetrievalPipelineStrip({
  queryKey,
  latencyMs,
  sourceCount = 0,
  vectorBackend = "chromadb-persistent",
  mode = "grounded",
}: RetrievalPipelineStripProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="provenance">RETRIEVAL PIPELINE</span>
        <div className="flex items-center gap-1.5" key={queryKey}>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-800">
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: "var(--brand, #D97706)" }}
            />
            Query
          </span>

          <svg
            width="36"
            height="12"
            viewBox="0 0 36 12"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <path
              d="M2 6H31"
              stroke="var(--brand, #D97706)"
              strokeWidth="1.5"
              strokeLinecap="round"
              className="t-flow-path"
            />
            <path
              d="M27.5 2.75L31.5 6L27.5 9.25"
              stroke="var(--brand, #D97706)"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="t-flow-path"
            />
          </svg>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-medium text-indigo-800">
            Hybrid Index
          </span>

          <svg
            width="36"
            height="12"
            viewBox="0 0 36 12"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <path
              d="M2 6H31"
              stroke="#059669"
              strokeWidth="1.5"
              strokeLinecap="round"
              className="t-flow-path"
            />
            <path
              d="M27.5 2.75L31.5 6L27.5 9.25"
              stroke="#059669"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="t-flow-path"
            />
          </svg>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-800">
            Cited Answer
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3 font-mono-num text-[11px] text-slate-500">
        <span>{vectorBackend}</span>
        <span className="text-slate-300">·</span>
        <span>{mode}</span>
        {latencyMs != null && (
          <>
            <span className="text-slate-300">·</span>
            <span key={`${queryKey}-${latencyMs}`} className="t-score-pop font-semibold text-slate-900">
              {latencyMs} ms · {sourceCount} {sourceCount === 1 ? "source" : "sources"}
            </span>
          </>
        )}
      </div>
    </div>
  );
}

interface CitationRelevanceChartProps {
  citations: Citation[];
  activeDocCode: string | null;
  onSelectDoc: (docCode: string, openMobile?: boolean) => void;
}

export function CitationRelevanceChart({
  citations,
  activeDocCode,
  onSelectDoc,
}: CitationRelevanceChartProps) {
  const [hoveredCode, setHoveredCode] = useState<string | null>(null);

  if (citations.length === 0) return null;

  const displayed = citations.slice(0, 6);
  const hovered = displayed.find((c) => c.doc_code === hoveredCode) ?? null;

  const chartWidth = 560;
  const chartHeight = 148;
  const padTop = 14;
  const padBottom = 28;
  const padLeft = 36;
  const padRight = 14;
  const plotW = chartWidth - padLeft - padRight;
  const plotH = chartHeight - padTop - padBottom;
  const slotW = plotW / displayed.length;
  const barW = Math.min(48, Math.max(24, slotW * 0.56));
  const yTicks = [0, 50, 100];

  return (
    <section className="rounded-xl border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-3">
        <div>
          <span className="provenance">RETRIEVAL RELEVANCE DISTRIBUTION</span>
          <h2 className="mt-0.5 text-xs font-semibold text-slate-900">
            Citation Grounding &amp; Revision Currency
          </h2>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-sm"
              style={{ backgroundColor: "var(--brand, #D97706)" }}
            />
            Current Rev
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm border border-rose-300 bg-rose-100" />
            Superseded (Hatched)
          </span>
        </div>
      </div>

      <div className="relative px-4 py-3">
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          className="h-[156px] w-full overflow-visible"
          role="img"
          aria-label="Citation relevance score chart across retrieved records"
        >
          <defs>
            <linearGradient id="rag-brand-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--brand, #D97706)" stopOpacity="0.95" />
              <stop offset="100%" stopColor="var(--brand, #D97706)" stopOpacity="0.45" />
            </linearGradient>
            <linearGradient id="rag-brand-muted" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#64748B" stopOpacity="0.5" />
              <stop offset="100%" stopColor="#94A3B8" stopOpacity="0.22" />
            </linearGradient>
            <pattern
              id="rag-prior-hatch"
              width="6"
              height="6"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <rect width="6" height="6" fill="#FFF1F2" />
              <line x1="0" y1="0" x2="0" y2="6" stroke="#FDA4AF" strokeWidth="2" />
            </pattern>
          </defs>

          {/* Dashed horizontal gridlines only (no vertical cage lines) */}
          {yTicks.map((tick) => {
            const y = padTop + plotH - (tick / 100) * plotH;
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={chartWidth - padRight}
                  y2={y}
                  stroke="#E5E7EB"
                  strokeDasharray="3 3"
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 8}
                  y={y + 3}
                  textAnchor="end"
                  className="fill-slate-400 font-mono text-[10px]"
                >
                  {tick}%
                </text>
              </g>
            );
          })}

          {displayed.map((c, idx) => {
            const pct = Math.min(100, Math.max(8, Math.round(c.relevance_score * 100)));
            const barH = (pct / 100) * plotH;
            const x = padLeft + idx * slotW + (slotW - barW) / 2;
            const y = padTop + plotH - barH;
            const isSelected = activeDocCode === c.doc_code;
            const isHovered = hoveredCode === c.doc_code;

            const fill = c.is_superseded
              ? "url(#rag-prior-hatch)"
              : isSelected || idx === 0
              ? "url(#rag-brand-grad)"
              : "url(#rag-brand-muted)";

            const stroke = c.is_superseded
              ? "#FB7185"
              : isSelected
              ? "var(--brand, #D97706)"
              : isHovered
              ? "#475569"
              : "transparent";

            return (
              <g
                key={c.doc_code}
                onMouseEnter={() => setHoveredCode(c.doc_code)}
                onMouseLeave={() => setHoveredCode(null)}
                onClick={() => onSelectDoc(c.doc_code, true)}
                className="cursor-pointer"
                role="button"
                tabIndex={0}
                aria-label={`Inspect ${c.doc_code}, ${pct}% relevance, Rev ${c.revision}`}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelectDoc(c.doc_code, true);
                  }
                }}
              >
                {/* Hover lane highlight */}
                {isHovered && (
                  <rect
                    x={padLeft + idx * slotW + 2}
                    y={padTop}
                    width={slotW - 4}
                    height={plotH}
                    rx="6"
                    fill="#F8FAFC"
                  />
                )}

                <rect
                  x={x}
                  y={y}
                  width={barW}
                  height={barH}
                  rx="4"
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={isSelected || c.is_superseded ? "1.5" : "1"}
                  style={{ transition: "opacity 140ms ease, stroke 140ms ease" }}
                />

                <text
                  x={x + barW / 2}
                  y={y - 5}
                  textAnchor="middle"
                  className="fill-slate-700 font-mono text-[10px] font-semibold"
                >
                  {pct}%
                </text>

                <text
                  x={x + barW / 2}
                  y={chartHeight - 10}
                  textAnchor="middle"
                  className={`font-mono text-[10px] ${
                    isSelected ? "fill-slate-900 font-semibold" : "fill-slate-500"
                  }`}
                >
                  {c.doc_code}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Crisp Tabular Tooltip on Hover */}
        {hovered && (
          <div className="pointer-events-none absolute right-4 top-3 z-10 w-60 rounded-lg border border-slate-200 bg-white p-3 text-xs shadow-md t-drawer-in">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono-num font-semibold text-slate-900">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{
                    backgroundColor: hovered.is_superseded
                      ? "#E11D48"
                      : "var(--brand, #D97706)",
                  }}
                />
                {hovered.doc_code}
              </span>
              <span className="font-mono-num font-bold text-slate-900">
                {Math.round(hovered.relevance_score * 100)}%
              </span>
            </div>
            <p className="mt-1 truncate text-[11px] font-medium text-slate-700">{hovered.title}</p>
            <div className="mt-1.5 flex items-center justify-between border-t border-slate-100 pt-1.5 font-mono-num text-[10px] text-slate-500">
              <span>
                Rev {hovered.revision} · {hovered.is_superseded ? "Superseded" : "Current"}
              </span>
              <span>
                {hovered.actual_run_time_min != null ? `${hovered.actual_run_time_min}m act` : hovered.machine}
              </span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
