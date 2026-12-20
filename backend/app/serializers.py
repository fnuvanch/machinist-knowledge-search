from __future__ import annotations

import json
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import (
    EngineeringDocument,
    PartMaster,
    PartRevisionEvent,
    ProductionOrder,
    RevisionAlert,
    ToolingRecord,
)
from app.schemas import (
    DocumentDetailOut,
    DocumentSummaryOut,
    PartMasterOut,
    ProductionOrderOut,
    RevisionAlertOut,
    RevisionEventOut,
    ToolingOut,
)


def serialize_tooling(t: ToolingRecord) -> ToolingOut:
    return ToolingOut(
        id=t.id,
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


def serialize_document_summary(
    doc: EngineeringDocument,
    current_part_revision: str | None = None,
) -> DocumentSummaryOut:
    try:
        findings = json.loads(doc.key_findings_json or "[]")
    except Exception:
        findings = []
    return DocumentSummaryOut(
        id=doc.id,
        doc_code=doc.doc_code,
        title=doc.title,
        filename=doc.filename,
        doc_type=doc.doc_type,  # type: ignore[arg-type]
        source_format=doc.source_format,
        part_number=doc.part_number,
        revision=doc.revision,
        current_part_revision=current_part_revision or doc.revision,
        is_superseded=doc.is_superseded,
        material=doc.material,
        machine=doc.machine,
        operation=doc.operation,
        work_order=doc.work_order,
        lot_number=doc.lot_number,
        author=doc.author,
        recorded_date=doc.recorded_date,
        planned_cycle_time_min=doc.planned_cycle_time_min,
        actual_run_time_min=doc.actual_run_time_min,
        setup_time_min=doc.setup_time_min,
        good_qty=doc.good_qty,
        scrap_qty=doc.scrap_qty,
        extraction_confidence=doc.extraction_confidence,
        summary=doc.summary,
        key_findings=findings,
        tooling_count=len(doc.tooling_records),
        chunk_count=doc.chunk_count,
        created_at=doc.created_at,
    )


def serialize_document_detail(
    doc: EngineeringDocument,
    current_part_revision: str | None = None,
) -> DocumentDetailOut:
    base = serialize_document_summary(doc, current_part_revision)
    return DocumentDetailOut(
        **base.model_dump(),
        raw_text=doc.raw_text,
        tooling_records=[serialize_tooling(t) for t in doc.tooling_records],
    )


def serialize_revision_event(ev: PartRevisionEvent) -> RevisionEventOut:
    return RevisionEventOut(
        id=ev.id,
        part_number=ev.part_number,
        from_revision=ev.from_revision,
        to_revision=ev.to_revision,
        ecn_number=ev.ecn_number,
        change_summary=ev.change_summary,
        bumped_by=ev.bumped_by,
        orders_flagged_count=ev.orders_flagged_count,
        bumped_at=ev.bumped_at,
    )


def serialize_part(db: Session, part: PartMaster) -> PartMasterOut:
    docs = list(
        db.scalars(
            select(EngineeringDocument)
            .where(EngineeringDocument.part_number == part.part_number)
            .order_by(EngineeringDocument.id.desc())
        )
    )
    orders = list(
        db.scalars(
            select(ProductionOrder).where(ProductionOrder.part_number == part.part_number)
        )
    )
    latest_setup = next(
        (d.doc_code for d in docs if d.doc_type == "setup_sheet" and not d.is_superseded),
        next((d.doc_code for d in docs if d.doc_type == "setup_sheet"), None),
    )
    return PartMasterOut(
        id=part.id,
        part_number=part.part_number,
        part_name=part.part_name,
        material=part.material,
        current_revision=part.current_revision,
        last_ecn=part.last_ecn,
        revision_notes=part.revision_notes,
        owner_engineer=part.owner_engineer,
        updated_at=part.updated_at,
        document_count=len(docs),
        active_orders_count=sum(1 for o in orders if o.status != "COMPLETED"),
        blocked_orders_count=sum(1 for o in orders if o.release_blocked),
        latest_setup_doc_code=latest_setup,
        revision_events=[serialize_revision_event(e) for e in part.revision_events],
    )


def serialize_alert(alert: RevisionAlert) -> RevisionAlertOut:
    return RevisionAlertOut(
        id=alert.id,
        production_order_id=alert.production_order_id,
        order_number=alert.order_number,
        part_number=alert.part_number,
        old_revision=alert.old_revision,
        new_revision=alert.new_revision,
        ecn_number=alert.ecn_number,
        change_summary=alert.change_summary,
        outdated_doc_code=alert.outdated_doc_code,
        latest_doc_code=alert.latest_doc_code,
        status=alert.status,  # type: ignore[arg-type]
        acknowledged_by=alert.acknowledged_by,
        acknowledged_at=alert.acknowledged_at,
        acknowledgement_note=alert.acknowledgement_note,
        resolution_action=alert.resolution_action,
        created_at=alert.created_at,
    )


def serialize_order(db: Session, order: ProductionOrder, part: PartMaster | None = None) -> ProductionOrderOut:
    part_obj = part or db.scalar(select(PartMaster).where(PartMaster.part_number == order.part_number))
    current_rev = part_obj.current_revision if part_obj else order.assigned_revision
    open_alerts = [a for a in order.alerts if a.status == "OPEN"]
    return ProductionOrderOut(
        id=order.id,
        order_number=order.order_number,
        part_number=order.part_number,
        part_name=part_obj.part_name if part_obj else f"Part #{order.part_number}",
        material=part_obj.material if part_obj else "Unspecified",
        quantity=order.quantity,
        work_center=order.work_center,
        assigned_setup_doc_id=order.assigned_setup_doc_id,
        assigned_setup_doc_code=order.assigned_setup_doc_code,
        assigned_revision=order.assigned_revision,
        current_part_revision=current_rev,
        revision_mismatch=order.assigned_revision.upper() != current_rev.upper(),
        status=order.status,  # type: ignore[arg-type]
        release_blocked=order.release_blocked,
        blocked_reason=order.blocked_reason,
        due_date=order.due_date,
        operator=order.operator,
        priority=order.priority,
        released_at=order.released_at,
        released_by=order.released_by,
        open_alert_id=open_alerts[0].id if open_alerts else None,
        open_alerts_count=len(open_alerts),
    )
