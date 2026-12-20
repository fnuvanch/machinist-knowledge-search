import type {
  DashboardSummary,
  DocType,
  DocumentDetail,
  DocumentSummary,
  IncomingDemoFile,
  IngestResult,
  PartMaster,
  ProductionOrder,
  ResolutionAction,
  RevisionAlert,
  RevisionBumpResult,
  SearchHistoryItem,
  SearchResponse,
} from "./types";

export class ApiError extends Error {
  status: number;
  detail: unknown;

  constructor(status: number, message: string, detail?: unknown) {
    super(message);
    this.status = status;
    this.detail = detail;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, init);
  if (!res.ok) {
    let detail: unknown = null;
    let message = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      detail = body.detail ?? body;
      if (typeof body.detail === "string") {
        message = body.detail;
      } else if (body.detail && typeof body.detail.message === "string") {
        message = body.detail.message;
      }
    } catch {
      message = await res.text();
    }
    throw new ApiError(res.status, message, detail);
  }
  return (await res.json()) as T;
}

export const api = {
  getDashboard(): Promise<DashboardSummary> {
    return request<DashboardSummary>("/api/dashboard");
  },

  listDocuments(params?: {
    part_number?: string;
    doc_type?: DocType | "";
    include_superseded?: boolean;
    search?: string;
  }): Promise<DocumentSummary[]> {
    const qs = new URLSearchParams();
    if (params?.part_number) qs.set("part_number", params.part_number);
    if (params?.doc_type) qs.set("doc_type", params.doc_type);
    if (params?.include_superseded !== undefined) {
      qs.set("include_superseded", String(params.include_superseded));
    }
    if (params?.search) qs.set("search", params.search);
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return request<DocumentSummary[]>(`/api/documents${suffix}`);
  },

  getDocument(docId: number): Promise<DocumentDetail> {
    return request<DocumentDetail>(`/api/documents/${docId}`);
  },

  getDocumentByCode(docCode: string): Promise<DocumentDetail> {
    return request<DocumentDetail>(`/api/documents/by-code/${encodeURIComponent(docCode)}`);
  },

  getIncomingDemos(): Promise<IncomingDemoFile[]> {
    return request<IncomingDemoFile[]>("/api/documents/incoming-demos");
  },

  ingestText(payload: {
    raw_text: string;
    filename: string;
    doc_type_hint?: DocType | null;
    promote_part_revision?: boolean;
    ecn_number?: string;
    change_summary?: string;
  }): Promise<IngestResult> {
    return request<IngestResult>("/api/documents/ingest/text", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  },

  ingestFile(payload: {
    file: File;
    doc_type_hint?: DocType | "";
    promote_part_revision?: boolean;
    ecn_number?: string;
    change_summary?: string;
  }): Promise<IngestResult> {
    const fd = new FormData();
    fd.append("file", payload.file);
    if (payload.doc_type_hint) fd.append("doc_type_hint", payload.doc_type_hint);
    fd.append("promote_part_revision", String(Boolean(payload.promote_part_revision)));
    if (payload.ecn_number) fd.append("ecn_number", payload.ecn_number);
    if (payload.change_summary) fd.append("change_summary", payload.change_summary);
    return request<IngestResult>("/api/documents/ingest/file", {
      method: "POST",
      body: fd,
    });
  },

  searchKnowledge(payload: {
    query: string;
    part_number?: string | null;
    doc_type?: DocType | null;
    include_superseded?: boolean;
    top_k?: number;
  }): Promise<SearchResponse> {
    return request<SearchResponse>("/api/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  },

  getSearchHistory(): Promise<SearchHistoryItem[]> {
    return request<SearchHistoryItem[]>("/api/search/history");
  },

  listParts(): Promise<PartMaster[]> {
    return request<PartMaster[]>("/api/parts");
  },

  bumpRevision(
    partNumber: string,
    payload: {
      new_revision: string;
      ecn_number: string;
      change_summary: string;
      bumped_by: string;
    }
  ): Promise<RevisionBumpResult> {
    return request<RevisionBumpResult>(
      `/api/parts/${encodeURIComponent(partNumber)}/bump-revision`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    );
  },

  listOrders(params?: { blocked_only?: boolean }): Promise<ProductionOrder[]> {
    const qs = params?.blocked_only ? "?blocked_only=true" : "";
    return request<ProductionOrder[]>(`/api/orders${qs}`);
  },

  releaseOrder(orderId: number, releasedBy = "Shop Floor Supervisor"): Promise<ProductionOrder> {
    return request<ProductionOrder>(`/api/orders/${orderId}/release`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ released_by: releasedBy }),
    });
  },

  listAlerts(status?: "OPEN" | "ACKNOWLEDGED"): Promise<RevisionAlert[]> {
    const qs = status ? `?status=${status}` : "";
    return request<RevisionAlert[]>(`/api/revision-guard/alerts${qs}`);
  },

  acknowledgeAlert(
    alertId: number,
    payload: {
      acknowledged_by: string;
      acknowledgement_note: string;
      resolution_action: ResolutionAction;
    }
  ): Promise<{ alert: RevisionAlert; order: ProductionOrder }> {
    return request<{ alert: RevisionAlert; order: ProductionOrder }>(
      `/api/revision-guard/alerts/${alertId}/acknowledge`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    );
  },

  resetDemo(): Promise<{ reset: boolean }> {
    return request<{ reset: boolean }>("/api/demo/reset", { method: "POST" });
  },
};
