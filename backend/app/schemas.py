from __future__ import annotations

from datetime import datetime
from typing import Literal
from pydantic import BaseModel, Field


DocType = Literal["setup_sheet", "traveler", "shift_log"]
OrderStatus = Literal["READY", "IN_PROGRESS", "BLOCKED_REV_MISMATCH", "RELEASED", "COMPLETED"]
AlertStatus = Literal["OPEN", "ACKNOWLEDGED"]
ResolutionAction = Literal["update_to_latest_setup_sheet", "run_under_deviation_ecn"]


class ToolingOut(BaseModel):
    id: int
    tool_number: str
    tool_description: str
    operation_step: str
    sfm: float | None = None
    rpm: int | None = None
    feed_ipm: float | None = None
    feed_per_tooth: str = ""
    depth_of_cut: str = ""
    coolant: str = ""


class DocumentSummaryOut(BaseModel):
    id: int
    doc_code: str
    title: str
    filename: str
    doc_type: DocType
    source_format: str
    part_number: str
    revision: str
    current_part_revision: str
    is_superseded: bool
    material: str
    machine: str
    operation: str
    work_order: str
    lot_number: str
    author: str
    recorded_date: str
    planned_cycle_time_min: float | None = None
    actual_run_time_min: float | None = None
    setup_time_min: float | None = None
    good_qty: int | None = None
    scrap_qty: int | None = None
    extraction_confidence: float
    summary: str
    key_findings: list[str]
    tooling_count: int
    chunk_count: int
    created_at: datetime


class DocumentDetailOut(DocumentSummaryOut):
    raw_text: str
    tooling_records: list[ToolingOut]


class IngestTextRequest(BaseModel):
    raw_text: str = Field(..., min_length=20)
    filename: str = "manual_capture.txt"
    doc_type_hint: DocType | None = None
    source_format: str = "manual_ocr_paste"
    promote_part_revision: bool = False
    ecn_number: str = ""
    change_summary: str = ""


class IngestResultOut(BaseModel):
    document: DocumentDetailOut
    vector_chunks_indexed: int
    part_created: bool
    revision_bumped: bool
    orders_flagged: int
    warnings: list[str] = Field(default_factory=list)


class SearchRequest(BaseModel):
    query: str = Field(..., min_length=2)
    part_number: str | None = None
    doc_type: DocType | None = None
    material: str | None = None
    include_superseded: bool = True
    top_k: int = Field(default=6, ge=1, le=12)


class CitationOut(BaseModel):
    doc_id: int
    doc_code: str
    title: str
    doc_type: DocType
    part_number: str
    revision: str
    current_part_revision: str
    is_superseded: bool
    material: str
    machine: str
    operation: str
    recorded_date: str
    actual_run_time_min: float | None = None
    planned_cycle_time_min: float | None = None
    relevance_score: float
    matched_excerpt: str
    tooling_records: list[ToolingOut]


class SearchResponseOut(BaseModel):
    query: str
    answer: str
    mode: str
    detected_part_number: str | None = None
    detected_material: str | None = None
    revision_warnings: list[str] = Field(default_factory=list)
    citations: list[CitationOut]
    recommended_parameters: list[dict]
    latency_ms: int


class RevisionEventOut(BaseModel):
    id: int
    part_number: str
    from_revision: str
    to_revision: str
    ecn_number: str
    change_summary: str
    bumped_by: str
    orders_flagged_count: int
    bumped_at: datetime


class PartMasterOut(BaseModel):
    id: int
    part_number: str
    part_name: str
    material: str
    current_revision: str
    last_ecn: str
    revision_notes: str
    owner_engineer: str
    updated_at: datetime
    document_count: int
    active_orders_count: int
    blocked_orders_count: int
    latest_setup_doc_code: str | None = None
    revision_events: list[RevisionEventOut] = Field(default_factory=list)


class RevisionBumpRequest(BaseModel):
    new_revision: str = Field(..., min_length=1, max_length=12)
    ecn_number: str = Field(..., min_length=2, max_length=64)
    change_summary: str = Field(..., min_length=5)
    bumped_by: str = "Elena Rostova, PE"


class RevisionAlertOut(BaseModel):
    id: int
    production_order_id: int
    order_number: str
    part_number: str
    old_revision: str
    new_revision: str
    ecn_number: str
    change_summary: str
    outdated_doc_code: str
    latest_doc_code: str
    status: AlertStatus
    acknowledged_by: str
    acknowledged_at: datetime | None = None
    acknowledgement_note: str
    resolution_action: str
    created_at: datetime


class ProductionOrderOut(BaseModel):
    id: int
    order_number: str
    part_number: str
    part_name: str
    material: str
    quantity: int
    work_center: str
    assigned_setup_doc_id: int | None = None
    assigned_setup_doc_code: str
    assigned_revision: str
    current_part_revision: str
    revision_mismatch: bool
    status: OrderStatus
    release_blocked: bool
    blocked_reason: str
    due_date: str
    operator: str
    priority: str
    released_at: datetime | None = None
    released_by: str
    open_alert_id: int | None = None
    open_alerts_count: int


class RevisionBumpResultOut(BaseModel):
    part: PartMasterOut
    event: RevisionEventOut
    flagged_orders: list[ProductionOrderOut]
    alerts_created: list[RevisionAlertOut]
    superseded_doc_codes: list[str]


class AcknowledgeAlertRequest(BaseModel):
    acknowledged_by: str = Field(..., min_length=2, max_length=120)
    acknowledgement_note: str = Field(..., min_length=4)
    resolution_action: ResolutionAction = "update_to_latest_setup_sheet"


class ReleaseOrderRequest(BaseModel):
    released_by: str = "Shop Floor Supervisor"


class CreateOrderRequest(BaseModel):
    order_number: str = Field(..., min_length=3, max_length=64)
    part_number: str = Field(..., min_length=2, max_length=64)
    quantity: int = Field(..., ge=1, le=10000)
    work_center: str = Field(..., min_length=2, max_length=160)
    assigned_setup_doc_code: str | None = None
    due_date: str = "2026-04-10"
    operator: str = "Unassigned"
    priority: Literal["NORMAL", "HIGH", "URGENT"] = "NORMAL"


class DashboardSummaryOut(BaseModel):
    total_documents: int
    setup_sheets_count: int
    travelers_count: int
    shift_logs_count: int
    total_tooling_records: int
    vector_chunks_count: int
    parts_count: int
    active_orders_count: int
    blocked_orders_count: int
    open_revision_alerts_count: int
    avg_actual_run_time_min: float | None = None
    vector_backend: str
    llm_mode: str
