import { FormEvent, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, FileCode2, FileUp, Upload } from "lucide-react";
import { api } from "../api";
import { DocTypeBadge, RevisionStatusBadge } from "../components/Badge";
import type { DocType, IncomingDemoFile, IngestResult } from "../types";

interface IngestPageProps {
  resetEpoch: number;
  onIngested: () => Promise<void>;
  onSelectDoc: (docCode: string, openMobile?: boolean) => void;
}

export function IngestPage({ resetEpoch, onIngested, onSelectDoc }: IngestPageProps) {
  const [demos, setDemos] = useState<IncomingDemoFile[]>([]);
  const [mode, setMode] = useState<"paste" | "file">("paste");

  const [filename, setFilename] = useState("manual_shift_note.txt");
  const [rawText, setRawText] = useState("");
  const [docTypeHint, setDocTypeHint] = useState<DocType | "">("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const [promoteRev, setPromoteRev] = useState(false);
  const [ecnNumber, setEcnNumber] = useState("ECN-2026-0412");
  const [changeSummary, setChangeSummary] = useState(
    "Promoted Part #402-B to Rev C upon ingesting SS-402B-03 (R0.188 pocket fillet)."
  );

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<IngestResult | null>(null);

  useEffect(() => {
    setResult(null);
    setError(null);
    setRawText("");
  }, [resetEpoch]);

  useEffect(() => {
    api
      .getIncomingDemos()
      .then(setDemos)
      .catch(() => {});
  }, []);

  function loadSample(demo: IncomingDemoFile) {
    setMode("paste");
    setFilename(demo.filename);
    setRawText(demo.content);
    const isRevC = demo.filename.includes("RevC");
    setDocTypeHint(demo.filename.startsWith("LOG") ? "shift_log" : "setup_sheet");
    setPromoteRev(isRevC);
    setResult(null);
    setError(null);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setResult(null);
    try {
      let res: IngestResult;
      if (mode === "file") {
        if (!selectedFile) {
          throw new Error("Select a .txt, .md, or .pdf record to ingest.");
        }
        res = await api.ingestFile({
          file: selectedFile,
          doc_type_hint: docTypeHint,
          promote_part_revision: promoteRev,
          ecn_number: ecnNumber,
          change_summary: changeSummary,
        });
      } else {
        if (rawText.trim().length < 20) {
          throw new Error("Paste or load a manufacturing record (at least 20 characters).");
        }
        res = await api.ingestText({
          raw_text: rawText,
          filename: filename.trim() || "manual_capture.txt",
          doc_type_hint: docTypeHint || null,
          promote_part_revision: promoteRev,
          ecn_number: ecnNumber,
          change_summary: changeSummary,
        });
      }
      setResult(res);
      await onIngested();
      onSelectDoc(res.document.doc_code, false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ingestion failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <span className="provenance">DUAL-STORE PIPELINE · SQL + CHROMADB</span>
        <h1 className="mt-1 font-display-serif text-2xl font-normal tracking-tight text-slate-900 sm:text-[28px]">
          Ingest Legacy Manufacturing Records
        </h1>
        <p className="mt-1 text-xs text-slate-500">
          Parse scanned travelers, CNC setup sheets, or shift logs into normalized SQL tooling rows
          and searchable vector chunks.
        </p>
      </div>

      {/* Inline SVG Dual-Store Ingestion Pipeline Indicator */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="provenance">INGEST PIPELINE</span>
          <div className="flex flex-wrap items-center gap-1.5" key={result?.document.doc_code ?? "idle"}>
            <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-800">
              OCR / File
            </span>
            <svg width="28" height="12" viewBox="0 0 28 12" fill="none" aria-hidden="true">
              <path
                d="M2 6H24"
                stroke="var(--brand, #D97706)"
                strokeWidth="1.5"
                strokeLinecap="round"
                className="t-flow-path"
              />
              <path
                d="M20.5 2.75L24.5 6L20.5 9.25"
                stroke="var(--brand, #D97706)"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="t-flow-path"
              />
            </svg>
            <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-medium text-indigo-800">
              SQL Tooling
            </span>
            <svg width="28" height="12" viewBox="0 0 28 12" fill="none" aria-hidden="true">
              <path
                d="M2 6H24"
                stroke="#059669"
                strokeWidth="1.5"
                strokeLinecap="round"
                className="t-flow-path"
              />
              <path
                d="M20.5 2.75L24.5 6L20.5 9.25"
                stroke="#059669"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="t-flow-path"
              />
            </svg>
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-800">
              ChromaDB + Rev Guard
            </span>
          </div>
        </div>
        <span className="font-mono-num text-[11px] text-slate-500">
          .txt · .md · text-layer .pdf
        </span>
      </div>

      {/* Incoming Demo Queue */}
      {demos.length > 0 && (
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/70 px-4 py-2.5">
            <span className="micro-label">Staged Sample Files (samples/incoming/)</span>
            <span className="text-[11px] text-slate-500">Click to load into form</span>
          </div>
          <div className="grid divide-y divide-slate-200 sm:grid-cols-2 sm:divide-x sm:divide-y-0">
            {demos.map((d) => {
              const isLoaded = filename === d.filename && rawText.length > 0;
              return (
                <button
                  key={d.filename}
                  type="button"
                  aria-pressed={isLoaded}
                  onClick={() => loadSample(d)}
                  className={`t-press t-focus flex cursor-pointer items-start gap-2.5 px-4 py-3 text-left ${
                    isLoaded
                      ? "bg-[var(--brand-soft,#FEF3C7)]/40"
                      : "hover:bg-slate-50"
                  }`}
                >
                  <FileCode2
                    className="mt-0.5 h-4 w-4 shrink-0"
                    style={{ color: "var(--brand, #D97706)" }}
                  />
                  <div className="min-w-0">
                    <div className="truncate font-mono-num text-xs font-semibold text-[var(--brand-text,#92400E)]">
                      {d.filename}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500">
                      {d.filename.includes("RevC")
                        ? "Part #402-B Rev C setup sheet — triggers Revision Guard when promoted"
                        : "Part #VLV-309 Duplex 2205 2nd-shift NPT tapping torque log"}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Main Ingestion Form */}
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-5"
      >
        <div className="flex items-center gap-1.5 border-b border-slate-200 pb-3">
          <button
            type="button"
            aria-pressed={mode === "paste"}
            onClick={() => setMode("paste")}
            className={`t-press t-focus cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold ${
              mode === "paste"
                ? "border-[var(--brand-border,#FDE68A)] bg-[var(--brand-soft,#FEF3C7)] text-[var(--brand-text,#92400E)]"
                : "border-transparent text-slate-600 hover:bg-slate-100"
            }`}
          >
            Paste OCR text
          </button>
          <button
            type="button"
            aria-pressed={mode === "file"}
            onClick={() => setMode("file")}
            className={`t-press t-focus cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold ${
              mode === "file"
                ? "border-[var(--brand-border,#FDE68A)] bg-[var(--brand-soft,#FEF3C7)] text-[var(--brand-text,#92400E)]"
                : "border-transparent text-slate-600 hover:bg-slate-100"
            }`}
          >
            Upload file (.txt, .md, .pdf)
          </button>
        </div>

        {mode === "file" ? (
          <div className="rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/70 p-7 text-center">
            <FileUp className="mx-auto h-7 w-7" style={{ color: "var(--brand, #D97706)" }} />
            <p className="mt-2 text-xs font-semibold text-slate-900">
              Select scanned setup sheet, shop traveler, or shift log
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Supports plain text, Markdown, and text-layer PDF exports
            </p>
            <input
              type="file"
              accept=".txt,.md,.pdf"
              onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
              className="mt-4 inline-block cursor-pointer text-xs text-slate-600 file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-[var(--brand,#D97706)] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-[var(--brand-hover,#B45309)]"
            />
            {selectedFile && (
              <div className="mt-2.5 font-mono-num text-xs font-medium text-[var(--brand-text,#92400E)]">
                {selectedFile.name} ({Math.ceil(selectedFile.size / 1024)} KB)
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-xs">
                <span className="micro-label block">Source Filename</span>
                <input
                  value={filename}
                  onChange={(e) => setFilename(e.target.value)}
                  className="t-focus w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono-num text-xs text-slate-900 focus:border-[var(--brand,#D97706)] focus:bg-white focus:outline-none"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="micro-label block">Document Type</span>
                <select
                  value={docTypeHint}
                  onChange={(e) => setDocTypeHint(e.target.value as DocType | "")}
                  className="t-focus w-full cursor-pointer rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-900"
                >
                  <option value="">Auto-detect from text</option>
                  <option value="setup_sheet">CNC setup sheet</option>
                  <option value="traveler">Scanned shop traveler</option>
                  <option value="shift_log">Handwritten shift log</option>
                </select>
              </label>
            </div>

            <label className="block space-y-1 text-xs">
              <span className="micro-label block">OCR / Legacy Record Transcript</span>
              <textarea
                rows={10}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder="Paste scanned setup sheet, shop traveler, or shift log text, or load one of the staged samples above..."
                className="t-focus saas-scroll w-full rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-xs leading-relaxed text-slate-900 focus:border-[var(--brand,#D97706)] focus:bg-white focus:outline-none"
              />
            </label>
          </div>
        )}

        {/* Revision Guard Promotion Hook (Flat Hairline Section) */}
        <div className="space-y-3 border-t border-slate-200 pt-4 text-xs">
          <label className="flex cursor-pointer items-start gap-2.5">
            <input
              type="checkbox"
              checked={promoteRev}
              onChange={(e) => setPromoteRev(e.target.checked)}
              className="mt-0.5 h-3.5 w-3.5 cursor-pointer accent-[var(--brand,#D97706)]"
            />
            <div>
              <div className="font-semibold text-slate-900">
                Promote part revision &amp; run Revision Guard sweep
              </div>
              <div className="text-[11px] text-slate-500">
                If this record carries a newer revision than the active Part Master, bump the part
                and place outdated open shop orders on hold automatically.
              </div>
            </div>
          </label>

          {promoteRev && (
            <div className="t-drawer-in grid gap-3 sm:grid-cols-2">
              <label className="space-y-1">
                <span className="micro-label block">ECN Number</span>
                <input
                  value={ecnNumber}
                  onChange={(e) => setEcnNumber(e.target.value)}
                  className="t-focus w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono-num text-xs text-slate-900"
                />
              </label>
              <label className="space-y-1">
                <span className="micro-label block">Change Summary</span>
                <input
                  value={changeSummary}
                  onChange={(e) => setChangeSummary(e.target.value)}
                  className="t-focus w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900"
                />
              </label>
            </div>
          )}
        </div>

        {error && (
          <div className="t-drawer-in rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
            {error}
          </div>
        )}

        <div className="flex items-center justify-end border-t border-slate-200 pt-3">
          <button
            type="submit"
            disabled={submitting}
            className="t-press t-focus inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--brand,#D97706)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--brand-hover,#B45309)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Upload className="h-3.5 w-3.5" />
            {submitting ? "Extracting & indexing..." : "Ingest record"}
          </button>
        </div>
      </form>

      {/* Post-Ingest Verification Report */}
      {result && (
        <section className="t-drawer-in divide-y divide-slate-200 overflow-hidden rounded-xl border border-emerald-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-emerald-50/70 px-5 py-3">
            <div className="flex items-center gap-2 text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span className="text-xs font-semibold">
                Saved {result.document.doc_code} to SQL and indexed{" "}
                <span className="t-score-pop font-mono-num">{result.vector_chunks_indexed}</span>{" "}
                ChromaDB {result.vector_chunks_indexed === 1 ? "chunk" : "chunks"}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <DocTypeBadge type={result.document.doc_type} />
              <RevisionStatusBadge
                revision={result.document.revision}
                isSuperseded={result.document.is_superseded}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 divide-y divide-slate-200 text-xs sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            <div className="px-4 py-3">
              <div className="micro-label">Part #</div>
              <div className="mt-1 font-mono-num font-semibold text-slate-900">
                {result.document.part_number}
              </div>
            </div>
            <div className="px-4 py-3">
              <div className="micro-label">Actual Run</div>
              <div className="mt-1 font-mono-num font-semibold text-slate-900">
                {result.document.actual_run_time_min != null
                  ? `${result.document.actual_run_time_min} min`
                  : "—"}
              </div>
            </div>
            <div className="px-4 py-3">
              <div className="micro-label">Tooling Rows</div>
              <div className="mt-1 font-mono-num font-semibold text-slate-900">
                {result.document.tooling_records.length}
              </div>
            </div>
            <div className="px-4 py-3">
              <div className="micro-label">OCR Confidence</div>
              <div className="mt-1 font-mono-num font-semibold text-slate-900">
                {Math.round(result.document.extraction_confidence * 100)}%
              </div>
            </div>
          </div>

          {result.revision_bumped && (
            <div className="flex items-center gap-2 bg-amber-50 px-5 py-3 text-xs text-amber-900">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>
                Revision Guard promoted Part #{result.document.part_number} to Rev{" "}
                {result.document.revision} and blocked <strong>{result.orders_flagged}</strong>{" "}
                active shop order(s).
              </span>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
