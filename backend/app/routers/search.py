from __future__ import annotations

import json
from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import SearchLog
from app.schemas import SearchRequest, SearchResponseOut
from app.services.rag import search_engineering_knowledge
from app.services.vector_store import get_vector_store

router = APIRouter(prefix="/api/search", tags=["search"])


@router.post("", response_model=SearchResponseOut)
def ask_knowledge_base(payload: SearchRequest, db: Session = Depends(get_db)):
    result = search_engineering_knowledge(
        db=db,
        vector_store=get_vector_store(),
        query=payload.query,
        part_number=payload.part_number,
        doc_type=payload.doc_type,
        material=payload.material,
        include_superseded=payload.include_superseded,
        top_k=payload.top_k,
    )
    return SearchResponseOut(**result)


@router.get("/history")
def list_search_history(limit: int = Query(default=12, ge=1, le=50), db: Session = Depends(get_db)):
    logs = list(
        db.scalars(select(SearchLog).order_by(SearchLog.created_at.desc()).limit(limit))
    )
    return [
        {
            "id": row.id,
            "query": row.query,
            "answer_preview": row.answer_preview,
            "cited_doc_codes": json.loads(row.cited_doc_codes_json or "[]"),
            "latency_ms": row.latency_ms,
            "mode": row.mode,
            "created_at": row.created_at,
        }
        for row in logs
    ]
