"""Revision Guard service:
Links engineering records to the live Production Orders table.
When a part's revision is bumped (e.g., Rev B -> Rev C), automatically flags all active
shop orders referencing outdated setup sheets and blocks floor release until acknowledged.
"""

from __future__ import annotations

from datetime import datetime, timezone
from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import (
    EngineeringDocument,
    PartMaster,
    PartRevisionEvent,
    ProductionOrder,
    RevisionAlert,
)
from app.services.vector_store import EngineeringVectorStore


ACTIVE_ORDER_STATUSES = {"READY", "IN_PROGRESS", "RELEASED", "BLOCKED_REV_MISMATCH"}


def find_latest_setup_sheet(db: Session, part_number: str, target_revision: str | None = None) -> EngineeringDocument | None:
    stmt = (
        select(EngineeringDocument)
        .where(
            EngineeringDocument.part_number == part_number,
            EngineeringDocument.doc_type == "setup_sheet",
        )
        .order_by(EngineeringDocument.id.desc())
    )
    docs = list(db.scalars(stmt))
    if target_revision:
        for d in docs:
            if d.revision.upper() == target_revision.upper():
                return d
    for d in docs:
        if not d.is_superseded:
            return d
    return docs[0] if docs else None


def sync_superseded_documents(
    db: Session,
    vector_store: EngineeringVectorStore,
    part_number: str,
    current_revision: str,
) -> list[str]:
    """Mark any document for part_number with an older revision as superseded in SQL + ChromaDB."""
    docs = list(
        db.scalars(
            select(EngineeringDocument).where(EngineeringDocument.part_number == part_number)
        )
    )
    superseded_codes: list[str] = []
    cur = current_revision.upper()
    for doc in docs:
        should_supersede = doc.revision.upper() != cur
        if doc.is_superseded != should_supersede:
            doc.is_superseded = should_supersede
            vector_store.update_superseded_flag(doc.doc_code, should_supersede)
        if should_supersede:
            superseded_codes.append(doc.doc_code)
    return superseded_codes


def bump_part_revision(
    db: Session,
    vector_store: EngineeringVectorStore,
    part_number: str,
    new_revision: str,
    ecn_number: str,
    change_summary: str,
    bumped_by: str = "Elena Rostova, PE",
) -> tuple[PartMaster, PartRevisionEvent, list[ProductionOrder], list[RevisionAlert], list[str]]:
    part = db.scalar(select(PartMaster).where(PartMaster.part_number == part_number))
    if not part:
        raise HTTPException(status_code=404, detail=f"Part {part_number} not found")

    old_rev = part.current_revision.upper()
    target_rev = new_revision.strip().upper()
    if not target_rev or target_rev == old_rev:
        raise HTTPException(
            status_code=400,
            detail=f"New revision ({target_rev}) must differ from current revision ({old_rev})",
        )

    part.current_revision = target_rev
    part.last_ecn = ecn_number.strip()
    part.revision_notes = change_summary.strip()
    part.updated_at = datetime.now(timezone.utc)

    # Mark older docs superseded in both SQL and ChromaDB
    superseded_codes = sync_superseded_documents(db, vector_store, part.part_number, target_rev)
    latest_setup = find_latest_setup_sheet(db, part.part_number, target_rev)
    latest_doc_code = latest_setup.doc_code if latest_setup else f"PENDING-REV-{target_rev}"

    # Sweep active shop orders for this part
    orders = list(
        db.scalars(
            select(ProductionOrder).where(
                ProductionOrder.part_number == part.part_number,
                ProductionOrder.status.in_(ACTIVE_ORDER_STATUSES),
            )
        )
    )

    flagged_orders: list[ProductionOrder] = []
    alerts_created: list[RevisionAlert] = []

    for order in orders:
        if order.assigned_revision.upper() != target_rev:
            order.status = "BLOCKED_REV_MISMATCH"
            order.release_blocked = True
            order.blocked_reason = (
                f"Revision Guard Hold ({ecn_number}): Order uses Rev {order.assigned_revision} "
                f"({order.assigned_setup_doc_code or 'unassigned'}), but Part #{part.part_number} "
                f"is now at Rev {target_rev}. Acknowledge impact before floor release."
            )
            order.updated_at = datetime.now(timezone.utc)
            flagged_orders.append(order)

            # Avoid duplicate open alert for the exact same order + target_rev
            existing_open = db.scalar(
                select(RevisionAlert).where(
                    RevisionAlert.production_order_id == order.id,
                    RevisionAlert.new_revision == target_rev,
                    RevisionAlert.status == "OPEN",
                )
            )
            if not existing_open:
                alert = RevisionAlert(
                    production_order_id=order.id,
                    order_number=order.order_number,
                    part_number=part.part_number,
                    old_revision=order.assigned_revision,
                    new_revision=target_rev,
                    ecn_number=ecn_number.strip(),
                    change_summary=change_summary.strip(),
                    outdated_doc_code=order.assigned_setup_doc_code,
                    latest_doc_code=latest_doc_code,
                    status="OPEN",
                )
                db.add(alert)
                alerts_created.append(alert)

    event = PartRevisionEvent(
        part_id=part.id,
        part_number=part.part_number,
        from_revision=old_rev,
        to_revision=target_rev,
        ecn_number=ecn_number.strip(),
        change_summary=change_summary.strip(),
        bumped_by=bumped_by.strip(),
        orders_flagged_count=len(flagged_orders),
    )
    db.add(event)
    db.commit()
    db.refresh(part)
    db.refresh(event)
    for o in flagged_orders:
        db.refresh(o)
    for a in alerts_created:
        db.refresh(a)

    return part, event, flagged_orders, alerts_created, superseded_codes


