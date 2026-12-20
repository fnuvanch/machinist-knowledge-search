from __future__ import annotations

from datetime import datetime, timezone
from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class PartMaster(Base):
    __tablename__ = "parts"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    part_number: Mapped[str] = mapped_column(String(64), unique=True, index=True, nullable=False)
    part_name: Mapped[str] = mapped_column(String(200), nullable=False)
    material: Mapped[str] = mapped_column(String(160), nullable=False, default="Unspecified")
    current_revision: Mapped[str] = mapped_column(String(16), nullable=False, default="A")
    last_ecn: Mapped[str] = mapped_column(String(64), nullable=False, default="")
    revision_notes: Mapped[str] = mapped_column(Text, nullable=False, default="")
    owner_engineer: Mapped[str] = mapped_column(String(120), nullable=False, default="Manufacturing Engineering")
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    revision_events: Mapped[list["PartRevisionEvent"]] = relationship(
        back_populates="part", cascade="all, delete-orphan", order_by="PartRevisionEvent.bumped_at.desc()"
    )


class PartRevisionEvent(Base):
    __tablename__ = "part_revision_events"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    part_id: Mapped[int] = mapped_column(ForeignKey("parts.id", ondelete="CASCADE"), index=True)
    part_number: Mapped[str] = mapped_column(String(64), index=True)
    from_revision: Mapped[str] = mapped_column(String(16), nullable=False)
    to_revision: Mapped[str] = mapped_column(String(16), nullable=False)
    ecn_number: Mapped[str] = mapped_column(String(64), nullable=False)
    change_summary: Mapped[str] = mapped_column(Text, nullable=False)
    bumped_by: Mapped[str] = mapped_column(String(120), nullable=False, default="Engineering Change Control")
    orders_flagged_count: Mapped[int] = mapped_column(Integer, default=0)
    bumped_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    part: Mapped["PartMaster"] = relationship(back_populates="revision_events")


