"""Structured extraction pipeline for legacy manufacturing documents:
scanned setup sheets, shop travelers, and handwritten shift logs.
"""

from __future__ import annotations

import hashlib
import io
import re
from dataclasses import dataclass, field


@dataclass
class ExtractedTooling:
    tool_number: str
    tool_description: str
    operation_step: str = ""
    sfm: float | None = None
    rpm: int | None = None
    feed_ipm: float | None = None
    feed_per_tooth: str = ""
    depth_of_cut: str = ""
    coolant: str = ""


@dataclass
class ExtractedDocument:
    doc_code: str
    title: str
    doc_type: str  # setup_sheet | traveler | shift_log
    part_number: str
    revision: str
    material: str
    machine: str
    operation: str
    work_order: str
    lot_number: str
    author: str
    recorded_date: str
    planned_cycle_time_min: float | None
    actual_run_time_min: float | None
    setup_time_min: float | None
    good_qty: int | None
    scrap_qty: int | None
    extraction_confidence: float
    summary: str
    key_findings: list[str] = field(default_factory=list)
    tooling_records: list[ExtractedTooling] = field(default_factory=list)


def extract_text_from_upload(filename: str, content_bytes: bytes) -> tuple[str, str]:
    """Return (extracted_text, source_format) from TXT, MD, or PDF uploads."""
    lower = filename.lower()
    if lower.endswith(".pdf"):
        try:
            from pypdf import PdfReader

            reader = PdfReader(io.BytesIO(content_bytes))
            pages = [(page.extract_text() or "").strip() for page in reader.pages]
            joined = "\n\n".join(p for p in pages if p)
            if joined.strip():
                return joined, "pdf_text_extract"
        except Exception:
            pass
        return (
            f"SCANNED PDF OCR FALLBACK ({filename})\n"
            "Unable to extract selectable text layer; run Vision OCR in live mode.",
            "scanned_pdf_fallback",
        )

    decoded = content_bytes.decode("utf-8", errors="replace")
    fmt = "markdown" if lower.endswith(".md") else "scanned_ocr_text"
    return decoded, fmt


def _search_field(text: str, labels: list[str]) -> str:
    for label in labels:
        pattern = rf"(?im)^\s*{re.escape(label)}\s*[:#]\s*(.+?)\s*$"
        match = re.search(pattern, text)
        if match:
            return match.group(1).strip()
    return ""


def _parse_float(value: str) -> float | None:
    if not value:
        return None
    m = re.search(r"(\d+(?:\.\d+)?)", value)
    return float(m.group(1)) if m else None


def _parse_int(value: str) -> int | None:
    if not value:
        return None
    m = re.search(r"(\d+)", value)
    return int(m.group(1)) if m else None


def _detect_doc_type(text: str, filename: str, hint: str | None = None) -> str:
    if hint in {"setup_sheet", "traveler", "shift_log"}:
        return hint
    combined = f"{filename}\n{text[:600]}".lower()
    if any(k in combined for k in ["shift log", "shift turnover", "handover", "handwritten", "log-"]):
        return "shift_log"
    if any(k in combined for k in ["traveler", "router", "routing sign-off", "lot number", "trv-"]):
        return "traveler"
    return "setup_sheet"


