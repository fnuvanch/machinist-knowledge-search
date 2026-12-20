import { useEffect, useState } from "react";
import { AlertTriangle, Clock, Cpu, FileText, Wrench, X } from "lucide-react";
import { api } from "../api";
import type { DocumentDetail } from "../types";
import { DocTypeBadge, RevisionStatusBadge } from "./Badge";

interface EvidenceDrawerProps {
  docCode: string | null;
  onClose: () => void;
}

export function EvidenceDrawer({ docCode, onClose }: EvidenceDrawerProps) {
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
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load document");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [docCode]);

  if (!docCode) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-ink/30 backdrop-blur-[1px]">
      <div className="flex h-full w-full max-w-2xl flex-col bg-surface shadow-2xl border-l border-line">
        <div className="flex items-start justify-between gap-4 border-b border-line bg-rail px-6 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-sm font-semibold text-accent-ink">{docCode}</span>
              {doc && <DocTypeBadge type={doc.doc_type} />}
              {doc && (
                <RevisionStatusBadge
                  revision={doc.revision}
                  isSuperseded={doc.is_superseded}
                />
              )}
            </div>
            <h2 className="mt-1.5 font-serif text-lg font-semibold text-ink">
              {doc ? doc.title : "Loading source record..."}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-control p-1.5 text-muted hover:bg-raised hover:text-ink"
            aria-label="Close evidence drawer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {loading && (
            <div className="rounded-card border border-line bg-raised p-6 text-sm text-muted">
              Fetching historical record from relational store...
            </div>
          )}

          {error && (
            <div className="rounded-card border border-bad/30 bg-bad-soft p-4 text-sm text-bad">
              {error}
            </div>
          )}

          {doc && !loading && (
            <>
              {doc.is_superseded && (
                <div className="flex items-start gap-3 rounded-card border border-bad/30 bg-bad-soft p-3.5 text-sm text-bad">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <div>
                    <p className="font-semibold">Superseded Engineering Record</p>
                    <p className="mt-0.5 text-xs">
                      This record references <strong>Rev {doc.revision}</strong>, but Part #
                      {doc.part_number} is currently released at{" "}
                      <strong>Rev {doc.current_part_revision}</strong>. Do not run on shop floor
                      without checking Revision Guard.
                    </p>
                  </div>
                </div>
              )}

              {/* Metadata grid */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div className="rounded-control border border-line bg-raised px-3 py-2.5">
                  <div className="micro">Part Number</div>
                  <div className="mt-0.5 font-mono text-sm font-semibold text-ink">
                    {doc.part_number}
                  </div>
                </div>
                <div className="rounded-control border border-line bg-raised px-3 py-2.5">
                  <div className="micro">Material</div>
                  <div className="mt-0.5 text-sm font-medium text-ink">{doc.material}</div>
                </div>
                <div className="rounded-control border border-line bg-raised px-3 py-2.5">
                  <div className="micro">Work Center</div>
                  <div className="mt-0.5 text-sm font-medium text-ink">{doc.machine}</div>
                </div>
                <div className="rounded-control border border-line bg-raised px-3 py-2.5">
                  <div className="micro flex items-center gap-1">
                    <Clock className="h-3 w-3" /> Actual / Planned
                  </div>
                  <div className="mt-0.5 font-mono text-sm font-semibold tabular text-ink">
                    {doc.actual_run_time_min != null ? `${doc.actual_run_time_min}m` : "—"} /{" "}
                    {doc.planned_cycle_time_min != null ? `${doc.planned_cycle_time_min}m` : "—"}
                  </div>
                </div>
                <div className="rounded-control border border-line bg-raised px-3 py-2.5">
                  <div className="micro flex items-center gap-1">
                    <Cpu className="h-3 w-3" /> Vector Chunks
                  </div>
                  <div className="mt-0.5 font-mono text-sm font-semibold tabular text-ink">
                    {doc.chunk_count} indexed · {Math.round(doc.extraction_confidence * 100)}% conf
                  </div>
                </div>
                <div className="rounded-control border border-line bg-raised px-3 py-2.5">
                  <div className="micro">Author / Date</div>
                  <div className="mt-0.5 text-xs font-medium text-ink">
                    {doc.author}
                    {doc.recorded_date ? ` · ${doc.recorded_date}` : ""}
                  </div>
                </div>
              </div>

              {/* Extracted Tooling Table */}
              {doc.tooling_records.length > 0 && (
                <div>
                  <div className="mb-2 flex items-center gap-2">
                    <Wrench className="h-4 w-4 text-accent" />
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-secondary">
                      Extracted Tooling &amp; Cutting Parameters ({doc.tooling_records.length})
                    </h3>
                  </div>
                  <div className="overflow-x-auto rounded-card border border-line">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-raised text-[11px] uppercase tracking-wider text-muted border-b border-line">
                        <tr>
                          <th className="px-3 py-2">Tool</th>
                          <th className="px-3 py-2">Description &amp; Step</th>
                          <th className="px-3 py-2 text-right">SFM</th>
                          <th className="px-3 py-2 text-right">RPM</th>
                          <th className="px-3 py-2 text-right">IPM</th>
                          <th className="px-3 py-2">Coolant</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {doc.tooling_records.map((t) => (
                          <tr key={t.id} className="hover:bg-raised/60">
                            <td className="px-3 py-2 font-mono font-semibold text-accent-ink">
                              {t.tool_number}
                            </td>
                            <td className="px-3 py-2">
                              <div className="font-medium text-ink">{t.tool_description}</div>
                              <div className="text-[11px] text-muted">
                                {[t.operation_step, t.feed_per_tooth, t.depth_of_cut]
                                  .filter(Boolean)
                                  .join(" · ")}
                              </div>
                            </td>
                            <td className="px-3 py-2 text-right font-mono tabular">
                              {t.sfm ?? "—"}
                            </td>
                            <td className="px-3 py-2 text-right font-mono tabular">
                              {t.rpm ?? "—"}
                            </td>
                            <td className="px-3 py-2 text-right font-mono tabular">
                              {t.feed_ipm ?? "—"}
                            </td>
                            <td className="px-3 py-2 text-[11px] text-secondary">
                              {t.coolant || "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Key Findings */}
              {doc.key_findings.length > 0 && (
                <div>
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-secondary">
                    Extracted Shop-Floor Findings
                  </h3>
                  <ul className="space-y-1.5 rounded-card border border-line bg-raised p-3.5 text-xs text-secondary">
                    {doc.key_findings.map((f, idx) => (
                      <li key={idx} className="flex gap-2">
                        <span className="font-mono text-accent">•</span>
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Full Raw Source Transcript */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-accent" />
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-secondary">
                      Raw Legacy Source Record ({doc.filename})
                    </h3>
                  </div>
                  <span className="font-mono text-[11px] text-muted">{doc.source_format}</span>
                </div>
                <pre className="whitespace-pre-wrap rounded-card border border-line bg-[#faf8f4] p-4 font-mono text-xs leading-relaxed text-ink">
                  {doc.raw_text}
                </pre>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
