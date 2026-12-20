from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.db import get_db
from app.models import EngineeringDocument, PartMaster, ProductionOrder, RevisionAlert
from app.schemas import (
    AcknowledgeAlertRequest,
    CreateOrderRequest,
    PartMasterOut,
    ProductionOrderOut,
    ReleaseOrderRequest,
    RevisionAlertOut,
    RevisionBumpRequest,
    RevisionBumpResultOut,
)
from app.serializers import (
    serialize_alert,
    serialize_order,
    serialize_part,
    serialize_revision_event,
)
from app.services.revision_guard import (
    acknowledge_revision_alert,
    bump_part_revision,
    ensure_order_guard_state,
    find_latest_setup_sheet,
    release_production_order,
)
from app.services.vector_store import get_vector_store

router = APIRouter(tags=["revision-guard"])


@router.get("/api/parts", response_model=list[PartMasterOut])
def list_parts(db: Session = Depends(get_db)):
    parts = list(
        db.scalars(
            select(PartMaster)
            .options(joinedload(PartMaster.revision_events))
            .order_by(PartMaster.part_number.asc())
        ).unique()
    )
    return [serialize_part(db, p) for p in parts]


@router.post("/api/parts/{part_number}/bump-revision", response_model=RevisionBumpResultOut)
def bump_revision(
    part_number: str,
    payload: RevisionBumpRequest,
    db: Session = Depends(get_db),
):
    part, event, flagged_orders, alerts_created, superseded_codes = bump_part_revision(
        db=db,
        vector_store=get_vector_store(),
        part_number=part_number,
        new_revision=payload.new_revision,
        ecn_number=payload.ecn_number,
        change_summary=payload.change_summary,
        bumped_by=payload.bumped_by,
    )
    loaded_part = db.scalar(
        select(PartMaster)
        .options(joinedload(PartMaster.revision_events))
        .where(PartMaster.id == part.id)
    )
    loaded_orders = [
        db.scalar(
            select(ProductionOrder)
            .options(joinedload(ProductionOrder.alerts))
            .where(ProductionOrder.id == o.id)
        )
        for o in flagged_orders
    ]
    return RevisionBumpResultOut(
        part=serialize_part(db, loaded_part),
        event=serialize_revision_event(event),
        flagged_orders=[serialize_order(db, o, loaded_part) for o in loaded_orders if o],
        alerts_created=[serialize_alert(a) for a in alerts_created],
        superseded_doc_codes=superseded_codes,
    )


@router.get("/api/orders", response_model=list[ProductionOrderOut])
def list_orders(
    status: str | None = Query(default=None),
    part_number: str | None = Query(default=None),
    blocked_only: bool = Query(default=False),
    db: Session = Depends(get_db),
):
    stmt = (
        select(ProductionOrder)
        .options(joinedload(ProductionOrder.alerts))
        .order_by(ProductionOrder.release_blocked.desc(), ProductionOrder.due_date.asc())
    )
    if status:
        stmt = stmt.where(ProductionOrder.status == status)
    if part_number:
        stmt = stmt.where(ProductionOrder.part_number == part_number)
    if blocked_only:
        stmt = stmt.where(ProductionOrder.release_blocked.is_(True))

    orders = list(db.scalars(stmt).unique())
    parts_map = {p.part_number: p for p in db.scalars(select(PartMaster))}
    return [serialize_order(db, o, parts_map.get(o.part_number)) for o in orders]


@router.post("/api/orders", response_model=ProductionOrderOut)
def create_order(payload: CreateOrderRequest, db: Session = Depends(get_db)):
    existing = db.scalar(
        select(ProductionOrder).where(ProductionOrder.order_number == payload.order_number)
    )
    if existing:
        raise HTTPException(status_code=409, detail=f"Order {payload.order_number} already exists")

    part = db.scalar(select(PartMaster).where(PartMaster.part_number == payload.part_number))
    if not part:
        raise HTTPException(status_code=404, detail=f"Part {payload.part_number} not found")

    setup_doc = None
    if payload.assigned_setup_doc_code:
        setup_doc = db.scalar(
            select(EngineeringDocument).where(
                EngineeringDocument.doc_code == payload.assigned_setup_doc_code
            )
        )
        if not setup_doc:
            raise HTTPException(
                status_code=404, detail=f"Setup sheet {payload.assigned_setup_doc_code} not found"
            )
    else:
        setup_doc = find_latest_setup_sheet(db, part.part_number, part.current_revision)

    order = ProductionOrder(
        order_number=payload.order_number.strip(),
        part_number=part.part_number,
        quantity=payload.quantity,
        work_center=payload.work_center.strip(),
        assigned_setup_doc_id=setup_doc.id if setup_doc else None,
        assigned_setup_doc_code=setup_doc.doc_code if setup_doc else "",
        assigned_revision=setup_doc.revision if setup_doc else part.current_revision,
        status="READY",
        due_date=payload.due_date,
        operator=payload.operator,
        priority=payload.priority,
    )
    db.add(order)
    db.flush()
    ensure_order_guard_state(db, order)
    db.commit()

    loaded = db.scalar(
        select(ProductionOrder)
        .options(joinedload(ProductionOrder.alerts))
        .where(ProductionOrder.id == order.id)
    )
    return serialize_order(db, loaded, part)


@router.post("/api/orders/{order_id}/release", response_model=ProductionOrderOut)
def release_order(
    order_id: int,
    payload: ReleaseOrderRequest | None = None,
    db: Session = Depends(get_db),
):
    released_by = payload.released_by if payload else "Shop Floor Supervisor"
    order = release_production_order(db, order_id, released_by=released_by)
    loaded = db.scalar(
        select(ProductionOrder)
        .options(joinedload(ProductionOrder.alerts))
        .where(ProductionOrder.id == order.id)
    )
    return serialize_order(db, loaded)


@router.get("/api/revision-guard/alerts", response_model=list[RevisionAlertOut])
def list_alerts(
    status: str | None = Query(default=None),
    db: Session = Depends(get_db),
):
    stmt = select(RevisionAlert).order_by(
        RevisionAlert.status.desc(), RevisionAlert.created_at.desc()
    )
    if status:
        stmt = stmt.where(RevisionAlert.status == status.upper())
    return [serialize_alert(a) for a in db.scalars(stmt)]


@router.post("/api/revision-guard/alerts/{alert_id}/acknowledge")
def acknowledge_alert(
    alert_id: int,
    payload: AcknowledgeAlertRequest,
    db: Session = Depends(get_db),
):
    alert, order = acknowledge_revision_alert(
        db=db,
        alert_id=alert_id,
        acknowledged_by=payload.acknowledged_by,
        acknowledgement_note=payload.acknowledgement_note,
        resolution_action=payload.resolution_action,
    )
    loaded_order = db.scalar(
        select(ProductionOrder)
        .options(joinedload(ProductionOrder.alerts))
        .where(ProductionOrder.id == order.id)
    )
    return {
        "alert": serialize_alert(alert),
        "order": serialize_order(db, loaded_order),
    }