class EngineeringDocument(Base):
    __tablename__ = "engineering_documents"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    doc_code: Mapped[str] = mapped_column(String(64), unique=True, index=True, nullable=False)
    title: Mapped[str] = mapped_column(String(240), nullable=False)
    filename: Mapped[str] = mapped_column(String(240), nullable=False)
    doc_type: Mapped[str] = mapped_column(String(32), index=True, nullable=False)  # setup_sheet | traveler | shift_log
    source_format: Mapped[str] = mapped_column(String(64), nullable=False, default="text")

    part_number: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    revision: Mapped[str] = mapped_column(String(16), index=True, nullable=False)
    material: Mapped[str] = mapped_column(String(160), nullable=False, default="Unknown")
    machine: Mapped[str] = mapped_column(String(160), nullable=False, default="Unspecified")
    operation: Mapped[str] = mapped_column(String(200), nullable=False, default="General")
    work_order: Mapped[str] = mapped_column(String(64), nullable=False, default="")
    lot_number: Mapped[str] = mapped_column(String(64), nullable=False, default="")
    author: Mapped[str] = mapped_column(String(120), nullable=False, default="Shop Floor")
    recorded_date: Mapped[str] = mapped_column(String(32), nullable=False, default="")

    planned_cycle_time_min: Mapped[float | None] = mapped_column(Float, nullable=True)
    actual_run_time_min: Mapped[float | None] = mapped_column(Float, nullable=True)
    setup_time_min: Mapped[float | None] = mapped_column(Float, nullable=True)
    good_qty: Mapped[int | None] = mapped_column(Integer, nullable=True)
    scrap_qty: Mapped[int | None] = mapped_column(Integer, nullable=True)

    is_superseded: Mapped[bool] = mapped_column(Boolean, default=False, index=True)
    extraction_confidence: Mapped[float] = mapped_column(Float, default=0.92)
    raw_text: Mapped[str] = mapped_column(Text, nullable=False)
    summary: Mapped[str] = mapped_column(Text, nullable=False, default="")
    key_findings_json: Mapped[str] = mapped_column(Text, nullable=False, default="[]")
    chunk_count: Mapped[int] = mapped_column(Integer, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    tooling_records: Mapped[list["ToolingRecord"]] = relationship(
        back_populates="document", cascade="all, delete-orphan", order_by="ToolingRecord.id.asc()"
    )


class ToolingRecord(Base):
    __tablename__ = "tooling_records"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    document_id: Mapped[int] = mapped_column(ForeignKey("engineering_documents.id", ondelete="CASCADE"), index=True)
    tool_number: Mapped[str] = mapped_column(String(24), nullable=False)
    tool_description: Mapped[str] = mapped_column(String(240), nullable=False)
    operation_step: Mapped[str] = mapped_column(String(160), nullable=False, default="")
    sfm: Mapped[float | None] = mapped_column(Float, nullable=True)
    rpm: Mapped[int | None] = mapped_column(Integer, nullable=True)
    feed_ipm: Mapped[float | None] = mapped_column(Float, nullable=True)
    feed_per_tooth: Mapped[str] = mapped_column(String(48), nullable=False, default="")
    depth_of_cut: Mapped[str] = mapped_column(String(80), nullable=False, default="")
    coolant: Mapped[str] = mapped_column(String(120), nullable=False, default="")

    document: Mapped["EngineeringDocument"] = relationship(back_populates="tooling_records")


class ProductionOrder(Base):
    __tablename__ = "production_orders"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    order_number: Mapped[str] = mapped_column(String(64), unique=True, index=True, nullable=False)
    part_number: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    quantity: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    work_center: Mapped[str] = mapped_column(String(160), nullable=False)
    assigned_setup_doc_id: Mapped[int | None] = mapped_column(
        ForeignKey("engineering_documents.id", ondelete="SET NULL"), nullable=True
    )
    assigned_setup_doc_code: Mapped[str] = mapped_column(String(64), nullable=False, default="")
    assigned_revision: Mapped[str] = mapped_column(String(16), nullable=False)
    status: Mapped[str] = mapped_column(
        String(32), index=True, nullable=False, default="READY"
    )  # READY | IN_PROGRESS | BLOCKED_REV_MISMATCH | RELEASED | COMPLETED
    release_blocked: Mapped[bool] = mapped_column(Boolean, default=False, index=True)
    blocked_reason: Mapped[str] = mapped_column(Text, nullable=False, default="")
    due_date: Mapped[str] = mapped_column(String(32), nullable=False, default="")
    operator: Mapped[str] = mapped_column(String(120), nullable=False, default="Unassigned")
    priority: Mapped[str] = mapped_column(String(24), nullable=False, default="NORMAL")
    released_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    released_by: Mapped[str] = mapped_column(String(120), nullable=False, default="")
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    alerts: Mapped[list["RevisionAlert"]] = relationship(
        back_populates="production_order", cascade="all, delete-orphan", order_by="RevisionAlert.created_at.desc()"
    )


class RevisionAlert(Base):
    __tablename__ = "revision_alerts"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    production_order_id: Mapped[int] = mapped_column(ForeignKey("production_orders.id", ondelete="CASCADE"), index=True)
    order_number: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    part_number: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    old_revision: Mapped[str] = mapped_column(String(16), nullable=False)
    new_revision: Mapped[str] = mapped_column(String(16), nullable=False)
    ecn_number: Mapped[str] = mapped_column(String(64), nullable=False, default="")
    change_summary: Mapped[str] = mapped_column(Text, nullable=False, default="")
    outdated_doc_code: Mapped[str] = mapped_column(String(64), nullable=False, default="")
    latest_doc_code: Mapped[str] = mapped_column(String(64), nullable=False, default="")
    status: Mapped[str] = mapped_column(String(24), index=True, nullable=False, default="OPEN")  # OPEN | ACKNOWLEDGED
    acknowledged_by: Mapped[str] = mapped_column(String(120), nullable=False, default="")
    acknowledged_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    acknowledgement_note: Mapped[str] = mapped_column(Text, nullable=False, default="")
    resolution_action: Mapped[str] = mapped_column(String(64), nullable=False, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    production_order: Mapped["ProductionOrder"] = relationship(back_populates="alerts")


class SearchLog(Base):
    __tablename__ = "search_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    query: Mapped[str] = mapped_column(Text, nullable=False)
    answer_preview: Mapped[str] = mapped_column(Text, nullable=False)
    cited_doc_codes_json: Mapped[str] = mapped_column(Text, nullable=False, default="[]")
    filters_json: Mapped[str] = mapped_column(Text, nullable=False, default="{}")
    latency_ms: Mapped[int] = mapped_column(Integer, default=0)
    mode: Mapped[str] = mapped_column(String(32), default="grounded")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