def _extract_tooling_lines(text: str) -> list[ExtractedTooling]:
    tools: list[ExtractedTooling] = []
    # Match structured pipe-delimited tool rows: "- T04 | description | op | 165 SFM | 1260 RPM | ..."
    for line in text.splitlines():
        stripped = line.strip()
        if not stripped:
            continue
        pipe_match = re.match(r"^[-*]?\s*(T\d{1,3})\s*\|\s*(.+)$", stripped, flags=re.IGNORECASE)
        if pipe_match:
            tool_num = pipe_match.group(1).upper()
            parts = [p.strip() for p in pipe_match.group(2).split("|")]
            desc = parts[0] if len(parts) > 0 else "Cutting Tool"
            op_step = parts[1] if len(parts) > 1 else ""
            rest = " | ".join(parts[2:]) if len(parts) > 2 else ""

            sfm_m = re.search(r"(\d+(?:\.\d+)?)\s*SFM", rest, flags=re.IGNORECASE)
            rpm_m = re.search(r"(\d+)\s*RPM", rest, flags=re.IGNORECASE)
            ipm_m = re.search(r"(\d+(?:\.\d+)?)\s*IPM", rest, flags=re.IGNORECASE)
            ipt_m = re.search(r"(\d+(?:\.\d+)?\s*(?:IPT|IPR))", rest, flags=re.IGNORECASE)
            doc_m = re.search(
                r"((?:DOC|Peck|Stepover|Pitch)\s*[^|]+)", rest, flags=re.IGNORECASE
            )

            coolant = ""
            for p in reversed(parts):
                if any(
                    c in p.lower()
                    for c in ["coolant", "tsc", "flood", "dry", "air", "mql", "mist", "oil"]
                ):
                    coolant = p
                    break

            tools.append(
                ExtractedTooling(
                    tool_number=tool_num,
                    tool_description=desc,
                    operation_step=op_step,
                    sfm=float(sfm_m.group(1)) if sfm_m else None,
                    rpm=int(rpm_m.group(1)) if rpm_m else None,
                    feed_ipm=float(ipm_m.group(1)) if ipm_m else None,
                    feed_per_tooth=ipt_m.group(1).upper() if ipt_m else "",
                    depth_of_cut=doc_m.group(1).strip() if doc_m else "",
                    coolant=coolant,
                )
            )
            continue

        # Fallback: inline mention in shift logs like "T04 at 165 SFM, 1260 RPM, 15.8 IPM"
        inline_m = re.search(
            r"\b(T\d{1,3})\b[^\n]{0,80}?(\d+(?:\.\d+)?)\s*SFM", stripped, flags=re.IGNORECASE
        )
        if inline_m:
            tool_num = inline_m.group(1).upper()
            if not any(t.tool_number == tool_num for t in tools):
                rpm_m = re.search(r"(\d{3,5})\s*RPM", stripped, flags=re.IGNORECASE)
                ipm_m = re.search(r"(\d+(?:\.\d+)?)\s*IPM", stripped, flags=re.IGNORECASE)
                ipt_m = re.search(r"(\d+(?:\.\d+)?\s*(?:IPT|IPR))", stripped, flags=re.IGNORECASE)
                tools.append(
                    ExtractedTooling(
                        tool_number=tool_num,
                        tool_description=f"Referenced in shop note ({tool_num})",
                        operation_step="Observed on floor",
                        sfm=float(inline_m.group(2)),
                        rpm=int(rpm_m.group(1)) if rpm_m else None,
                        feed_ipm=float(ipm_m.group(1)) if ipm_m else None,
                        feed_per_tooth=ipt_m.group(1).upper() if ipt_m else "",
                        coolant="",
                    )
                )

    return tools


def _extract_key_findings(text: str) -> list[str]:
    findings: list[str] = []
    keywords = [
        "chatter",
        "warning",
        "critical",
        "mandatory",
        "do not",
        "eliminated",
        "tool life",
        "sweet spot",
        "taper",
        "coolant",
        "brix",
        "dry",
        "warmup",
        "scrap",
        "cpk",
        "surface finish",
        "ra",
        "torque",
        "work-harden",
        "work hardening",
    ]
    header_prefixes = (
        "document id:",
        "doc id:",
        "part number:",
        "part name:",
        "revision:",
        "material:",
        "machine:",
        "operation:",
        "work order:",
        "lot number:",
        "author:",
        "date:",
        "planned cycle time:",
        "actual run time:",
        "setup time:",
        "good qty:",
        "scrap qty:",
    )
    for line in text.splitlines():
        clean = line.strip().lstrip("-* ").strip('"')
        if len(clean) < 25 or len(clean) > 260:
            continue
        low = clean.lower()
        if low.startswith(header_prefixes):
            continue
        if ":" in clean[:24] and clean.split(":")[0].isupper():
            continue
        if any(k in low for k in keywords):
            if clean not in findings:
                findings.append(clean)
        if len(findings) >= 4:
            break
    return findings


