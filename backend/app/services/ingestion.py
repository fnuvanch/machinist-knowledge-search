"""End-to-end ingestion pipeline:
Extracts structured fields (part number, revision, tooling, run times) from legacy
setup sheets, scanned travelers, and handwritten shift logs, persists them into SQL
and indexes semantic chunks into ChromaDB.
"""

from __future__ import annotations

import json
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import EngineeringDocument, PartMaster, ToolingRecord
from app.services.extractor import extract_engineering_document
from app.services.revision_guard import bump_part_revision, sync_superseded_documents
from app.services.vector_store import EngineeringVectorStore


def ingest_raw_document(
    db: Session,
    vector_store: EngineeringVectorStore,
    raw_text: str,
    filename: str = "uploaded_record.txt",
    source_format: str = "scanned_ocr_text",
    doc_code_override: str | None = None,
    title_override: str | None = None,
    doc_type_hint: str | None = None,
    promote_part_revision: bool = False,
    ecn_number: str = "",
    change_summary: str = "",
) -> tuple[EngineeringDocument, int, bool, bool, int, list[str]]:
    """Ingest a document into both relational DB and ChromaDB.

    Returns: (document, chunks_indexed, part_created, revision_bumped, orders_flagged, warnings)
    """
    extracted = extract_engineering_document(
        raw_text=raw_text,
        filename=filename,
        doc_code_override=doc_code_override,
        title_override=title_override,
        doc_type_hint=doc_type_hint,
    )
    warnings: list[str] = []

    # Ensure unique doc_code if re-uploading an existing document code
    doc_code = extracted.doc_code
    existing = db.scalar(select(EngineeringDocument).where(EngineeringDocument.doc_code == doc_code))
    if existing:
        suffix = 2
        while db.scalar(
            select(EngineeringDocument).where(EngineeringDocument.doc_code == f"{doc_code}-V{suffix}")
        ):
            suffix += 1
        doc_code = f"{doc_code}-V{suffix}"
        warnings.append(
            f"Document code {extracted.doc_code} already existed; stored new copy as {doc_code}."
        )

    # Ensure PartMaster exists
    part_created = False
    part = db.scalar(select(PartMaster).where(PartMaster.part_number == extracted.part_number))
    if not part:
        part = PartMaster(
            part_number=extracted.part_number,
            part_name=f"Part #{extracted.part_number}",
            material=extracted.material,
            current_revision=extracted.revision,
            last_ecn=ecn_number or "INITIAL-INGEST",
            revision_notes=f"Auto-registered from ingested {extracted.doc_type} {doc_code}.",
        )
        db.add(part)
        db.flush()
        part_created = True

    is_superseded = extracted.revision.upper() != part.current_revision.upper()

    doc = EngineeringDocument(
        doc_code=doc_code,
        title=extracted.title,
        filename=filename,
        doc_type=extracted.doc_type,
        source_format=source_format,
        part_number=extracted.part_number,
        revision=extracted.revision,
        material=extracted.material,
        machine=extracted.machine,
        operation=extracted.operation,
        work_order=extracted.work_order,
        lot_number=extracted.lot_number,
        author=extracted.author,
        recorded_date=extracted.recorded_date,
        planned_cycle_time_min=extracted.planned_cycle_time_min,
        actual_run_time_min=extracted.actual_run_time_min,
        setup_time_min=extracted.setup_time_min,
        good_qty=extracted.good_qty,
        scrap_qty=extracted.scrap_qty,
        is_superseded=is_superseded,
        extraction_confidence=extracted.extraction_confidence,
        raw_text=raw_text.strip(),
        summary=extracted.summary,
        key_findings_json=json.dumps(extracted.key_findings),
    )
    db.add(doc)
    db.flush()

    for t in extracted.tooling_records:
        db.add(
            ToolingRecord(
                document_id=doc.id,
                tool_number=t.tool_number,
                tool_description=t.tool_description,
                operation_step=t.operation_step,
                sfm=t.sfm,
                rpm=t.rpm,
                feed_ipm=t.feed_ipm,
                feed_per_tooth=t.feed_per_tooth,
                depth_of_cut=t.depth_of_cut,
                coolant=t.coolant,
            )
        )

    chunks_indexed = vector_store.upsert_document(
        doc_id=doc.id,
        doc_code=doc.doc_code,
        part_number=doc.part_number,
        revision=doc.revision,
        doc_type=doc.doc_type,
        material=doc.material,
        machine=doc.machine,
        is_superseded=doc.is_superseded,
        raw_text=doc.raw_text,
    )
    doc.chunk_count = chunks_indexed
    db.commit()
    db.refresh(doc)

    # Optionally promote part revision via Revision Guard if ingested document introduces a new Rev
    revision_bumped = False
    orders_flagged = 0
    if promote_part_revision and extracted.revision.upper() != part.current_revision.upper():
        _, _, flagged, _, _ = bump_part_revision(
            db=db,
            vector_store=vector_store,
            part_number=part.part_number,
            new_revision=extracted.revision,
            ecn_number=ecn_number or f"ECN-AUTO-{doc.doc_code}",
            change_summary=change_summary
            or f"Promoted Part #{part.part_number} to Rev {extracted.revision} upon ingesting {doc.doc_code}.",
            bumped_by=extracted.author or "Ingestion Pipeline",
        )
        revision_bumped = True
        orders_flagged = len(flagged)
        db.refresh(doc)
    else:
        # Ensure superseded flags stay synced
        sync_superseded_documents(db, vector_store, part.part_number, part.current_revision)
        db.commit()
        db.refresh(doc)

    if extracted.part_number == "UNKNOWN-PART":
        warnings.append("Could not detect a Part Number header; verify metadata in document detail.")
    if extracted.doc_type == "setup_sheet" and not extracted.tooling_records:
        warnings.append("No structured tooling rows detected (expected pipe-delimited or SFM/RPM lines).")

    return doc, chunks_indexed, part_created, revision_bumped, orders_flagged, warnings
