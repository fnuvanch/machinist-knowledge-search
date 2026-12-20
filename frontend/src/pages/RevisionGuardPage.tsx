import { FormEvent, useState } from "react";
import {
  AlertOctagon,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  GitBranch,
  Lock,
  Play,
  ShieldAlert,
  ShieldCheck,
  Unlock,
  X,
} from "lucide-react";
import { ApiError, api } from "../api";
import type {
  PartMaster,
  ProductionOrder,
  ResolutionAction,
  RevisionAlert,
} from "../types";
import { OrderStatusBadge } from "../components/Badge";

interface RevisionGuardPageProps {
  parts: PartMaster[];
  orders: ProductionOrder[];
  alerts: RevisionAlert[];
  onRefresh: () => Promise<void>;
  onInspectDoc: (docCode: string) => void;
}

export function RevisionGuardPage({
  parts,
  orders,
  alerts,
  onRefresh,
  onInspectDoc,
}: RevisionGuardPageProps) {
  const [banner, setBanner] = useState<{
    tone: "good" | "bad" | "warn";
    title: string;
    detail: string;
  } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Revision Bump Modal state
  const [bumpModalOpen, setBumpModalOpen] = useState(false);
  const [bumpPartNumber, setBumpPartNumber] = useState(parts[0]?.part_number ?? "402-B");
  const [bumpNewRev, setBumpNewRev] = useState("C");
  const [bumpEcn, setBumpEcn] = useState("ECN-2026-0412");
  const [bumpSummary, setBumpSummary] = useState(
    "Enlarged internal pocket fillet R0.125 -> R0.188 and tightened spool bore concentricity to 0.0003 in TIR."
  );
  const [bumpBy, setBumpBy] = useState("Elena Rostova, PE");

  // Acknowledge Alert Modal state
  const [ackAlert, setAckAlert] = useState<RevisionAlert | null>(null);
  const [ackBy, setAckBy] = useState("Marcus Vega (Lead Machinist)");
  const [ackNote, setAckNote] = useState(
    "Verified ECN changes, updated CNC program and loaded latest Rev setup sheet on machine."
  );
  const [ackAction, setAckAction] = useState<ResolutionAction>("update_to_latest_setup_sheet");

  const part402 = parts.find((p) => p.part_number === "402-B");
  const openAlerts = alerts.filter((a) => a.status === "OPEN");
  const acknowledgedAlerts = alerts.filter((a) => a.status === "ACKNOWLEDGED");
  const blockedOrders = orders.filter((o) => o.release_blocked);
  const releasedOrders = orders.filter((o) => o.status === "RELEASED");

  async function handleQuickBump402B() {
    setBusyId("quick-402b");
    setBanner(null);
    try {
      const res = await api.bumpRevision("402-B", {
        new_revision: "C",
        ecn_number: "ECN-2026-0412",
        change_summary:
          "Enlarged pocket corner fillet R0.125 -> R0.188 to eliminate fatigue riser; tightened main spool bore concentricity to 0.0003 in TIR.",
        bumped_by: "Elena Rostova, PE",
      });
      await onRefresh();
      setBanner({
        tone: "warn",
        title: `Revision Guard Triggered: Part #402-B bumped Rev ${res.event.from_revision} → Rev ${res.event.to_revision}`,
        detail: `${res.flagged_orders.length} active shop order(s) (${res.flagged_orders
          .map((o) => o.order_number)
          .join(", ")}) were automatically flagged and BLOCKED from release. Outdated setup sheets (${res.superseded_doc_codes.join(
          ", "
        )}) marked superseded in SQL & ChromaDB.`,
      });
    } catch (err) {
      setBanner({
        tone: "bad",
        title: "Revision bump failed",
        detail: err instanceof Error ? err.message : "Unknown error",
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleCustomBump(e: FormEvent) {
    e.preventDefault();
    setBusyId("custom-bump");
    setBanner(null);
    try {
      const res = await api.bumpRevision(bumpPartNumber, {
        new_revision: bumpNewRev,
        ecn_number: bumpEcn,
        change_summary: bumpSummary,
        bumped_by: bumpBy,
      });
      setBumpModalOpen(false);
      await onRefresh();
      setBanner({
        tone: "warn",
        title: `ECN Applied: Part #${res.part.part_number} Rev ${res.event.from_revision} → Rev ${res.event.to_revision}`,
        detail: `Flagged and blocked ${res.flagged_orders.length} active production order(s). Marked ${res.superseded_doc_codes.length} historical record(s) superseded.`,
      });
    } catch (err) {
      setBanner({
        tone: "bad",
        title: "Could not bump revision",
        detail: err instanceof Error ? err.message : "Unknown error",
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleAttemptRelease(order: ProductionOrder) {
    setBusyId(`release-${order.id}`);
    setBanner(null);
    try {
      const updated = await api.releaseOrder(order.id, "Shop Floor Supervisor");
      await onRefresh();
      setBanner({
        tone: "good",
        title: `Order ${updated.order_number} Released to Shop Floor`,
        detail: `Verified setup sheet ${updated.assigned_setup_doc_code} (Rev ${updated.assigned_revision}) matches Part #${updated.part_number} Rev ${updated.current_part_revision}.`,
      });
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setBanner({
          tone: "bad",
          title: `HTTP 409 · Release Hard-Blocked by Revision Guard (${order.order_number})`,
          detail: err.message,
        });
      } else {
        setBanner({
          tone: "bad",
          title: "Release error",
          detail: err instanceof Error ? err.message : "Unknown error",
        });
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleAcknowledgeSubmit(e: FormEvent) {
    e.preventDefault();
    if (!ackAlert) return;
    setBusyId(`ack-${ackAlert.id}`);
    setBanner(null);
    try {
      const res = await api.acknowledgeAlert(ackAlert.id, {
        acknowledged_by: ackBy,
        acknowledgement_note: ackNote,
        resolution_action: ackAction,
      });
      setAckAlert(null);
      await onRefresh();
      setBanner({
        tone: "good",
        title: `Alert Acknowledged & Hold Cleared for ${res.order.order_number}`,
        detail: `Signed off by ${res.alert.acknowledged_by}. Order is now ${res.order.status} (Setup: ${res.order.assigned_setup_doc_code} Rev ${res.order.assigned_revision}) and ready for shop-floor release.`,
      });
    } catch (err) {
      setBanner({
        tone: "bad",
        title: "Acknowledgement failed",
        detail: err instanceof Error ? err.message : "Unknown error",
      });
    } finally {
      setBusyId(null);
    }
  }

  function openBumpForPart(part: PartMaster) {
    const nextChar =
      part.current_revision.length === 1 && part.current_revision >= "A" && part.current_revision < "Z"
        ? String.fromCharCode(part.current_revision.charCodeAt(0) + 1)
        : `${part.current_revision}2`;
    setBumpPartNumber(part.part_number);
    setBumpNewRev(nextChar);
    setBumpEcn(`ECN-2026-${Math.floor(400 + Math.random() * 500)}`);
    setBumpModalOpen(true);
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="micro">Automated ECN Interlock</div>
          <h1 className="mt-1 font-serif text-2xl font-semibold text-ink sm:text-3xl">
            Revision Guard &amp; Live Production Orders
          </h1>
          <p className="mt-1 text-sm text-muted">
            Links engineering setup sheets to live shop orders. Bumping a part revision
            automatically locks outdated orders and blocks floor release until acknowledged.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (parts[0]) openBumpForPart(parts[0]);
            else setBumpModalOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-control bg-accent px-4 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover shadow-raise transition"
        >
          <GitBranch className="h-4 w-4" />
          Bump Part Revision (ECN)
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-card border border-line bg-surface p-4 shadow-raise">
          <div className="micro">Active Shop Orders</div>
          <div className="mt-1 font-mono text-2xl font-semibold tabular text-ink">
            {orders.length}
          </div>
        </div>
        <div className="rounded-card border border-bad/30 bg-bad-soft/40 p-4 shadow-raise">
          <div className="micro text-bad">Blocked by Rev Guard</div>
          <div className="mt-1 font-mono text-2xl font-semibold tabular text-bad">
            {blockedOrders.length}
          </div>
        </div>
        <div className="rounded-card border border-line bg-surface p-4 shadow-raise">
          <div className="micro">Open ECN Alerts</div>
          <div className="mt-1 font-mono text-2xl font-semibold tabular text-warn">
            {openAlerts.length}
          </div>
        </div>
        <div className="rounded-card border border-line bg-surface p-4 shadow-raise">
          <div className="micro">Cleared &amp; Released</div>
          <div className="mt-1 font-mono text-2xl font-semibold tabular text-good">
            {releasedOrders.length}
          </div>
        </div>
      </div>

      {/* One-Click Demo Scenario Banner for Part #402-B Rev B -> Rev C */}
      {part402 && part402.current_revision === "B" && (
        <div className="flex flex-col gap-3 rounded-card border border-accent/30 bg-accent-soft/70 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-accent-ink" />
            <div>
              <div className="text-sm font-semibold text-accent-ink">
                Interactive Demo: Bump Part #402-B (Titanium Actuator Block) from Rev B → Rev C
              </div>
              <p className="mt-0.5 text-xs text-secondary">
                Currently <strong>WO-2026-4102</strong> and <strong>WO-2026-4118</strong> are active
                on <span className="font-mono">SS-402B-02 (Rev B)</span>. Trigger ECN-2026-0412 to
                watch Revision Guard lock both orders in real time.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={busyId === "quick-402b"}
            onClick={handleQuickBump402B}
            className="inline-flex shrink-0 items-center gap-2 rounded-control bg-accent px-4 py-2 text-xs font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
          >
            <GitBranch className="h-3.5 w-3.5" />
            {busyId === "quick-402b" ? "Applying ECN..." : "Simulate Rev B → Rev C Bump"}
          </button>
        </div>
      )}

      {/* Action Feedback Banner */}
      {banner && (
        <div
          className={`flex items-start justify-between gap-3 rounded-card border p-4 text-sm ${
            banner.tone === "bad"
              ? "border-bad/40 bg-bad-soft text-bad"
              : banner.tone === "warn"
              ? "border-warn/40 bg-warn-soft text-warn"
              : "border-good/40 bg-good-soft text-good"
          }`}
        >
          <div className="flex items-start gap-2.5">
            {banner.tone === "bad" ? (
              <AlertOctagon className="mt-0.5 h-4 w-4 shrink-0" />
            ) : banner.tone === "warn" ? (
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            ) : (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            )}
            <div>
              <div className="font-semibold">{banner.title}</div>
              <div className="mt-0.5 text-xs leading-relaxed">{banner.detail}</div>
            </div>
          </div>
          <button
            onClick={() => setBanner(null)}
            className="rounded p-1 opacity-70 hover:opacity-100"
            aria-label="Dismiss alert"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Live Production Orders Table */}
      <div className="rounded-card border border-line bg-surface shadow-raise overflow-hidden">
        <div className="flex items-center justify-between border-b border-line bg-rail px-5 py-3.5">
          <div>
            <h2 className="text-sm font-semibold text-ink">
              Live Production Orders (Mock ERP / MES Feed)
            </h2>
            <p className="text-xs text-muted">
              Orders with mismatched revisions return HTTP 409 Conflict on release until cleared.
            </p>
          </div>
          <span className="micro">{orders.length} orders tracked</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-line bg-raised text-[11px] uppercase tracking-wider text-muted">
              <tr>
                <th className="px-4 py-3">Work Order</th>
                <th className="px-4 py-3">Part &amp; Material</th>
                <th className="px-4 py-3">Work Center &amp; Qty</th>
                <th className="px-4 py-3">Assigned Setup Sheet</th>
                <th className="px-4 py-3">Rev Check</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Release Gate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {orders.map((order) => {
                const matchingAlert = openAlerts.find(
                  (a) => a.production_order_id === order.id
                );
                return (
                  <tr
                    key={order.id}
                    className={
                      order.release_blocked ? "bg-bad-soft/25" : "hover:bg-raised/60"
                    }
                  >
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="font-mono font-semibold text-ink">
                        {order.order_number}
                      </div>
                      <div className="text-[11px] text-muted">
                        Due {order.due_date} · {order.operator}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-mono font-semibold text-ink">
                        Part #{order.part_number}
                      </div>
                      <div className="text-[11px] text-muted">{order.part_name}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-secondary">{order.work_center}</div>
                      <div className="font-mono text-[11px] text-muted tabular">
                        {order.quantity} pcs · {order.priority}
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {order.assigned_setup_doc_code ? (
                        <button
                          type="button"
                          onClick={() => onInspectDoc(order.assigned_setup_doc_code)}
                          className="inline-flex items-center gap-1 font-mono font-semibold text-accent-ink hover:underline"
                        >
                          {order.assigned_setup_doc_code}
                          <ArrowUpRight className="h-3 w-3" />
                        </button>
                      ) : (
                        <span className="text-muted">Unassigned</span>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {order.revision_mismatch ? (
                        <div className="inline-flex items-center gap-1 rounded bg-bad-soft px-2 py-0.5 font-mono text-[11px] font-semibold text-bad">
                          Rev {order.assigned_revision}
                          <ArrowRight className="h-3 w-3" />
                          Rev {order.current_part_revision}
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1 rounded bg-good-soft px-2 py-0.5 font-mono text-[11px] font-semibold text-good">
                          <ShieldCheck className="h-3 w-3" />
                          Rev {order.assigned_revision} OK
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <OrderStatusBadge status={order.status} />
                      {order.release_blocked && order.blocked_reason && (
                        <div className="mt-1 max-w-[240px] truncate text-[11px] text-bad">
                          {order.blocked_reason}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-2">
                        {order.release_blocked && matchingAlert && (
                          <button
                            type="button"
                            onClick={() => setAckAlert(matchingAlert)}
                            className="inline-flex items-center gap-1 rounded-control bg-bad px-2.5 py-1.5 text-[11px] font-semibold text-white hover:opacity-90"
                          >
                            <Unlock className="h-3 w-3" />
                            Acknowledge
                          </button>
                        )}

                        {order.status !== "RELEASED" && order.status !== "COMPLETED" && (
                          <button
                            type="button"
                            disabled={busyId === `release-${order.id}`}
                            onClick={() => handleAttemptRelease(order)}
                            className={`inline-flex items-center gap-1 rounded-control px-2.5 py-1.5 text-[11px] font-semibold transition ${
                              order.release_blocked
                                ? "border border-bad/40 bg-surface text-bad hover:bg-bad-soft"
                                : "bg-good text-white hover:opacity-90"
                            }`}
                          >
                            {order.release_blocked ? (
                              <>
                                <Lock className="h-3 w-3" />
                                Test Lock
                              </>
                            ) : (
                              <>
                                <Play className="h-3 w-3" />
                                Release
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bottom Split: Part Revision Masters + Alert Audit Trail */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Part Revision Control Table */}
        <div className="rounded-card border border-line bg-surface shadow-raise overflow-hidden">
          <div className="border-b border-line bg-rail px-5 py-3.5">
            <h3 className="text-sm font-semibold text-ink">
              Engineering Part Masters &amp; Active Revisions
            </h3>
          </div>
          <div className="divide-y divide-line">
            {parts.map((p) => (
              <div
                key={p.part_number}
                className="flex items-center justify-between gap-3 px-5 py-3.5 text-xs hover:bg-raised/60"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-ink">Part #{p.part_number}</span>
                    <span className="rounded-pill bg-accent-soft px-2 py-0.5 font-mono text-[11px] font-semibold text-accent-ink">
                      Rev {p.current_revision}
                    </span>
                    {p.blocked_orders_count > 0 && (
                      <span className="rounded-pill bg-bad-soft px-2 py-0.5 font-mono text-[10px] font-semibold text-bad">
                        {p.blocked_orders_count} blocked
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 text-secondary truncate">{p.part_name}</div>
                  <div className="text-[11px] text-muted">
                    {p.last_ecn} · {p.document_count} records · {p.active_orders_count} active
                    orders
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => openBumpForPart(p)}
                  className="shrink-0 rounded-control border border-line bg-raised px-3 py-1.5 text-xs font-semibold text-secondary hover:border-accent hover:bg-accent-soft hover:text-accent-ink"
                >
                  Bump Rev
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Revision Guard Alerts & Audit Log */}
        <div className="rounded-card border border-line bg-surface shadow-raise overflow-hidden">
          <div className="flex items-center justify-between border-b border-line bg-rail px-5 py-3.5">
            <h3 className="text-sm font-semibold text-ink">
              Revision Guard Alerts &amp; Sign-Off Log
            </h3>
            <span className="font-mono text-[11px] text-muted">
              {openAlerts.length} open · {acknowledgedAlerts.length} signed off
            </span>
          </div>
          <div className="divide-y divide-line max-h-[420px] overflow-y-auto">
            {alerts.length === 0 && (
              <div className="p-6 text-center text-xs text-muted">
                No revision mismatch alerts yet. Bump any part revision to trigger Revision Guard.
              </div>
            )}
            {alerts.map((a) => (
              <div key={a.id} className="p-4 text-xs space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-ink">{a.order_number}</span>
                    <span className="font-mono text-secondary">Part #{a.part_number}</span>
                    <span
                      className={`rounded-pill px-2 py-0.5 font-mono text-[10px] font-semibold ${
                        a.status === "OPEN"
                          ? "bg-bad-soft text-bad"
                          : "bg-good-soft text-good"
                      }`}
                    >
                      {a.status}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-muted">{a.ecn_number}</span>
                </div>

                <div className="text-secondary">
                  Mismatch: <span className="font-mono font-semibold text-bad">Rev {a.old_revision}</span>{" "}
                  ({a.outdated_doc_code}) →{" "}
                  <span className="font-mono font-semibold text-good">Rev {a.new_revision}</span>{" "}
                  {a.latest_doc_code ? `(${a.latest_doc_code})` : ""}
                </div>
                <p className="text-[11px] text-muted">{a.change_summary}</p>

                {a.status === "OPEN" ? (
                  <button
                    type="button"
                    onClick={() => setAckAlert(a)}
                    className="inline-flex items-center gap-1.5 rounded-control bg-bad px-3 py-1.5 text-[11px] font-semibold text-white hover:opacity-90"
                  >
                    <Unlock className="h-3 w-3" />
                    Acknowledge &amp; Clear Hold
                  </button>
                ) : (
                  <div className="rounded-control border border-good/30 bg-good-soft/50 px-3 py-2 text-[11px] text-good">
                    <strong>Signed off by {a.acknowledged_by}</strong> ({a.resolution_action}):{" "}
                    {a.acknowledgement_note}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Modal: Bump Part Revision */}
      {bumpModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4">
          <div className="w-full max-w-lg rounded-card border border-line bg-surface p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <h3 className="font-serif text-lg font-semibold text-ink">
                Issue Engineering Change Notice (Revision Bump)
              </h3>
              <button
                onClick={() => setBumpModalOpen(false)}
                className="rounded p-1 text-muted hover:bg-raised hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCustomBump} className="mt-4 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="micro block">Part Number</span>
                  <select
                    value={bumpPartNumber}
                    onChange={(e) => setBumpPartNumber(e.target.value)}
                    className="w-full rounded-control border border-line bg-raised px-3 py-2 text-sm text-ink"
                  >
                    {parts.map((p) => (
                      <option key={p.part_number} value={p.part_number}>
                        {p.part_number} (Current Rev {p.current_revision})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="micro block">New Revision</span>
                  <input
                    required
                    value={bumpNewRev}
                    onChange={(e) => setBumpNewRev(e.target.value.toUpperCase())}
                    placeholder="e.g. C"
                    className="w-full rounded-control border border-line bg-raised px-3 py-2 font-mono text-sm text-ink"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="micro block">ECN Number</span>
                  <input
                    required
                    value={bumpEcn}
                    onChange={(e) => setBumpEcn(e.target.value)}
                    className="w-full rounded-control border border-line bg-raised px-3 py-2 font-mono text-sm text-ink"
                  />
                </label>

                <label className="space-y-1">
                  <span className="micro block">Authorized By</span>
                  <input
                    required
                    value={bumpBy}
                    onChange={(e) => setBumpBy(e.target.value)}
                    className="w-full rounded-control border border-line bg-raised px-3 py-2 text-sm text-ink"
                  />
                </label>
              </div>

              <label className="block space-y-1">
                <span className="micro block">Engineering Change Summary</span>
                <textarea
                  required
                  rows={3}
                  value={bumpSummary}
                  onChange={(e) => setBumpSummary(e.target.value)}
                  className="w-full rounded-control border border-line bg-raised px-3 py-2 text-sm text-ink"
                />
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setBumpModalOpen(false)}
                  className="rounded-control border border-line px-4 py-2 text-xs font-semibold text-secondary hover:bg-raised"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busyId === "custom-bump"}
                  className="rounded-control bg-accent px-4 py-2 text-xs font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
                >
                  {busyId === "custom-bump" ? "Running Sweep..." : "Apply ECN & Sweep Shop Orders"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Acknowledge Revision Alert */}
      {ackAlert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4">
          <div className="w-full max-w-lg rounded-card border border-line bg-surface p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <div>
                <div className="micro text-bad">Revision Guard Hold Sign-Off</div>
                <h3 className="font-serif text-lg font-semibold text-ink">
                  Acknowledge {ackAlert.order_number} · Part #{ackAlert.part_number}
                </h3>
              </div>
              <button
                onClick={() => setAckAlert(null)}
                className="rounded p-1 text-muted hover:bg-raised hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 rounded-control border border-bad/30 bg-bad-soft/50 p-3 text-xs text-bad">
              Order uses <strong>Rev {ackAlert.old_revision}</strong> ({ackAlert.outdated_doc_code})
              but engineering is now at <strong>Rev {ackAlert.new_revision}</strong> (
              {ackAlert.ecn_number}). {ackAlert.change_summary}
            </div>

            <form onSubmit={handleAcknowledgeSubmit} className="mt-4 space-y-4 text-xs">
              <label className="block space-y-1">
                <span className="micro block">Resolution Action</span>
                <select
                  value={ackAction}
                  onChange={(e) => setAckAction(e.target.value as ResolutionAction)}
                  className="w-full rounded-control border border-line bg-raised px-3 py-2 text-sm text-ink"
                >
                  <option value="update_to_latest_setup_sheet">
                    Update shop order to Rev {ackAlert.new_revision} setup sheet (
                    {ackAlert.latest_doc_code || `Rev ${ackAlert.new_revision}`})
                  </option>
                  <option value="run_under_deviation_ecn">
                    Run remaining batch under authorized ECN deviation (keep Rev{" "}
                    {ackAlert.old_revision})
                  </option>
                </select>
              </label>

              <label className="block space-y-1">
                <span className="micro block">Acknowledged By (Name &amp; Role)</span>
                <input
                  required
                  value={ackBy}
                  onChange={(e) => setAckBy(e.target.value)}
                  className="w-full rounded-control border border-line bg-raised px-3 py-2 text-sm text-ink"
                />
              </label>

              <label className="block space-y-1">
                <span className="micro block">Shop-Floor Verification Note</span>
                <textarea
                  required
                  rows={3}
                  value={ackNote}
                  onChange={(e) => setAckNote(e.target.value)}
                  className="w-full rounded-control border border-line bg-raised px-3 py-2 text-sm text-ink"
                />
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAckAlert(null)}
                  className="rounded-control border border-line px-4 py-2 text-xs font-semibold text-secondary hover:bg-raised"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busyId === `ack-${ackAlert.id}`}
                  className="rounded-control bg-good px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
                >
                  {busyId === `ack-${ackAlert.id}`
                    ? "Signing Off..."
                    : "Sign Off & Unlock Order"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
