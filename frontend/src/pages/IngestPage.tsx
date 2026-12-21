import { FormEvent, useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  FileCode2,
  FileUp,
  Upload,
} from "lucide-react";
import { api } from "../api";
import type { DocType, IncomingDemoFile, IngestResult } from "../types";
import { DocTypeBadge, RevisionStatusBadge } from "../components/Badge";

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
        <h1 className="mt-1 font-serif text-2xl font-semibold tracking-tight text-ink">
          Ingest Legacy Manufacturing Records
        </h1>
        <p className="mt-0.5 text-xs text-muted">
          Parse scanned travelers, CNC setup sheets, or handwritten shift logs into normalized
          relational tooling rows and searchable vector chunks.
        </p>
      </div>

      {/* Incoming Demo Queue */}
      {demos.length > 0 && (
        <section className="rounded-card border border-line bg-surface">
          <div className="flex items-center justify-between border-b border-line bg-subtle/60 px-4 py-2">
            <span className="micro">Staged Sample Files (samples/incoming/)</span>
            <span className="provenance">CLICK TO LOAD INTO COMPOSER</span>
          </div>
          <div className="grid divide-y divide-line sm:grid-cols-2 sm:divide-x sm:divide-y-0">
            {demos.map((d) => (
              <button
                key={d.filename}
                type="button"
                onClick={() => loadSample(d)}
                className="flex items-start gap-2.5 px-4 py-3 text-left hover:bg-subtle transition-colors"
              >
                <FileCode2 className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                <div className="min-w-0">
                  <div className="truncate font-mono text-xs font-semibold text-brand-text">
                    {d.filename}
                  </div>
                  <div className="mt-0.5 text-[11px] text-muted">
                    {d.filename.includes("RevC")
                      ? "Part #402-B Rev C setup sheet — auto-triggers Revision Guard if promoted"
                      : "Part #VLV-309 Duplex 2205 2nd-shift NPT tapping torque log"}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Main Ingestion Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-card border border-line bg-surface p-5 space-y-4"
      >
        <div className="flex items-center gap-1 border-b border-line pb-3">
          <button
            type="button"
            onClick={() => setMode("paste")}
            className={`rounded-control px-3 py-1.5 text-xs font-semibold transition-colors ${
              mode === "paste"
                ? "bg-brand-soft text-brand-text border border-brand-border"
                : "text-secondary hover:bg-subtle"
            }`}
          >
            Paste OCR Transcript
          </button>
          <button
            type="button"
            onClick={() => setMode("file")}
            className={`rounded-control px-3 py-1.5 text-xs font-semibold transition-colors ${
              mode === "file"
                ? "bg-brand-soft text-brand-text border border-brand-border"
                : "text-secondary hover:bg-subtle"
            }`}
          >
            Upload File (.txt, .md, .pdf)
          </button>
        </div>

        {mode === "file" ? (
          <div className="rounded-card border-2 border-dashed border-line bg-subtle p-7 text-center">
            <FileUp className="mx-auto h-7 w-7 text-brand" />
            <p className="mt-2 text-xs font-semibold text-ink">
              Select scanned setup sheet, shop traveler, or shift log
            </p>
            <p className="mt-0.5 text-[11px] text-muted">
              Supports plain text, Markdown, and text-layer PDF exports
            </p>
            <input
              type="file"
              accept=".txt,.md,.pdf"
              onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
              className="mt-4 inline-block text-xs text-secondary file:mr-3 file:rounded-control file:border-0 file:bg-brand file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-brand-hover"
            />
            {selectedFile && (
              <div className="mt-2.5 font-mono text-xs text-brand-text">
                {selectedFile.name} ({Math.ceil(selectedFile.size / 1024)} KB)
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-xs">
                <span className="micro block">Source Filename</span>
                <input
                  value={filename}
                  onChange={(e) => setFilename(e.target.value)}
                  className="w-full rounded-control border border-line bg-subtle px-3 py-1.5 font-mono text-xs text-ink"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="micro block">Document Type</span>
                <select
                  value={docTypeHint}
                  onChange={(e) => setDocTypeHint(e.target.value as DocType | "")}
                  className="w-full rounded-control border border-line bg-subtle px-3 py-1.5 text-xs text-ink"
                >
                  <option value="">Auto-detect from text</option>
                  <option value="setup_sheet">CNC Setup Sheet</option>
                  <option value="traveler">Scanned Shop Traveler</option>
                  <option value="shift_log">Handwritten Shift Log</option>
                </select>
              </label>
            </div>

            <label className="block space-y-1 text-xs">
              <span className="micro block">OCR / Legacy Record Transcript</span>
              <textarea
                rows={11}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder="Paste scanned setup sheet, shop traveler, or shift log text, or load one of the staged samples above..."
                className="w-full rounded-control border border-line bg-subtle p-3 font-mono text-xs leading-relaxed text-ink focus:border-brand focus:bg-surface focus:outline-none"
              />
            </label>
          </div>
        )}

        {/* Revision Guard Promotion Hook */}
        <div className="rounded-control border border-line bg-subtle p-3.5 space-y-3 text-xs">
          <label className="flex cursor-pointer items-start gap-2.5">
            <input
              type="checkbox"
              checked={promoteRev}
              onChange={(e) => setPromoteRev(e.target.checked)}
              className="mt-0.5 h-3.5 w-3.5 accent-[var(--brand)]"
            />
            <div>
              <div className="font-semibold text-ink">
                Promote Part Revision &amp; Run Revision Guard Sweep
              </div>
              <div className="text-[11px] text-muted">
                If this document carries a newer revision than the active Part Master, bump the
                part and place outdated active shop orders on hold automatically.
              </div>
            </div>
          </label>

          {promoteRev && (
            <div className="grid gap-3 border-t border-line pt-2.5 sm:grid-cols-2">
              <label className="space-y-1">
                <span className="micro block">ECN Number</span>
                <input
                  value={ecnNumber}
                  onChange={(e) => setEcnNumber(e.target.value)}
                  className="w-full rounded-control border border-line bg-surface px-2.5 py-1.5 font-mono text-xs text-ink"
                />
              </label>
              <label className="space-y-1">
                <span className="micro block">Change Summary</span>
                <input
                  value={changeSummary}
                  onChange={(e) => setChangeSummary(e.target.value)}
                  className="w-full rounded-control border border-line bg-surface px-2.5 py-1.5 text-xs text-ink"
                />
              </label>
            </div>
          )}
        </div>

        {error && (
          <div className="rounded-control border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
            {error}
          </div>
        )}

        <div className="flex items-center justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-1.5 rounded-control bg-brand px-4 py-2 text-xs font-semibold text-white hover:bg-brand-hover disabled:opacity-50 transition-colors"
          >
            <Upload className="h-3.5 w-3.5" />
            {submitting ? "Extracting & Indexing..." : "Ingest into SQL + ChromaDB"}
          </button>
        </div>
      </form>

      {/* Post-Ingest Verification Report */}
      {result && (
        <section className="rounded-card border border-emerald-200 bg-surface p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-emerald-800">
              <CheckCircle2 className="h-4 w-4" />
              <span className="text-xs font-semibold">
                Persisted {result.document.doc_code} to SQL &amp; indexed{" "}
                {result.vector_chunks_indexed}{" "}
                {result.vector_chunks_indexed === 1 ? "ChromaDB chunk" : "ChromaDB chunks"}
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

          <div className="grid grid-cols-2 divide-y divide-line rounded-control border border-line bg-subtle text-xs sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            <div className="px-3 py-2">
              <div className="micro">Part #</div>
              <div className="font-mono font-semibold text-ink">{result.document.part_number}</div>
            </div>
            <div className="px-3 py-2">
              <div className="micro">Actual Run</div>
              <div className="font-mono font-semibold text-ink">
                {result.document.actual_run_time_min != null
                  ? `${result.document.actual_run_time_min} min`
                  : "—"}
              </div>
            </div>
            <div className="px-3 py-2">
              <div className="micro">Tooling Rows</div>
              <div className="font-mono font-semibold text-ink">
                {result.document.tooling_records.length}
              </div>
            </div>
            <div className="px-3 py-2">
              <div className="micro">Confidence</div>
              <div className="font-mono font-semibold text-ink">
                {Math.round(result.document.extraction_confidence * 100)}%
              </div>
            </div>
          </div>

          {result.revision_bumped && (
            <div className="flex items-center gap-2 rounded-control border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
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