def extract_engineering_document(
    raw_text: str,
    filename: str = "uploaded_record.txt",
    doc_code_override: str | None = None,
    title_override: str | None = None,
    doc_type_hint: str | None = None,
) -> ExtractedDocument:
    """Parse structured engineering fields from raw legacy manufacturing text."""
    doc_type = _detect_doc_type(raw_text, filename, doc_type_hint)

    doc_code = doc_code_override or _search_field(raw_text, ["Document ID", "Doc ID", "Doc Code"])
    part_number = _search_field(raw_text, ["Part Number", "Part #", "Part No", "P/N"])
    if not part_number:
        pn_match = re.search(r"\b([A-Z]{2,4}-\d{3,4}|\d{3,4}-[A-Z])\b", raw_text)
        part_number = pn_match.group(1) if pn_match else "UNKNOWN-PART"

    revision = _search_field(raw_text, ["Revision", "Rev", "Drawing Rev"])
    if not revision:
        rev_match = re.search(r"\bRev(?:ision)?\.?\s*([A-Z0-9]+)\b", raw_text, flags=re.IGNORECASE)
        revision = rev_match.group(1).upper() if rev_match else "A"
    else:
        revision = re.sub(r"(?i)^rev\.?\s*", "", revision).strip().upper()[:12] or "A"

    if not doc_code:
        prefix = {"setup_sheet": "SS", "traveler": "TRV", "shift_log": "LOG"}[doc_type]
        digest = hashlib.sha1(f"{filename}:{raw_text[:200]}".encode()).hexdigest()[:4].upper()
        clean_pn = re.sub(r"[^A-Z0-9]", "", part_number.upper())[:6]
        doc_code = f"{prefix}-{clean_pn}-{digest}"

    material = _search_field(raw_text, ["Material", "Alloy", "Stock"]) or "Unspecified Material"
    machine = _search_field(raw_text, ["Machine", "Work Center", "Equipment"]) or "Unspecified Machine"
    operation = _search_field(raw_text, ["Operation", "Op", "Process"]) or "Machining Operation"
    work_order = _search_field(raw_text, ["Work Order", "WO", "Shop Order"])
    lot_number = _search_field(raw_text, ["Lot Number", "Lot", "Batch"])
    author = _search_field(raw_text, ["Author", "Operator", "Prepared By", "Inspector"]) or "Shop Floor"
    recorded_date = _search_field(raw_text, ["Date", "Recorded Date", "Run Date"])

    planned_cycle = _parse_float(_search_field(raw_text, ["Planned Cycle Time", "Std Cycle Time", "Standard Time"]))
    actual_run = _parse_float(_search_field(raw_text, ["Actual Run Time", "Actual Cycle Time", "Run Time"]))
    setup_time = _parse_float(_search_field(raw_text, ["Setup Time"]))
    good_qty = _parse_int(_search_field(raw_text, ["Good Qty", "Good Pieces", "Accepted Qty"]))
    scrap_qty = _parse_int(_search_field(raw_text, ["Scrap Qty", "Scrap"]))

    tooling = _extract_tooling_lines(raw_text)
    key_findings = _extract_key_findings(raw_text)

    # Confidence scoring based on how many critical engineering fields were cleanly extracted
    signals = [
        part_number != "UNKNOWN-PART",
        bool(revision),
        material != "Unspecified Material",
        machine != "Unspecified Machine",
        actual_run is not None or planned_cycle is not None,
        len(tooling) > 0 or doc_type != "setup_sheet",
        bool(recorded_date),
    ]
    confidence = round(0.58 + 0.40 * (sum(signals) / len(signals)), 2)

    part_name = _search_field(raw_text, ["Part Name", "Description"])
    if title_override:
        title = title_override
    else:
        type_label = {
            "setup_sheet": "CNC Setup Sheet",
            "traveler": "Scanned Shop Traveler",
            "shift_log": "Shift Turnover Log",
        }[doc_type]
        suffix = f" ({part_name})" if part_name else f" ({operation})"
        title = f"{type_label} — Part #{part_number} Rev {revision}{suffix}"

    summary_bits = [f"Part #{part_number} Rev {revision}", material, machine]
    if actual_run is not None:
        summary_bits.append(f"Actual run: {actual_run:g} min/pc")
    if tooling:
        summary_bits.append(f"{len(tooling)} tooling entries extracted")
    summary = " · ".join(summary_bits)

    return ExtractedDocument(
        doc_code=doc_code,
        title=title,
        doc_type=doc_type,
        part_number=part_number,
        revision=revision,
        material=material,
        machine=machine,
        operation=operation,
        work_order=work_order,
        lot_number=lot_number,
        author=author,
        recorded_date=recorded_date,
        planned_cycle_time_min=planned_cycle,
        actual_run_time_min=actual_run,
        setup_time_min=setup_time,
        good_qty=good_qty,
        scrap_qty=scrap_qty,
        extraction_confidence=confidence,
        summary=summary,
        key_findings=key_findings,
        tooling_records=tooling,
    )
