import { useEffect, useState } from "react";
import { AlertTriangle, Clock, FileText, Layers, Wrench, X } from "lucide-react";
import { api } from "../api";
import type { DocumentDetail } from "../types";
import { DocTypeBadge, RevisionStatusBadge } from "./Badge";

interface EvidenceInspectorProps {
  docCode: string | null;
  refreshKey?: number;
  onCloseMobile?: () => void;
  mobileOpen?: boolean;
}

function InspectorBody({
  docCode,
  doc,
  loading,
  error,
}: {
  docCode: string | null;
  doc: DocumentDetail | null;
  loading: boolean;
  error: string | null;
}) {
  if (!docCode) {
    return (
      <div className="flex h-full flex-col items-center justify-center px-6 py-12 text-center">
        <FileText className="h-7 w-7 text-muted/60" />
        <p className="mt-3 text-xs font-semibold text-ink">No Source Record Selected</p>
        <p className="mt-1 max-w-[240px] text-xs leading-relaxed text-muted">
          Select any inline citation, setup sheet, traveler, or shift log to inspect extracted
          tooling and raw OCR provenance side-by-side.
        </p>
      </div>
    );
  }

  if (loading && !doc) {
    return (
      <div className="p-5 space-y-3">
        <div className="h-4 w-28 animate-pulse rounded bg-subtle" />
        <div className="h-5 w-4/5 animate-pulse rounded bg-subtle" />
        <div className="h-24 w-full animate-pulse rounded-card bg-subtle" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-5">
        <div className="rounded-control border border-red-200 bg-red-50 p-3 text-xs text-red-800">
          {error}
        </div>
      </div>
    );
  }

  if (!doc) return null;

  return (
    <div className="divide-y divide-line">
      {/* Header & Status */}
      <div className="px-5 py-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="provenance">SOURCE PROVENANCE · {doc.source_format}</span>
          <span className="font-mono text-[10px] text-muted tabular">
            {Math.round(doc.extraction_confidence * 100)}% conf
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mono text-sm font-semibold text-ink">{doc.doc_code}</span>
          <DocTypeBadge type={doc.doc_type} />
          <RevisionStatusBadge revision={doc.revision} isSuperseded={doc.is_superseded} />
        </div>

        <h3 className="font-serif text-base font-semibold leading-snug text-ink">{doc.title}</h3>

        {doc.is_superseded && (
          <div className="flex items-start gap-2 rounded-control border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-900">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-700" />
            <span>
              <strong>Superseded (Rev {doc.revision}).</strong> Active release for Part #
              {doc.part_number} is <strong>Rev {doc.current_part_revision}</strong>.
            </span>
          </div>
        )}
      </div>

      {/* Compact Spec Grid */}
      <div className="grid grid-cols-2 divide-x divide-y divide-line bg-subtle/60 text-xs">
        <div className="px-4 py-2.5">
          <div className="micro">Part &amp; Material</div>
          <div className="mt-0.5 font-mono font-semibold text-ink">{doc.part_number}</div>
          <div className="truncate text-[11px] text-secondary">{doc.material}</div>
        </div>
        <div className="px-4 py-2.5">
          <div className="micro">Work Center</div>
          <div className="mt-0.5 font-medium text-ink truncate">{doc.machine}</div>
          <div className="truncate text-[11px] text-muted">{doc.operation}</div>
        </div>
        <div className="px-4 py-2.5">
          <div className="micro flex items-center gap-1">
            <Clock className="h-3 w-3" /> Run Time (Act / Plan)
          </div>
          <div className="mt-0.5 font-mono font-semibold tabular text-ink">
            {doc.actual_run_time_min != null ? `${doc.actual_run_time_min}m` : "—"}
            <span className="font-normal text-muted">
              {" "}
              / {doc.planned_cycle_time_min != null ? `${doc.planned_cycle_time_min}m` : "—"}
            </span>
          </div>
        </div>
        <div className="px-4 py-2.5">
          <div className="micro flex items-center gap-1">
            <Layers className="h-3 w-3" /> Indexed Chunks
          </div>
          <div className="mt-0.5 font-mono font-semibold tabular text-ink">
            {doc.chunk_count} {doc.chunk_count === 1 ? "vector" : "vectors"}
          </div>
          <div className="truncate text-[11px] text-muted">
            {doc.author}
            {doc.recorded_date ? ` · ${doc.recorded_date}` : ""}
          </div>
        </div>
      </div>

      {/* Extracted Tooling */}
      {doc.tooling_records.length > 0 && (
        <div className="px-5 py-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="micro flex items-center gap-1.5 text-secondary">
              <Wrench className="h-3 w-3 text-brand" />
              Extracted Tooling ({doc.tooling_records.length})
            </span>
            <span className="provenance">SQL NORMALIZED</span>
          </div>

          <div className="divide-y divide-line rounded-control border border-line bg-surface">
            {doc.tooling_records.map((t) => (
              <div key={t.id} className="px-3 py-2.5 text-xs">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-mono font-semibold text-brand-text">{t.tool_number}</span>
                  <span className="font-mono text-[11px] font-semibold tabular text-ink">
                    {[
                      t.sfm != null ? `${t.sfm} SFM` : null,
                      t.rpm != null ? `${t.rpm} RPM` : null,
                      t.feed_ipm != null ? `${t.feed_ipm} IPM` : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </div>
                <div className="mt-0.5 font-medium text-ink">{t.tool_description}</div>
                <div className="mt-0.5 text-[11px] text-muted">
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
        <div className="px-5 py-4 space-y-2">
          <div className="micro text-secondary">Shop-Floor Notes</div>
          <ul className="space-y-1.5 text-xs leading-relaxed text-secondary">
            {doc.key_findings.map((f, idx) => (
              <li key={idx} className="flex gap-2">
                <span className="font-mono text-brand">–</span>
                <span>{f}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Raw Legacy Source Transcript */}
      <div className="px-5 py-4 space-y-2">
        <div className="flex items-center justify-between">
          <span className="micro text-secondary">Raw Source Transcript</span>
          <span className="font-mono text-[10px] text-muted truncate max-w-[170px]">
            {doc.filename}
          </span>
        </div>
        <pre className="max-h-[340px] overflow-y-auto whitespace-pre-wrap rounded-control border border-line bg-subtle p-3 font-mono text-[11px] leading-relaxed text-ink">
          {doc.raw_text}
        </pre>
      </div>
    </div>
  );
}

export function EvidenceInspector({
  docCode,
  refreshKey = 0,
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
      {/* Zone C: Sticky Docked Right Inspector (xl+) */}
      <aside
        aria-label="Source evidence inspector"
        className="hidden xl:sticky xl:top-10 xl:flex xl:h-[calc(100vh-40px)] xl:w-[390px] xl:shrink-0 xl:flex-col border-l border-line bg-surface"
      >
        <div className="flex h-10 items-center justify-between border-b border-line bg-subtle/70 px-5">
          <span className="micro text-secondary">Evidence Inspector</span>
          {docCode && <span className="font-mono text-[11px] font-semibold text-brand-text">{docCode}</span>}
        </div>
        <div className="flex-1 overflow-y-auto">
          <InspectorBody docCode={docCode} doc={doc} loading={loading} error={error} />
        </div>
      </aside>

      {/* Slide-over Inspector below xl */}
      {mobileOpen && docCode && (
        <div className="fixed inset-0 z-50 flex justify-end bg-ink/30 xl:hidden">
          <div className="flex h-full w-full max-w-md flex-col border-l border-line bg-surface">
            <div className="flex h-12 items-center justify-between border-b border-line bg-subtle px-5">
              <span className="micro text-secondary">Evidence Inspector · {docCode}</span>
              <button
                type="button"
                onClick={onCloseMobile}
                className="rounded-control p-1 text-muted hover:bg-canvas hover:text-ink"
                aria-label="Close inspector"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <InspectorBody docCode={docCode} doc={doc} loading={loading} error={error} />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
