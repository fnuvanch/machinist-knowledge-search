export type DocType = "setup_sheet" | "traveler" | "shift_log";
export type OrderStatus =
  | "READY"
  | "IN_PROGRESS"
  | "BLOCKED_REV_MISMATCH"
  | "RELEASED"
  | "COMPLETED";
export type AlertStatus = "OPEN" | "ACKNOWLEDGED";
export type ResolutionAction = "update_to_latest_setup_sheet" | "run_under_deviation_ecn";

export interface ToolingRecord {
  id: number;
  tool_number: string;
  tool_description: string;
  operation_step: string;
  sfm: number | null;
  rpm: number | null;
  feed_ipm: number | null;
  feed_per_tooth: string;
  depth_of_cut: string;
  coolant: string;
}

export interface DocumentSummary {
  id: number;
  doc_code: string;
  title: string;
  filename: string;
  doc_type: DocType;
  source_format: string;
  part_number: string;
  revision: string;
  current_part_revision: string;
  is_superseded: boolean;
  material: string;
  machine: string;
  operation: string;
  work_order: string;
  lot_number: string;
  author: string;
  recorded_date: string;
  planned_cycle_time_min: number | null;
  actual_run_time_min: number | null;
  setup_time_min: number | null;
  good_qty: number | null;
  scrap_qty: number | null;
  extraction_confidence: number;
  summary: string;
  key_findings: string[];
  tooling_count: number;
  chunk_count: number;
  created_at: string;
}

export interface DocumentDetail extends DocumentSummary {
  raw_text: string;
  tooling_records: ToolingRecord[];
}

export interface IngestResult {
  document: DocumentDetail;
  vector_chunks_indexed: number;
  part_created: boolean;
  revision_bumped: boolean;
  orders_flagged: number;
  warnings: string[];
}

export interface IncomingDemoFile {
  filename: string;
  content: string;
}

export interface Citation {
  doc_id: number;
  doc_code: string;
  title: string;
  doc_type: DocType;
  part_number: string;
  revision: string;
  current_part_revision: string;
  is_superseded: boolean;
  material: string;
  machine: string;
  operation: string;
  recorded_date: string;
  actual_run_time_min: number | null;
  planned_cycle_time_min: number | null;
  relevance_score: number;
  matched_excerpt: string;
  tooling_records: ToolingRecord[];
}

export interface RecommendedParameter extends ToolingRecord {
  doc_code: string;
  part_number: string;
  revision: string;
  is_superseded: boolean;
}

export interface SearchResponse {
  query: string;
  answer: string;
  mode: string;
  detected_part_number: string | null;
  detected_material: string | null;
  revision_warnings: string[];
  citations: Citation[];
  recommended_parameters: RecommendedParameter[];
  latency_ms: number;
}

export interface SearchHistoryItem {
  id: number;
  query: string;
  answer_preview: string;
  cited_doc_codes: string[];
  latency_ms: number;
  mode: string;
  created_at: string;
}

export interface RevisionEvent {
  id: number;
  part_number: string;
  from_revision: string;
  to_revision: string;
  ecn_number: string;
  change_summary: string;
  bumped_by: string;
  orders_flagged_count: number;
  bumped_at: string;
}

export interface PartMaster {
  id: number;
  part_number: string;
  part_name: string;
  material: string;
  current_revision: string;
  last_ecn: string;
  revision_notes: string;
  owner_engineer: string;
  updated_at: string;
  document_count: number;
  active_orders_count: number;
  blocked_orders_count: number;
  latest_setup_doc_code: string | null;
  revision_events: RevisionEvent[];
}

export interface ProductionOrder {
  id: number;
  order_number: string;
  part_number: string;
  part_name: string;
  material: string;
  quantity: number;
  work_center: string;
  assigned_setup_doc_id: number | null;
  assigned_setup_doc_code: string;
  assigned_revision: string;
  current_part_revision: string;
  revision_mismatch: boolean;
  status: OrderStatus;
  release_blocked: boolean;
  blocked_reason: string;
  due_date: string;
  operator: string;
  priority: string;
  released_at: string | null;
  released_by: string;
  open_alert_id: number | null;
  open_alerts_count: number;
}

export interface RevisionAlert {
  id: number;
  production_order_id: number;
  order_number: string;
  part_number: string;
  old_revision: string;
  new_revision: string;
  ecn_number: string;
  change_summary: string;
  outdated_doc_code: string;
  latest_doc_code: string;
  status: AlertStatus;
  acknowledged_by: string;
  acknowledged_at: string | null;
  acknowledgement_note: string;
  resolution_action: string;
  created_at: string;
}

export interface RevisionBumpResult {
  part: PartMaster;
  event: RevisionEvent;
  flagged_orders: ProductionOrder[];
  alerts_created: RevisionAlert[];
  superseded_doc_codes: string[];
}

export interface DashboardSummary {
  total_documents: number;
  setup_sheets_count: number;
  travelers_count: number;
  shift_logs_count: number;
  total_tooling_records: number;
  vector_chunks_count: number;
  parts_count: number;
  active_orders_count: number;
  blocked_orders_count: number;
  open_revision_alerts_count: number;
  avg_actual_run_time_min: number | null;
  vector_backend: string;
  llm_mode: string;
}
