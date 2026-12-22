import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  FileText,
  Flag,
  Layers,
  ShieldCheck,
  SlidersHorizontal,
  Wrench,
  X,
} from "lucide-react";
import { api } from "../api";
import { useBrandTheme } from "../lib/brand-theme";
import type { DocumentDetail, SearchResponse } from "../types";
import { ConfidencePill, DocTypeBadge, RevisionStatusBadge } from "./Badge";

export type VerificationStatus = "accepted" | "flagged";

interface EvidenceInspectorProps {
  docCode: string | null;
  refreshKey?: number;
  latestSearch: SearchResponse | null;
  includeSuperseded: boolean;
  onToggleIncludeSuperseded: (next: boolean) => void;
  engineerAuditView: boolean;
  onToggleEngineerAuditView: (next: boolean) => void;
  verificationStatus?: VerificationStatus;
  onVerifyAnswer?: (status: VerificationStatus) => void;
  onSelectDoc: (docCode: string, openMobile?: boolean) => void;
  onCloseMobile?: () => void;
  mobileOpen?: boolean;
}

function getProvenanceLabel(doc: DocumentDetail): string {
  if (doc.doc_type === "setup_sheet") return `FROM OEM SETUP SHEET · REV ${doc.revision}`;
  if (doc.doc_type === "traveler") return `FROM SHOP TRAVELER · REV ${doc.revision}`;
  return `FROM SHIFT LOG · ${doc.source_format.toUpperCase()}`;
}

function summarizeAnswer(answer: string): string {
  const cleaned = answer
    .split("\n")
    .map((line) => line.replace(/^-\s*/, "").replace(/\*\*/g, "").trim())
    .filter(Boolean);
  return cleaned.slice(0, 3).join(" ");
}

function BinarySwitch({
  checked,
  onChange,
  label,
  hint,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  hint: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5">
      <div className="min-w-0">
        <div className="text-xs font-medium text-slate-800">{label}</div>
        <div className="text-[11px] text-slate-500">{hint}</div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`t-press t-focus relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border ${
          checked
            ? "border-transparent bg-[var(--brand,#D97706)]"
            : "border-slate-300 bg-slate-200"
        }`}
      >
        <span
          className={`pointer-events-none inline-block h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-transform duration-150 ${
            checked ? "translate-x-[18px]" : "translate-x-[2px]"
          }`}
        />
      </button>
    </div>
  );
}