def acknowledge_revision_alert(
    db: Session,
    alert_id: int,
    acknowledged_by: str,
    acknowledgement_note: str,
    resolution_action: str = "update_to_latest_setup_sheet",
) -> tuple[RevisionAlert, ProductionOrder]:
    alert = db.get(RevisionAlert, alert_id)
    if not alert:
        raise HTTPException(status_code=404, detail=f"Revision alert {alert_id} not found")
    if alert.status == "ACKNOWLEDGED":
        raise HTTPException(status_code=400, detail="Revision alert is already acknowledged")

    order = db.get(ProductionOrder, alert.production_order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Linked production order not found")

    part = db.scalar(select(PartMaster).where(PartMaster.part_number == order.part_number))
    target_rev = part.current_revision if part else alert.new_revision

    alert.status = "ACKNOWLEDGED"
    alert.acknowledged_by = acknowledged_by.strip()
    alert.acknowledged_at = datetime.now(timezone.utc)
    alert.acknowledgement_note = acknowledgement_note.strip()
    alert.resolution_action = resolution_action

    if resolution_action == "update_to_latest_setup_sheet":
        latest_doc = find_latest_setup_sheet(db, order.part_number, target_rev)
        order.assigned_revision = target_rev
        if latest_doc:
            order.assigned_setup_doc_id = latest_doc.id
            order.assigned_setup_doc_code = latest_doc.doc_code
            alert.latest_doc_code = latest_doc.doc_code
        else:
            order.assigned_setup_doc_code = f"ECN-REV-{target_rev}-VERIFIED"

    # Check if any other OPEN alerts remain on this order
    remaining_open = list(
        db.scalars(
            select(RevisionAlert).where(
                RevisionAlert.production_order_id == order.id,
                RevisionAlert.status == "OPEN",
                RevisionAlert.id != alert.id,
            )
        )
    )
    if not remaining_open:
        order.release_blocked = False
        order.blocked_reason = ""
        if order.status == "BLOCKED_REV_MISMATCH":
            order.status = "READY"
    order.updated_at = datetime.now(timezone.utc)

    db.commit()
    db.refresh(alert)
    db.refresh(order)
    return alert, order


def release_production_order(
    db: Session,
    order_id: int,
    released_by: str = "Shop Floor Supervisor",
) -> ProductionOrder:
    order = db.get(ProductionOrder, order_id)
    if not order:
        raise HTTPException(status_code=404, detail=f"Production order {order_id} not found")

    open_alerts = list(
        db.scalars(
            select(RevisionAlert).where(
                RevisionAlert.production_order_id == order.id,
                RevisionAlert.status == "OPEN",
            )
        )
    )
    part = db.scalar(select(PartMaster).where(PartMaster.part_number == order.part_number))

    if order.release_blocked or open_alerts:
        raise HTTPException(
            status_code=409,
            detail={
                "code": "REVISION_GUARD_BLOCKED",
                "message": (
                    f"Release blocked by Revision Guard for {order.order_number}: "
                    f"assigned setup sheet {order.assigned_setup_doc_code} is Rev {order.assigned_revision}, "
                    f"while Part #{order.part_number} is at Rev {part.current_revision if part else '?'}. "
                    f"{len(open_alerts)} open revision alert(s) must be acknowledged first."
                ),
                "order_number": order.order_number,
                "assigned_revision": order.assigned_revision,
                "current_part_revision": part.current_revision if part else None,
                "open_alert_ids": [a.id for a in open_alerts],
            },
        )

    order.status = "RELEASED"
    order.released_at = datetime.now(timezone.utc)
    order.released_by = released_by.strip()
    order.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(order)
    return order


def ensure_order_guard_state(db: Session, order: ProductionOrder) -> RevisionAlert | None:
    """Validate a newly created or seeded order against the part's current revision."""
    part = db.scalar(select(PartMaster).where(PartMaster.part_number == order.part_number))
    if not part:
        return None
    if order.assigned_revision.upper() != part.current_revision.upper() and order.status != "COMPLETED":
        order.status = "BLOCKED_REV_MISMATCH"
        order.release_blocked = True
        order.blocked_reason = (
            f"Revision Guard Hold ({part.last_ecn or 'ECN'}): Order references Rev {order.assigned_revision} "
            f"({order.assigned_setup_doc_code}), but Part #{part.part_number} is at Rev {part.current_revision}. "
            "Acknowledge revision impact before releasing to shop floor."
        )
        existing = db.scalar(
            select(RevisionAlert).where(
                RevisionAlert.production_order_id == order.id,
                RevisionAlert.status == "OPEN",
            )
        )
        if not existing:
            latest_doc = find_latest_setup_sheet(db, part.part_number, part.current_revision)
            alert = RevisionAlert(
                production_order_id=order.id,
                order_number=order.order_number,
                part_number=part.part_number,
                old_revision=order.assigned_revision,
                new_revision=part.current_revision,
                ecn_number=part.last_ecn or "ECN-ACTIVE",
                change_summary=part.revision_notes or f"Part bumped to Rev {part.current_revision}",
                outdated_doc_code=order.assigned_setup_doc_code,
                latest_doc_code=latest_doc.doc_code if latest_doc else "",
                status="OPEN",
            )
            db.add(alert)
            return alert
    return None
