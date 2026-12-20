from __future__ import annotations

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.db import get_db
from app.models import EngineeringDocument, PartMaster
from app.schemas import DocumentDetailOut, DocumentSummaryOut, IngestResultOut, IngestTextRequest
from app.seed_data import INCOMING_DEMO_FILES
from app.serializers import serialize_document_detail, serialize_document_summary
from app.services.extractor import extract_text_from_upload
from app.services.ingestion import ingest_raw_document
from app.services.vector_store import get_vector_store

router = APIRouter(prefix="/api/documents", tags=["documents"])


@router.get("", response_model=list[DocumentSummaryOut])
def list_documents(
    part_number: str | None = Query(default=None),
    doc_type: str | None = Query(default=None),
    include_superseded: bool = Query(default=True),
    search: str | None = Query(default=None),
    db: Session = Depends(get_db),
):
    stmt = (
        select(EngineeringDocument)
        .options(joinedload(EngineeringDocument.tooling_records))
        .order_by(EngineeringDocument.created_at.desc(), EngineeringDocument.id.desc())
    )
    if part_number:
        stmt = stmt.where(EngineeringDocument.part_number == part_number)
    if doc_type:
        stmt = stmt.where(EngineeringDocument.doc_type == doc_type)
    if not include_superseded:
        stmt = stmt.where(EngineeringDocument.is_superseded.is_(False))

    docs = list(db.scalars(stmt).unique())
    if search:
        q = search.strip().lower()
        docs = [
            d
            for d in docs
            if q in d.doc_code.lower()
            or q in d.title.lower()
            or q in d.part_number.lower()
            or q in d.material.lower()
            or q in d.machine.lower()
            or q in d.raw_text.lower()
        ]

    parts_rev = {p.part_number.upper(): p.current_revision for p in db.scalars(select(PartMaster))}
    return [
        serialize_document_summary(d, parts_rev.get(d.part_number.upper(), d.revision))
        for d in docs
    ]


@router.get("/incoming-demos")
def get_incoming_demo_files():
    """Return un-ingested legacy manufacturing records ready to test the ingestion pipeline."""
    return INCOMING_DEMO_FILES


@router.get("/by-code/{doc_code}", response_model=DocumentDetailOut)
def get_document_by_code(doc_code: str, db: Session = Depends(get_db)):
    doc = db.scalar(
        select(EngineeringDocument)
        .options(joinedload(EngineeringDocument.tooling_records))
        .where(EngineeringDocument.doc_code == doc_code)
    )
    if not doc:
        raise HTTPException(status_code=404, detail=f"Document {doc_code} not found")
    part = db.scalar(select(PartMaster).where(PartMaster.part_number == doc.part_number))
    return serialize_document_detail(doc, part.current_revision if part else doc.revision)


@router.get("/{doc_id}", response_model=DocumentDetailOut)
def get_document(doc_id: int, db: Session = Depends(get_db)):
    doc = db.scalar(
        select(EngineeringDocument)
        .options(joinedload(EngineeringDocument.tooling_records))
        .where(EngineeringDocument.id == doc_id)
    )
    if not doc:
        raise HTTPException(status_code=404, detail=f"Document {doc_id} not found")
    part = db.scalar(select(PartMaster).where(PartMaster.part_number == doc.part_number))
    return serialize_document_detail(doc, part.current_revision if part else doc.revision)


@router.post("/ingest/text", response_model=IngestResultOut)
def ingest_text(payload: IngestTextRequest, db: Session = Depends(get_db)):
    store = get_vector_store()
    doc, chunks, part_created, rev_bumped, orders_flagged, warnings = ingest_raw_document(
        db=db,
        vector_store=store,
        raw_text=payload.raw_text,
        filename=payload.filename,
        source_format=payload.source_format,
        doc_type_hint=payload.doc_type_hint,
        promote_part_revision=payload.promote_part_revision,
        ecn_number=payload.ecn_number,
        change_summary=payload.change_summary,
    )
    part = db.scalar(select(PartMaster).where(PartMaster.part_number == doc.part_number))
    loaded = db.scalar(
        select(EngineeringDocument)
        .options(joinedload(EngineeringDocument.tooling_records))
        .where(EngineeringDocument.id == doc.id)
    )
    return IngestResultOut(
        document=serialize_document_detail(loaded, part.current_revision if part else doc.revision),
        vector_chunks_indexed=chunks,
        part_created=part_created,
        revision_bumped=rev_bumped,
        orders_flagged=orders_flagged,
        warnings=warnings,
    )


@router.post("/ingest/file", response_model=IngestResultOut)
async def ingest_file(
    file: UploadFile = File(...),
    doc_type_hint: str | None = Form(default=None),
    promote_part_revision: bool = Form(default=False),
    ecn_number: str = Form(default=""),
    change_summary: str = Form(default=""),
    db: Session = Depends(get_db),
):
    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="Uploaded file is empty")
    filename = file.filename or "uploaded_record.txt"
    raw_text, source_format = extract_text_from_upload(filename, content)

    hint = doc_type_hint if doc_type_hint in {"setup_sheet", "traveler", "shift_log"} else None
    store = get_vector_store()
    doc, chunks, part_created, rev_bumped, orders_flagged, warnings = ingest_raw_document(
        db=db,
        vector_store=store,
        raw_text=raw_text,
        filename=filename,
        source_format=source_format,
        doc_type_hint=hint,
        promote_part_revision=promote_part_revision,
        ecn_number=ecn_number,
        change_summary=change_summary,
    )
    part = db.scalar(select(PartMaster).where(PartMaster.part_number == doc.part_number))
    loaded = db.scalar(
        select(EngineeringDocument)
        .options(joinedload(EngineeringDocument.tooling_records))
        .where(EngineeringDocument.id == doc.id)
    )
    return IngestResultOut(
        document=serialize_document_detail(loaded, part.current_revision if part else doc.revision),
        vector_chunks_indexed=chunks,
        part_created=part_created,
        revision_bumped=rev_bumped,
        orders_flagged=orders_flagged,
        warnings=warnings,
    )


@router.delete("/{doc_id}")
def delete_document(doc_id: int, db: Session = Depends(get_db)):
    doc = db.get(EngineeringDocument, doc_id)
    if not doc:
        raise HTTPException(status_code=404, detail=f"Document {doc_id} not found")
    code = doc.doc_code
    db.delete(doc)
    db.commit()
    get_vector_store().delete_document(code)
    return {"deleted": True, "doc_code": code}