function InspectorStack({
  docCode,
  doc,
  loading,
  error,
  latestSearch,
  includeSuperseded,
  onToggleIncludeSuperseded,
  engineerAuditView,
  onToggleEngineerAuditView,
  verificationStatus,
  onVerifyAnswer,
  onSelectDoc,
}: {
  docCode: string | null;
  doc: DocumentDetail | null;
  loading: boolean;
  error: string | null;
  latestSearch: SearchResponse | null;
  includeSuperseded: boolean;
  onToggleIncludeSuperseded: (next: boolean) => void;
  engineerAuditView: boolean;
  onToggleEngineerAuditView: (next: boolean) => void;
  verificationStatus?: VerificationStatus;
  onVerifyAnswer?: (status: VerificationStatus) => void;
  onSelectDoc: (docCode: string, openMobile?: boolean) => void;
}) {
  const { preset } = useBrandTheme();
  const [copiedAnswer, setCopiedAnswer] = useState(false);
  const [copiedCite, setCopiedCite] = useState(false);

  useEffect(() => {
    setCopiedCite(false);
  }, [docCode]);

  useEffect(() => {
    setCopiedAnswer(false);
  }, [latestSearch?.query]);

  const groundingPercent = useMemo(() => {
    if (!latestSearch || latestSearch.citations.length === 0) return 0;
    const topScores = latestSearch.citations.slice(0, 3).map((c) => c.relevance_score);
    const avg = topScores.reduce((acc, v) => acc + v, 0) / topScores.length;
    const base = Math.round(Math.min(99, Math.max(64, avg * 100)));
    return latestSearch.revision_warnings.length > 0 ? Math.min(base, 86) : base;
  }, [latestSearch]);

  async function handleCopyAnswer() {
    if (!latestSearch) return;
    try {
      await navigator.clipboard.writeText(latestSearch.answer);
      setCopiedAnswer(true);
      window.setTimeout(() => setCopiedAnswer(false), 1800);
    } catch {
      // Clipboard API unavailable in restricted context
    }
  }

  async function handleCopyCitation() {
    if (!doc) return;
    const text = `[${doc.doc_code}] ${doc.title} (Part #${doc.part_number}, Rev ${doc.revision})`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedCite(true);
      window.setTimeout(() => setCopiedCite(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  }

  const hasRevisionRisk =
    (latestSearch && latestSearch.revision_warnings.length > 0) || Boolean(doc?.is_superseded);
  const hasCoverageGap =
    verificationStatus === "flagged" ||
    (doc != null && doc.tooling_records.length === 0 && doc.doc_type === "setup_sheet");

  return (
    <div className="space-y-3.5 p-4">
      {/* Card 1: Native Chat / SMS-Style Answer & Citation Thread */}
      {latestSearch && (
        <section
          key={latestSearch.query}
          className="t-panel-swap overflow-hidden rounded-xl border border-slate-200 bg-white"
        >
          {/* Thread Header */}
          <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-mono-num text-xs font-bold text-white"
                style={{ backgroundColor: "var(--brand, #D97706)" }}
              >
                {preset.initials}
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-slate-900">
                  Machinist RAG Thread
                </p>
                <p className="truncate font-mono-num text-[10px] text-slate-500">
                  {preset.erp} · {latestSearch.mode}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void handleCopyAnswer()}
              className={`t-press t-focus inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                copiedAnswer
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
              aria-label="Copy grounded answer"
            >
              {copiedAnswer ? (
                <>
                  <Check className="h-3 w-3" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  Copy
                </>
              )}
            </button>
          </div>

          {/* SMS-Style Bubbles */}
          <div className="space-y-2.5 px-3.5 py-3">
            {/* Outbound Query Bubble */}
            <div className="ml-auto max-w-[90%] rounded-2xl rounded-br-sm bg-[var(--brand,#D97706)] px-3.5 py-2.5 text-xs leading-relaxed text-white">
              {latestSearch.query}
            </div>

            {/* Inbound Grounded Answer Bubble */}
            <div className="mr-auto max-w-[94%] rounded-2xl rounded-bl-sm bg-slate-100 px-3.5 py-2.5 text-xs leading-relaxed text-slate-800">
              <p className="line-clamp-4">{summarizeAnswer(latestSearch.answer)}</p>

              {/* Inline Provenance Citation Chips */}
              {latestSearch.citations.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {latestSearch.citations.slice(0, 4).map((c) => {
                    const isSelected = docCode === c.doc_code;
                    const scopeTag =
                      c.doc_type === "setup_sheet"
                        ? `SOP REV ${c.revision}`
                        : c.doc_type === "traveler"
                        ? `TRV REV ${c.revision}`
                        : "SHIFT LOG";
                    return (
                      <button
                        key={c.doc_code}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => onSelectDoc(c.doc_code, false)}
                        className={`t-press t-focus inline-flex cursor-pointer items-center gap-1 rounded-full border px-2 py-0.5 font-mono-num text-[10px] font-semibold ${
                          isSelected
                            ? "border-[var(--brand,#D97706)] bg-[var(--brand,#D97706)] text-white"
                            : "border-slate-200 bg-white text-slate-700 hover:border-[var(--brand-border,#FDE68A)] hover:bg-[var(--brand-soft,#FEF3C7)] hover:text-[var(--brand-text,#92400E)]"
                        }`}
                      >
                        <span>{c.doc_code}</span>
                        <span className="opacity-75">· {scopeTag}</span>
                        <ArrowUpRight className="h-2.5 w-2.5" />
                      </button>
                    );
                  })}
                </div>
              )}

              <p className="mt-2 font-mono-num text-[10px] text-slate-500">
                Delivered · {latestSearch.latency_ms} ms · {latestSearch.citations.length} cited{" "}
                {latestSearch.citations.length === 1 ? "source" : "sources"}
              </p>
            </div>
          </div>

          {/* Confidence-Flagged Verification Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
            <ConfidencePill
              percent={groundingPercent}
              flagged={hasRevisionRisk || verificationStatus === "flagged"}
              animatePop
            />

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-pressed={verificationStatus === "accepted"}
                onClick={() => onVerifyAnswer?.("accepted")}
                className={`t-press t-focus inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                  verificationStatus === "accepted"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                <CheckCircle2 className="h-3 w-3" />
                {verificationStatus === "accepted" ? "Accepted" : "Accept"}
              </button>
              <button
                type="button"
                aria-pressed={verificationStatus === "flagged"}
                onClick={() => onVerifyAnswer?.("flagged")}
                className={`t-press t-focus inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                  verificationStatus === "flagged"
                    ? "border-amber-300 bg-amber-50 text-amber-900"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                <Flag className="h-3 w-3" />
                {verificationStatus === "flagged" ? "Gap flagged" : "Flag gap"}
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Card 2: Knowledge Gap / Index Coverage Callout */}
      {hasRevisionRisk || hasCoverageGap ? (
        <div className="t-drawer-in rounded-xl border border-amber-200 bg-amber-50/90 p-3.5 text-amber-950">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-800">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            {verificationStatus === "flagged"
              ? "Knowledge Gap Flagged"
              : "Index Coverage & Revision Advisory"}
          </div>
          <p className="mt-1 text-xs leading-relaxed text-amber-900">
            {verificationStatus === "flagged"
              ? "Flagged for Manufacturing Engineering review. Ingest the latest shop SOP or shift note to close this retrieval gap."
              : doc?.is_superseded
              ? `${doc.doc_code} is Rev ${doc.revision}, superseded by Rev ${doc.current_part_revision}. Turn off superseded records below to restrict floor searches to active revisions.`
              : "A superseded setup sheet appeared in this query. Verify floor tooling against the latest released revision before cutting metal."}
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/90 p-3.5 text-emerald-950">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-800">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
            Index Coverage Verified
          </div>
          <p className="mt-1 text-xs leading-relaxed text-emerald-900">
            Active citations match the released Part Master revision with normalized SQL tooling
            rows and OCR provenance ready for shop-floor sign-off.
          </p>
        </div>
      )}

      {/* Card 3: Binary Corpus & Role Scope Toggles */}
      <section className="rounded-xl border border-slate-200 bg-white px-4 py-3">
        <div className="flex items-center justify-between pb-1.5">
          <span className="micro-label flex items-center gap-1.5">
            <SlidersHorizontal className="h-3 w-3" />
            Retrieval &amp; Role Scope
          </span>
          <span className="provenance">{engineerAuditView ? "MFG ENG" : "FLOOR OPS"}</span>
        </div>
        <div className="divide-y divide-slate-200">
          <BinarySwitch
            checked={includeSuperseded}
            onChange={onToggleIncludeSuperseded}
            label="Include superseded revisions"
            hint="Surface historical setup sheets with red rev warnings"
          />
          <BinarySwitch
            checked={engineerAuditView}
            onChange={onToggleEngineerAuditView}
            label="Full engineering audit view"
            hint="Show raw OCR transcript and vector chunk metadata"
          />
        </div>
      </section>

      {/* Card 4: Selected Source Provenance Inspector */}
      <section
        key={docCode ?? "empty"}
        className="t-panel-swap overflow-hidden rounded-xl border border-slate-200 bg-white"
      >
        {!docCode ? (
          <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
            <FileText className="h-6 w-6 text-slate-400" />
            <p className="mt-2.5 text-xs font-semibold text-slate-900">No source selected</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              Click any citation, tooling row, or archive record to inspect extracted parameters and
              raw OCR provenance.
            </p>
          </div>
        ) : loading && !doc ? (
          <div className="space-y-3 p-4">
            <div className="h-3.5 w-28 animate-pulse rounded bg-slate-100" />
            <div className="h-5 w-4/5 animate-pulse rounded bg-slate-100" />
            <div className="h-20 w-full animate-pulse rounded-lg bg-slate-100" />
          </div>
        ) : error ? (
          <div className="p-4">
            <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
              {error}
            </div>
          </div>
        ) : doc ? (
          <div className="divide-y divide-slate-200">
            {/* Source Header */}
            <div className="space-y-2.5 px-4 py-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="provenance">{getProvenanceLabel(doc)}</span>
                <button
                  type="button"
                  onClick={() => void handleCopyCitation()}
                  className={`t-press t-focus inline-flex cursor-pointer items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                    copiedCite
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {copiedCite ? (
                    <>
                      <Check className="h-2.5 w-2.5" />
                      Copied ref
                    </>
                  ) : (
                    <>
                      <Copy className="h-2.5 w-2.5" />
                      Copy ref
                    </>
                  )}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono-num text-sm font-semibold text-slate-900">
                  {doc.doc_code}
                </span>
                <DocTypeBadge type={doc.doc_type} />
                <RevisionStatusBadge revision={doc.revision} isSuperseded={doc.is_superseded} />
              </div>

              <h3 className="font-display-serif text-base font-normal leading-snug text-slate-900">
                {doc.title}
              </h3>

              {doc.is_superseded && (
                <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-900">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-700" />
                  <span>
                    <strong>Superseded (Rev {doc.revision}).</strong> Active release for Part #
                    {doc.part_number} is <strong>Rev {doc.current_part_revision}</strong>.
                  </span>
                </div>
              )}
            </div>

            {/* Compact Spec Grid */}
            <div className="grid grid-cols-2 divide-x divide-y divide-slate-200 bg-slate-50/70 text-xs">
              <div className="px-3.5 py-2.5">
                <div className="micro-label">Part &amp; Alloy</div>
                <div className="mt-0.5 font-mono-num font-semibold text-slate-900">
                  {doc.part_number}
                </div>
                <div className="truncate text-[11px] text-slate-600">{doc.material}</div>
              </div>
              <div className="px-3.5 py-2.5">
                <div className="micro-label">Work Center</div>
                <div className="mt-0.5 truncate font-medium text-slate-900">{doc.machine}</div>
                <div className="truncate text-[11px] text-slate-500">{doc.operation}</div>
              </div>
              <div className="px-3.5 py-2.5">
                <div className="micro-label flex items-center gap-1">
                  <Clock className="h-3 w-3" /> Act / Plan
                </div>
                <div className="mt-0.5 font-mono-num font-semibold text-slate-900">
                  {doc.actual_run_time_min != null ? `${doc.actual_run_time_min}m` : "—"}
                  <span className="font-normal text-slate-500">
                    {" "}
                    / {doc.planned_cycle_time_min != null ? `${doc.planned_cycle_time_min}m` : "—"}
                  </span>
                </div>
              </div>
              <div className="px-3.5 py-2.5">
                <div className="micro-label flex items-center gap-1">
                  <Layers className="h-3 w-3" /> OCR &amp; Index
                </div>
                <div className="mt-0.5 font-mono-num font-semibold text-slate-900">
                  {Math.round(doc.extraction_confidence * 100)}% · {doc.chunk_count} vec
                </div>
                <div className="truncate text-[11px] text-slate-500">{doc.author}</div>
              </div>
            </div>

            {/* Extracted Tooling List (Flat hairline rows, no nested card) */}
            {doc.tooling_records.length > 0 && (
              <div className="px-4 py-3.5">
                <div className="mb-2 flex items-center justify-between">
                  <span className="micro-label flex items-center gap-1.5">
                    <Wrench className="h-3 w-3" style={{ color: "var(--brand, #D97706)" }} />
                    Extracted Tooling ({doc.tooling_records.length})
                  </span>
                  <span className="provenance">SQL NORMALIZED</span>
                </div>
                <div className="divide-y divide-slate-200 border-t border-slate-200">
                  {doc.tooling_records.map((t) => (
                    <div key={t.id} className="py-2 text-xs">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-mono-num font-semibold text-[var(--brand-text,#92400E)]">
                          {t.tool_number}
                        </span>
                        <span className="font-mono-num text-[11px] font-semibold text-slate-900">
                          {[
                            t.sfm != null ? `${t.sfm} SFM` : null,
                            t.rpm != null ? `${t.rpm} RPM` : null,
                            t.feed_ipm != null ? `${t.feed_ipm} IPM` : null,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </span>
                      </div>
                      <div className="mt-0.5 font-medium text-slate-800">{t.tool_description}</div>
                      <div className="mt-0.5 text-[11px] text-slate-500">
                        {[t.operation_step, t.feed_per_tooth, t.depth_of_cut, t.coolant]
                          .filter(Boolean)
                          .join(" · ")}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Key Shop-Floor Findings */}
            {doc.key_findings.length > 0 && (
              <div className="space-y-2 px-4 py-3.5">
                <div className="micro-label">Shop-Floor Notes</div>
                <ul className="space-y-1.5 text-xs leading-relaxed text-slate-600">
                  {doc.key_findings.map((f, idx) => (
                    <li key={idx} className="flex gap-2">
                      <span
                        className="font-mono-num font-semibold"
                        style={{ color: "var(--brand, #D97706)" }}
                      >
                        –
                      </span>
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Raw Legacy Source Transcript (Visible in Engineer Audit View) */}
            {engineerAuditView && (
              <div className="space-y-2 px-4 py-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="micro-label">Raw OCR Transcript</span>
                  <span className="max-w-[170px] truncate font-mono-num text-[10px] text-slate-500">
                    {doc.filename}
                  </span>
                </div>
                <pre className="saas-scroll max-h-[260px] overflow-y-auto whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-[11px] leading-relaxed text-slate-800">
                  {doc.raw_text}
                </pre>
              </div>
            )}
          </div>
        ) : null}
      </section>
    </div>
  );
}

export function EvidenceInspector({
  docCode,
  refreshKey = 0,
  latestSearch,
  includeSuperseded,
  onToggleIncludeSuperseded,
  engineerAuditView,
  onToggleEngineerAuditView,
  verificationStatus,
  onVerifyAnswer,
  onSelectDoc,
  onCloseMobile,
  mobileOpen = false,
}: EvidenceInspectorProps) {
  const [doc, setDoc] = useState<DocumentDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!docCode) {
      setDoc(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    api
      .getDocumentByCode(docCode)
      .then((res) => {
        if (!cancelled) setDoc(res);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load source");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [docCode, refreshKey]);

  return (
    <>
      {/* Zone C: Sticky Right-Hand Context & Action Drawer (xl+) */}
      <aside
        aria-label="Context and source evidence drawer"
        className="hidden xl:sticky xl:top-10 xl:flex xl:h-[calc(100vh-40px)] xl:w-[390px] xl:shrink-0 xl:flex-col border-l border-slate-200 bg-[#F8F9FB]"
      >
        <div className="flex h-10 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4">
          <span className="micro-label">Context &amp; Provenance</span>
          {docCode && (
            <span className="font-mono-num text-[11px] font-semibold text-[var(--brand-text,#92400E)]">
              {docCode}
            </span>
          )}
        </div>
        <div className="saas-scroll flex-1 overflow-y-auto">
          <InspectorStack
            docCode={docCode}
            doc={doc}
            loading={loading}
            error={error}
            latestSearch={latestSearch}
            includeSuperseded={includeSuperseded}
            onToggleIncludeSuperseded={onToggleIncludeSuperseded}
            engineerAuditView={engineerAuditView}
            onToggleEngineerAuditView={onToggleEngineerAuditView}
            verificationStatus={verificationStatus}
            onVerifyAnswer={onVerifyAnswer}
            onSelectDoc={onSelectDoc}
          />
        </div>
      </aside>

      {/* Mobile Slide-Over Context Drawer (< xl) */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex justify-end xl:hidden">
          <div
            className="t-backdrop-in fixed inset-0 bg-slate-900/35"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="t-drawer-in relative z-10 flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-[#F8F9FB] shadow-xl">
            <div className="flex h-12 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4">
              <span className="micro-label">
                Context &amp; Provenance {docCode ? `· ${docCode}` : ""}
              </span>
              <button
                type="button"
                onClick={onCloseMobile}
                className="t-press t-focus cursor-pointer rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                aria-label="Close context drawer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="saas-scroll flex-1 overflow-y-auto">
              <InspectorStack
                docCode={docCode}
                doc={doc}
                loading={loading}
                error={error}
                latestSearch={latestSearch}
                includeSuperseded={includeSuperseded}
                onToggleIncludeSuperseded={onToggleIncludeSuperseded}
                engineerAuditView={engineerAuditView}
                onToggleEngineerAuditView={onToggleEngineerAuditView}
                verificationStatus={verificationStatus}
                onVerifyAnswer={onVerifyAnswer}
                onSelectDoc={onSelectDoc}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
