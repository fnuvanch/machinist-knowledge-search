"""Database and ChromaDB seeder for the 18 mock legacy manufacturing records,
6 engineering part masters, and 8 live shop-floor production orders.
"""

from __future__ import annotations

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import EngineeringDocument, PartMaster, ProductionOrder
from app.seed_data import PARTS_SEED, PRODUCTION_ORDERS_SEED, SAMPLE_DOCUMENTS
from app.services.ingestion import ingest_raw_document
from app.services.revision_guard import ensure_order_guard_state, sync_superseded_documents
from app.services.vector_store import EngineeringVectorStore


def seed_all(db: Session, vector_store: EngineeringVectorStore, force: bool = False) -> dict[str, int]:
    """Seed parts, 18 legacy records (SQL + ChromaDB), and live production orders."""
    existing_docs = db.scalar(select(func.count()).select_from(EngineeringDocument)) or 0
    if existing_docs > 0 and not force:
        # Ensure ChromaDB is populated if SQLite existed without Chroma volume
        if vector_store.count_chunks() == 0:
            for doc in db.scalars(select(EngineeringDocument)):
                vector_store.upsert_document(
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
        return {"parts": 0, "documents": 0, "orders": 0, "skipped": 1}

    parts_added = 0
    for pdata in PARTS_SEED:
        existing_part = db.scalar(
            select(PartMaster).where(PartMaster.part_number == pdata["part_number"])
        )
        if not existing_part:
            db.add(PartMaster(**pdata))
            parts_added += 1
    db.commit()

    docs_added = 0
    for sdoc in SAMPLE_DOCUMENTS:
        existing_doc = db.scalar(
            select(EngineeringDocument).where(EngineeringDocument.doc_code == sdoc["doc_code"])
        )
        if not existing_doc:
            ingest_raw_document(
                db=db,
                vector_store=vector_store,
                raw_text=sdoc["raw_text"],
                filename=sdoc["filename"],
                source_format=sdoc["source_format"],
                doc_code_override=sdoc["doc_code"],
                title_override=sdoc["title"],
                doc_type_hint=sdoc["doc_type"],
            )
            docs_added += 1

    # Sync superseded status across all parts
    for part in db.scalars(select(PartMaster)):
        sync_superseded_documents(db, vector_store, part.part_number, part.current_revision)
    db.commit()

    orders_added = 0
    for odata in PRODUCTION_ORDERS_SEED:
        existing_order = db.scalar(
            select(ProductionOrder).where(ProductionOrder.order_number == odata["order_number"])
        )
        if not existing_order:
            linked_doc = db.scalar(
                select(EngineeringDocument).where(
                    EngineeringDocument.doc_code == odata["assigned_setup_doc_code"]
                )
            )
            order = ProductionOrder(
                order_number=odata["order_number"],
                part_number=odata["part_number"],
                quantity=odata["quantity"],
                work_center=odata["work_center"],
                assigned_setup_doc_id=linked_doc.id if linked_doc else None,
                assigned_setup_doc_code=odata["assigned_setup_doc_code"],
                assigned_revision=odata["assigned_revision"],
                status=odata["status"],
                due_date=odata["due_date"],
                operator=odata["operator"],
                priority=odata["priority"],
            )
            db.add(order)
            db.flush()
            ensure_order_guard_state(db, order)
            orders_added += 1

    db.commit()
    return {"parts": parts_added, "documents": docs_added, "orders": orders_added, "skipped": 0}
