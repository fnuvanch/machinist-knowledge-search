from __future__ import annotations

from contextlib import asynccontextmanager
from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from app.config import settings
from app.db import SessionLocal, get_db, init_db
from app.models import (
    EngineeringDocument,
    PartMaster,
    PartRevisionEvent,
    ProductionOrder,
    RevisionAlert,
    SearchLog,
    ToolingRecord,
)
from app.routers import documents, revision_guard, search
from app.schemas import DashboardSummaryOut
from app.seed import seed_all
from app.services.vector_store import get_vector_store


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    if settings.auto_seed:
        db = SessionLocal()
        try:
            seed_all(db, get_vector_store())
        finally:
            db.close()
    yield


app = FastAPI(
    title="EN-101 Engineering Knowledge RAG & Revision Guard",
    version="1.0.0",
    description=(
        "Legacy manufacturing record ingestion pipeline (setup sheets, scanned travelers, "
        "handwritten shift logs), ChromaDB + SQL hybrid machinist RAG, and automated "
        "Revision Guard blocking outdated shop orders."
    ),
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(documents.router)
app.include_router(search.router)
app.include_router(revision_guard.router)


@app.get("/api/health")
def health(db: Session = Depends(get_db)):
    store = get_vector_store()
    doc_count = db.scalar(select(func.count()).select_from(EngineeringDocument)) or 0
    order_count = db.scalar(select(func.count()).select_from(ProductionOrder)) or 0
    blocked_count = (
        db.scalar(
            select(func.count())
            .select_from(ProductionOrder)
            .where(ProductionOrder.release_blocked.is_(True))
        )
        or 0
    )
    return {
        "status": "ok",
        "service": "en-101-engineering-knowledge-rag",
        "vector_backend": store.backend_name,
        "vector_chunks": store.count_chunks(),
        "llm_mode": settings.llm_mode,
        "documents": doc_count,
        "production_orders": order_count,
        "blocked_orders": blocked_count,
    }


@app.get("/api/dashboard", response_model=DashboardSummaryOut)
def dashboard_summary(db: Session = Depends(get_db)):
    store = get_vector_store()
    total_docs = db.scalar(select(func.count()).select_from(EngineeringDocument)) or 0
    setup_sheets = (
        db.scalar(
            select(func.count())
            .select_from(EngineeringDocument)
            .where(EngineeringDocument.doc_type == "setup_sheet")
        )
        or 0
    )
    travelers = (
        db.scalar(
            select(func.count())
            .select_from(EngineeringDocument)
            .where(EngineeringDocument.doc_type == "traveler")
        )
        or 0
    )
    shift_logs = (
        db.scalar(
            select(func.count())
            .select_from(EngineeringDocument)
            .where(EngineeringDocument.doc_type == "shift_log")
        )
        or 0
    )
    tooling_count = db.scalar(select(func.count()).select_from(ToolingRecord)) or 0
    parts_count = db.scalar(select(func.count()).select_from(PartMaster)) or 0
    active_orders = (
        db.scalar(
            select(func.count())
            .select_from(ProductionOrder)
            .where(ProductionOrder.status != "COMPLETED")
        )
        or 0
    )
    blocked_orders = (
        db.scalar(
            select(func.count())
            .select_from(ProductionOrder)
            .where(ProductionOrder.release_blocked.is_(True))
        )
        or 0
    )
    open_alerts = (
        db.scalar(
            select(func.count())
            .select_from(RevisionAlert)
            .where(RevisionAlert.status == "OPEN")
        )
        or 0
    )
    avg_run = db.scalar(
        select(func.avg(EngineeringDocument.actual_run_time_min)).where(
            EngineeringDocument.actual_run_time_min.is_not(None)
        )
    )
    return DashboardSummaryOut(
        total_documents=total_docs,
        setup_sheets_count=setup_sheets,
        travelers_count=travelers,
        shift_logs_count=shift_logs,
        total_tooling_records=tooling_count,
        vector_chunks_count=store.count_chunks(),
        parts_count=parts_count,
        active_orders_count=active_orders,
        blocked_orders_count=blocked_orders,
        open_revision_alerts_count=open_alerts,
        avg_actual_run_time_min=round(float(avg_run), 1) if avg_run is not None else None,
        vector_backend=store.backend_name,
        llm_mode=settings.llm_mode,
    )


@app.post("/api/demo/reset")
def reset_demo_state(db: Session = Depends(get_db)):
    """Restore the clean 18-record + 8-order seeded demo state."""
    store = get_vector_store()
    # Delete existing vector entries
    for doc in db.scalars(select(EngineeringDocument)):
        store.delete_document(doc.doc_code)

    db.execute(delete(RevisionAlert))
    db.execute(delete(ProductionOrder))
    db.execute(delete(ToolingRecord))
    db.execute(delete(EngineeringDocument))
    db.execute(delete(PartRevisionEvent))
    db.execute(delete(PartMaster))
    db.execute(delete(SearchLog))
    db.commit()

    seeded = seed_all(db, store, force=True)
    return {"reset": True, **seeded}
