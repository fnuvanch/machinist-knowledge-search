import { FormEvent, useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Database,
  FileUp,
  Sparkles,
  Upload,
} from "lucide-react";
import { api } from "../api";
import type { DocType, IncomingDemoFile, IngestResult } from "../types";
import { DocTypeBadge, RevisionStatusBadge } from "../components/Badge";

interface IngestPageProps {
  onIngested: () => Promise<void>;
  onInspectDoc: (docCode: string) => void;
}

export function IngestPage({ onIngested, onInspectDoc }: IngestPageProps) {
  const [demos, setDemos] = useState<IncomingDemoFile[]>([]);
  const [mode, setMode] = useState<"paste" | "file">("paste");

  // Paste / OCR transcript state
  const [filename, setFilename] = useState("manual_shift_note.txt");
  const [rawText, setRawText] = useState("");
  const [docTypeHint, setDocTypeHint] = useState<DocType | "">("");

  // File upload state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  // Optional Revision Guard promotion toggle
  const [promoteRev, setPromoteRev] = useState(false);
  const [ecnNumber, setEcnNumber] = useState("ECN-2026-0412");
  const [changeSummary, setChangeSummary] = useState(
    "Released new Rev C titanium setup sheet with enlarged R0.188 corner fillet."
  );

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<IngestResult | null>(null);

  useEffect(() => {
    api
      .getIncomingDemos()
      .then(setDemos)
      .catch(() => {});
  }, []);

  function loadDemo(demo: IncomingDemoFile) {
    setMode("paste");
    setFilename(demo.filename);
    setRawText(demo.content);
    const isRevC = demo.filename.includes("RevC");
    setDocTypeHint(demo.filename.startsWith("LOG") ? "shift_log" : "setup_sheet");
    setPromoteRev(isRevC);
    if (isRevC) {
      setEcnNumber("ECN-2026-0412");
      setChangeSummary(
        "Promoted Part #402-B to Rev C upon ingesting SS-402B-03 (R0.188 pocket fillet + 0.0003 in bore TIR)."
      );
    }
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
          throw new Error("Please select a .txt, .md, or .pdf file to ingest.");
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
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ingestion failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <div className="micro">Dual-Store Extraction Pipeline</div>
        <h1 className="mt-1 font-serif text-2xl font-semibold text-ink sm:text-3xl">
          Ingest Legacy Manufacturing Records
        </h1>
        <p className="mt-1 text-sm text-muted">
          Upload scanned travelers, CNC setup sheets, or handwritten shift logs. EN-101 extracts
          part numbers, revision levels, tooling feeds/speeds, and actual run times into both
          SQL and ChromaDB.
        </p>
      </div>

      {/* Ready-to-test incoming demo files */}
      {demos.length > 0 && (
        <div className="rounded-card border border-accent/30 bg-accent-soft/60 p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-accent-ink">
            <Sparkles className="h-4 w-4" />
            Load an Un-Ingested Demo Record (from samples/incoming/)
          </div>
          <div className="flex flex-wrap gap-2">
            {demos.map((d) => (
              <button
                key={d.filename}
                type="button"
                onClick={() => loadDemo(d)}
                className="rounded-control border border-accent/30 bg-surface px-3 py-2 text-left text-xs hover:bg-raised transition"
              >
                <div className="font-mono font-semibold text-accent-ink">{d.filename}</div>
                <div className="mt-0.5 text-[11px] text-muted">
                  {d.filename.includes("RevC")
                    ? "New Rev C Ti-6Al-4V Setup Sheet — can auto-trigger Revision Guard!"
                    : "Handwritten 2nd shift log for Duplex 2205 NPT tapping"}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Left: Ingestion Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-3 rounded-card border border-line bg-surface p-6 shadow-raise space-y-5"
        >
          <div className="flex items-center gap-2 border-b border-line pb-3">
            <button
              type="button"
              onClick={() => setMode("paste")}
              className={`rounded-control px-3 py-1.5 text-xs font-semibold transition ${
                mode === "paste"
                  ? "bg-accent text-white"
                  : "bg-raised text-secondary hover:text-ink"
              }`}
            >
              Paste OCR / Shift Transcript
            </button>
            <button
              type="button"
              onClick={() => setMode("file")}
              className={`rounded-control px-3 py-1.5 text-xs font-semibold transition ${
                mode === "file"
                  ? "bg-accent text-white"
                  : "bg-raised text-secondary hover:text-ink"
              }`}
            >
              Upload File (.txt, .md, .pdf)
            </button>
          </div>

          {mode === "file" ? (
            <div className="rounded-card border-2 border-dashed border-line bg-raised p-8 text-center">
              <FileUp className="mx-auto h-8 w-8 text-accent" />
              <p className="mt-2 text-sm font-medium text-ink">
                Choose a legacy setup sheet, traveler, or shift log
              </p>
              <p className="mt-1 text-xs text-muted">
                Supports .txt, .md, and text-layer .pdf exports from shop scanners
              </p>
              <input
                type="file"
                accept=".txt,.md,.pdf"
                onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
                className="mt-4 block w-full text-xs text-secondary file:mr-3 file:rounded-control file:border-0 file:bg-accent file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-accent-hover"
              />
              {selectedFile && (
                <div className="mt-3 font-mono text-xs text-accent-ink">
                  Selected: {selectedFile.name} ({Math.ceil(selectedFile.size / 1024)} KB)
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
                    className="w-full rounded-control border border-line bg-raised px-3 py-2 font-mono text-xs text-ink"
                  />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="micro block">Record Type Hint</span>
                  <select
                    value={docTypeHint}
                    onChange={(e) => setDocTypeHint(e.target.value as DocType | "")}
                    className="w-full rounded-control border border-line bg-raised px-3 py-2 text-xs text-ink"
                  >
                    <option value="">Auto-detect from document</option>
                    <option value="setup_sheet">CNC Setup Sheet</option>
                    <option value="traveler">Scanned Shop Traveler</option>
                    <option value="shift_log">Handwritten Shift Log</option>
                  </select>
                </label>
              </div>

              <label className="block space-y-1 text-xs">
                <span className="micro block">Raw OCR / Legacy Document Text</span>
                <textarea
                  rows={12}
                  value={rawText}
                  onChange={(e) => setRawText(e.target.value)}
                  placeholder="Paste scanned setup sheet, shop traveler, or shift log text here, or click a demo button above..."
                  className="w-full rounded-control border border-line bg-[#faf8f4] p-3 font-mono text-xs leading-relaxed text-ink"
                />
              </label>
            </div>
          )}

          {/* Revision Guard Promotion Toggle */}
          <div className="rounded-control border border-line bg-raised p-4 space-y-3 text-xs">
            <label className="flex cursor-pointer items-start gap-2.5">
              <input
                type="checkbox"
                checked={promoteRev}
                onChange={(e) => setPromoteRev(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[var(--accent)]"
              />
              <div>
                <div className="font-semibold text-ink">
                  Promote Part Revision &amp; Trigger Revision Guard Sweep
                </div>
                <div className="text-[11px] text-muted">
                  If the ingested document carries a newer revision than the current Part Master,
                  automatically bump the part revision and block outdated active shop orders.
                </div>
              </div>
            </label>

            {promoteRev && (
              <div className="grid gap-3 pt-2 border-t border-line sm:grid-cols-2">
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
            <div className="rounded-control border border-bad/30 bg-bad-soft p-3 text-xs text-bad">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-control bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-50 transition"
          >
            <Upload className="h-4 w-4" />
            {submitting ? "Extracting & Indexing..." : "Extract to SQL + Index into ChromaDB"}
          </button>
        </form>

        {/* Right: Extraction Result Preview */}
        <div className="lg:col-span-2 space-y-4">
          {!result ? (
            <div className="rounded-card border border-line bg-surface p-6 shadow-raise space-y-3 text-xs text-secondary">
              <div className="flex items-center gap-2 font-semibold text-ink">
                <Database className="h-4 w-4 text-accent" />
                Pipeline Steps
              </div>
              <ol className="list-decimal pl-4 space-y-2 leading-relaxed">
                <li>
                  <strong>Text &amp; PDF Extraction:</strong> Parses uploaded files or OCR text.
                </li>
                <li>
                  <strong>Structured Field Extraction:</strong> Pulls Part #, Revision, Material,
                  Machine, Tooling (SFM, RPM, IPM, IPT, DOC, Coolant), and Actual/Planned Run
                  Times.
                </li>
                <li>
                  <strong>Relational Persistence:</strong> Writes normalized rows to{" "}
                  <span className="font-mono">engineering_documents</span> &amp;{" "}
                  <span className="font-mono">tooling_records</span>.
                </li>
                <li>
                  <strong>ChromaDB Indexing:</strong> Chunks &amp; embeds document with metadata
                  filters (<span className="font-mono">part_number</span>,{" "}
                  <span className="font-mono">doc_type</span>,{" "}
                  <span className="font-mono">is_superseded</span>).
                </li>
                <li>
                  <strong>Revision Guard Hook:</strong> Optionally promotes Part Master revision
                  and locks mismatched shop orders.
                </li>
              </ol>
            </div>
          ) : (
            <div className="rounded-card border border-good/40 bg-surface p-5 shadow-raise space-y-4">
              <div className="flex items-start gap-2.5 text-good">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
                <div>
                  <h3 className="text-sm font-semibold">Ingested into SQL &amp; ChromaDB</h3>
                  <p className="text-xs text-secondary">
                    Stored <span className="font-mono font-semibold">{result.document.doc_code}</span>{" "}
                    and indexed <strong>{result.vector_chunks_indexed}</strong> semantic chunks.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <DocTypeBadge type={result.document.doc_type} />
                <RevisionStatusBadge
                  revision={result.document.revision}
                  isSuperseded={result.document.is_superseded}
                />
                <span className="rounded-pill bg-raised px-2.5 py-0.5 font-mono text-[11px] text-secondary ring-1 ring-line">
                  {Math.round(result.document.extraction_confidence * 100)}% confidence
                </span>
              </div>

              <dl className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-control bg-raised p-2.5 border border-line">
                  <dt className="micro">Part #</dt>
                  <dd className="font-mono font-semibold text-ink">{result.document.part_number}</dd>
                </div>
                <div className="rounded-control bg-raised p-2.5 border border-line">
                  <dt className="micro">Actual Run Time</dt>
                  <dd className="font-mono font-semibold text-ink">
                    {result.document.actual_run_time_min != null
                      ? `${result.document.actual_run_time_min} min/pc`
                      : "Not stated"}
                  </dd>
                </div>
                <div className="rounded-control bg-raised p-2.5 border border-line">
                  <dt className="micro">Tooling Extracted</dt>
                  <dd className="font-mono font-semibold text-ink">
                    {result.document.tooling_records.length} tool rows
                  </dd>
                </div>
                <div className="rounded-control bg-raised p-2.5 border border-line">
                  <dt className="micro">Chroma Chunks</dt>
                  <dd className="font-mono font-semibold text-ink">
                    {result.vector_chunks_indexed} chunks
                  </dd>
                </div>
              </dl>

              {result.revision_bumped && (
                <div className="rounded-control border border-warn/40 bg-warn-soft p-3 text-xs text-warn">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <AlertTriangle className="h-4 w-4" />
                    Revision Guard Triggered
                  </div>
                  <p className="mt-1">
                    Part #{result.document.part_number} promoted to Rev {result.document.revision}.{" "}
                    <strong>{result.orders_flagged}</strong> active shop order(s) were automatically
                    blocked pending acknowledgement.
                  </p>
                </div>
              )}

              {result.warnings.length > 0 && (
                <div className="rounded-control border border-line bg-raised p-3 text-xs text-secondary space-y-1">
                  {result.warnings.map((w, i) => (
                    <div key={i}>• {w}</div>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={() => onInspectDoc(result.document.doc_code)}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-control border border-accent bg-accent-soft px-3 py-2 text-xs font-semibold text-accent-ink hover:bg-accent hover:text-white transition"
              >
                Open Full Extracted Record ({result.document.doc_code})
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
