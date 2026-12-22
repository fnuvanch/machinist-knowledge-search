import { FormEvent, useState } from "react";
import {
  AlertOctagon,
  ArrowRight,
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
import { OrderStatusBadge } from "../components/Badge";
import type {
  PartMaster,
  ProductionOrder,
  ResolutionAction,
  RevisionAlert,
} from "../types";

interface RevisionGuardPageProps {
  parts: PartMaster[];
  orders: ProductionOrder[];
  alerts: RevisionAlert[];
  activeDocCode: string | null;
  onRefresh: () => Promise<void>;
  onSelectDoc: (docCode: string, openMobile?: boolean) => void;
}

export function RevisionGuardPage({
  parts,
  orders,
  alerts,
  activeDocCode,
  onRefresh,
  onSelectDoc,
}: RevisionGuardPageProps) {
  const [notice, setNotice] = useState<{
    tone: "good" | "bad" | "warn";
    title: string;
    detail: string;
  } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // ECN Bump Modal
  const [bumpModalOpen, setBumpModalOpen] = useState(false);
  const [bumpPartNumber, setBumpPartNumber] = useState(parts[0]?.part_number ?? "402-B");
  const [bumpNewRev, setBumpNewRev] = useState("C");
  const [bumpEcn, setBumpEcn] = useState("ECN-2026-0412");
  const [bumpSummary, setBumpSummary] = useState(
    "Enlarged pocket corner fillet R0.125 -> R0.188 and tightened main spool bore concentricity to 0.0003 in TIR."
  );
  const [bumpBy, setBumpBy] = useState("Elena Rostova, PE");

  // Acknowledge Alert Modal
  const [ackAlert, setAckAlert] = useState<RevisionAlert | null>(null);
  const [ackBy, setAckBy] = useState("Marcus Vega (Lead Machinist)");
  const [ackNote, setAckNote] = useState(
    "Verified ECN changes, updated CNC program, and staged current setup sheet at work center."
  );
  const [ackAction, setAckAction] = useState<ResolutionAction>("update_to_latest_setup_sheet");

  const openAlerts = alerts.filter((a) => a.status === "OPEN");
  const acknowledgedAlerts = alerts.filter((a) => a.status === "ACKNOWLEDGED");
  const blockedOrders = orders.filter((o) => o.release_blocked);
  const releasedOrders = orders.filter((o) => o.status === "RELEASED");

  async function handleCustomBump(e: FormEvent) {
    e.preventDefault();
    setBusyId("custom-bump");
    setNotice(null);
    try {
      const res = await api.bumpRevision(bumpPartNumber, {
        new_revision: bumpNewRev,
        ecn_number: bumpEcn,
        change_summary: bumpSummary,
        bumped_by: bumpBy,
      });
      setBumpModalOpen(false);
      await onRefresh();
      setNotice({
        tone: "warn",
        title: `ECN ${res.event.ecn_number}: Part #${res.part.part_number} Rev ${res.event.from_revision} → Rev ${res.event.to_revision}`,
        detail: `${res.flagged_orders.length} active shop order(s) placed on Revision Guard hold. ${res.superseded_doc_codes.length} older document(s) marked superseded in SQL and ChromaDB.`,
      });
    } catch (err) {
      setNotice({
        tone: "bad",
        title: "Revision bump rejected",
        detail: err instanceof Error ? err.message : "Unknown error",
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleAttemptRelease(order: ProductionOrder) {
    setBusyId(`release-${order.id}`);
    setNotice(null);
    try {
      const updated = await api.releaseOrder(order.id, "Shop Floor Supervisor");
      await onRefresh();
      setNotice({
        tone: "good",
        title: `${updated.order_number} released to ${updated.work_center}`,
        detail: `Setup sheet ${updated.assigned_setup_doc_code} (Rev ${updated.assigned_revision}) matched Part #${updated.part_number} Rev ${updated.current_part_revision}.`,
      });
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setNotice({
          tone: "bad",
          title: `HTTP 409 Conflict · Release blocked (${order.order_number})`,
          detail: err.message,
        });
      } else {
        setNotice({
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
    setNotice(null);
    try {
      const res = await api.acknowledgeAlert(ackAlert.id, {
        acknowledged_by: ackBy,
        acknowledgement_note: ackNote,
        resolution_action: ackAction,
      });
      setAckAlert(null);
      await onRefresh();
      setNotice({
        tone: "good",
        title: `Hold cleared · ${res.order.order_number} ready for floor release`,
        detail: `Signed off by ${res.alert.acknowledged_by}. Assigned setup updated to ${res.order.assigned_setup_doc_code} (Rev ${res.order.assigned_revision}).`,
      });
    } catch (err) {
      setNotice({
        tone: "bad",
        title: "Sign-off failed",
        detail: err instanceof Error ? err.message : "Unknown error",
      });
    } finally {
      setBusyId(null);
    }
  }

  function openBumpForPart(part: PartMaster) {
    const nextChar =
      part.current_revision.length === 1 &&
      part.current_revision >= "A" &&
      part.current_revision < "Z"
        ? String.fromCharCode(part.current_revision.charCodeAt(0) + 1)
        : `${part.current_revision}2`;
    setBumpPartNumber(part.part_number);
    setBumpNewRev(nextChar);
    setBumpEcn(`ECN-2026-${Math.floor(410 + Math.random() * 500)}`);
    setBumpModalOpen(true);
  }

  return (
    <div className="space-y-5">
      {/* Editorial Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="provenance">FROM ERP PRODUCTION ORDERS · REVISION GUARD INTERLOCK</span>
          <h1 className="mt-1 font-display-serif text-2xl font-normal tracking-tight text-slate-900 sm:text-[28px]">
            Revision Guard &amp; Shop Orders
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Bumping a part revision sweeps open shop orders, flags stale setup sheets, and enforces
            HTTP 409 holds until signed off.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            const target = parts.find((p) => p.part_number === "402-B") ?? parts[0];
            if (target) openBumpForPart(target);
            else setBumpModalOpen(true);
          }}
          className="t-press t-focus inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--brand,#D97706)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--brand-hover,#B45309)]"
        >
          <GitBranch className="h-3.5 w-3.5" />
          Issue ECN revision bump
        </button>
      </div>

      {/* 4-Card Equal-Height KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="micro-label">Active Shop Orders</p>
          <p className="mt-2 font-mono-num text-2xl font-bold text-slate-900">{orders.length}</p>
          <p className="mt-1 text-xs text-slate-500">Across 5 work centers</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="micro-label">Release Blocked</p>
          <p
            key={`blocked-${blockedOrders.length}`}
            className={`t-score-pop mt-2 font-mono-num text-2xl font-bold ${
              blockedOrders.length > 0 ? "text-rose-700" : "text-emerald-700"
            }`}
          >
            {blockedOrders.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">HTTP 409 lock active</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="micro-label">Open ECN Alerts</p>
          <p className="mt-2 font-mono-num text-2xl font-bold text-amber-800">
            {openAlerts.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">{acknowledgedAlerts.length} signed off</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="micro-label">Cleared &amp; Released</p>
          <p className="mt-2 font-mono-num text-2xl font-bold text-emerald-700">
            {releasedOrders.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">Verified current revision</p>
        </div>
      </div>

      {/* Operation Feedback Banner */}
      {notice && (
        <div
          className={`t-drawer-in flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-xs ${
            notice.tone === "bad"
              ? "border-rose-200 bg-rose-50 text-rose-900"
              : notice.tone === "warn"
              ? "border-amber-200 bg-amber-50 text-amber-900"
              : "border-emerald-200 bg-emerald-50 text-emerald-900"
          }`}
        >
          <div className="flex items-start gap-2">
            {notice.tone === "bad" ? (
              <AlertOctagon className="mt-0.5 h-4 w-4 shrink-0" />
            ) : notice.tone === "warn" ? (
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            ) : (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            )}
            <div>
              <div className="font-semibold">{notice.title}</div>
              <div className="mt-0.5 leading-relaxed">{notice.detail}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="t-press t-focus cursor-pointer rounded-lg p-1 opacity-70 hover:opacity-100"
            aria-label="Dismiss notice"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Live Production Orders Table */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-3">
          <h2 className="text-xs font-semibold text-slate-900">Production Orders Queue</h2>
          <span className="text-[11px] text-slate-500">
            Click a row to inspect its assigned setup sheet
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-2.5">Order</th>
                <th className="px-3 py-2.5">Part &amp; Cell</th>
                <th className="px-3 py-2.5">Setup &amp; Rev</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-4 py-2.5 text-right">Gate Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {orders.map((order) => {
                const openAlert = openAlerts.find((a) => a.production_order_id === order.id);
                const selected =
                  Boolean(order.assigned_setup_doc_code) &&
                  activeDocCode === order.assigned_setup_doc_code;
                return (
                  <tr
                    key={order.id}
                    aria-selected={selected}
                    tabIndex={0}
                    onClick={() => {
                      if (order.assigned_setup_doc_code) {
                        onSelectDoc(order.assigned_setup_doc_code, false);
                      }
                    }}
                    onKeyDown={(e) => {
                      if ((e.key === "Enter" || e.key === " ") && order.assigned_setup_doc_code) {
                        e.preventDefault();
                        onSelectDoc(order.assigned_setup_doc_code, true);
                      }
                    }}
                    className={`t-focus cursor-pointer transition-colors ${
                      selected
                        ? "border-l-[3px] border-l-[var(--brand,#D97706)] bg-[var(--brand-soft,#FEF3C7)]/40"
                        : order.release_blocked
                        ? "border-l-[3px] border-l-transparent bg-rose-50/30 hover:bg-rose-50/60"
                        : "border-l-[3px] border-l-transparent hover:bg-slate-50"
                    }`}
                  >
                    <td className="whitespace-nowrap px-4 py-3">
                      <div className="font-mono-num font-semibold text-slate-900">
                        {order.order_number}
                      </div>
                      <div className="font-mono-num text-[11px] text-slate-500">
                        {order.quantity} pcs · {order.due_date}
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <div className="font-mono-num font-semibold text-slate-900">
                        Part #{order.part_number}
                      </div>
                      <div className="text-[11px] leading-snug text-slate-500">
                        {order.work_center} · {order.operator}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (order.assigned_setup_doc_code) {
                            onSelectDoc(order.assigned_setup_doc_code, true);
                          }
                        }}
                        className="t-focus block cursor-pointer font-mono-num font-semibold text-[var(--brand-text,#92400E)] hover:underline"
                      >
                        {order.assigned_setup_doc_code || "Unassigned"}
                      </button>
                      <div className="mt-1">
                        {order.revision_mismatch ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 font-mono-num text-[10px] font-semibold text-rose-800">
                            Rev {order.assigned_revision}
                            <ArrowRight className="h-2.5 w-2.5" />
                            Rev {order.current_part_revision}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-mono-num text-[10px] font-medium text-emerald-800">
                            <ShieldCheck className="h-3 w-3 text-emerald-600" />
                            Rev {order.assigned_revision} OK
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3">
                      <OrderStatusBadge status={order.status} />
                    </td>
                    <td
                      className="whitespace-nowrap px-4 py-3 text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-1.5">
                        {order.release_blocked && openAlert && (
                          <button
                            type="button"
                            onClick={() => setAckAlert(openAlert)}
                            className="t-press t-focus inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-800 hover:bg-rose-100"
                          >
                            <Unlock className="h-3 w-3" />
                            Sign off
                          </button>
                        )}
                        {order.status !== "RELEASED" && order.status !== "COMPLETED" && (
                          <button
                            type="button"
                            disabled={busyId === `release-${order.id}`}
                            onClick={() => handleAttemptRelease(order)}
                            className={`t-press t-focus inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${
                              order.release_blocked
                                ? "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                                : "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                            }`}
                          >
                            {order.release_blocked ? (
                              <>
                                <Lock className="h-3 w-3" />
                                Test lock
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
      </section>

      {/* Bottom Split: Part Masters + ECN Sign-Off Audit Trail */}
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-5 py-3">
            <h3 className="text-xs font-semibold text-slate-900">Part Revision Masters</h3>
          </div>
          <div className="divide-y divide-slate-200">
            {parts.map((p) => (
              <div
                key={p.part_number}
                className="flex items-center justify-between gap-3 px-5 py-3 text-xs hover:bg-slate-50/80"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono-num font-semibold text-slate-900">
                      Part #{p.part_number}
                    </span>
                    <span className="rounded-full border border-[var(--brand-border,#FDE68A)] bg-[var(--brand-soft,#FEF3C7)] px-2 py-0.5 font-mono-num text-[10px] font-semibold text-[var(--brand-text,#92400E)]">
                      Rev {p.current_revision}
                    </span>
                    {p.blocked_orders_count > 0 && (
                      <span className="rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 font-mono-num text-[10px] font-semibold text-rose-800">
                        {p.blocked_orders_count} hold
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 truncate text-slate-600">{p.part_name}</div>
                  <div className="font-mono-num text-[10px] text-slate-500">
                    {p.last_ecn} · {p.document_count} docs · {p.active_orders_count} orders
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => openBumpForPart(p)}
                  className="t-press t-focus shrink-0 cursor-pointer rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-[var(--brand-border,#FDE68A)] hover:bg-[var(--brand-soft,#FEF3C7)] hover:text-[var(--brand-text,#92400E)]"
                >
                  Bump rev
                </button>
              </div>
            ))}
          </div>
        </section>

        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
            <h3 className="text-xs font-semibold text-slate-900">ECN Alert &amp; Sign-Off Audit</h3>
            <span className="provenance">
              {openAlerts.length} OPEN · {acknowledgedAlerts.length} CLEARED
            </span>
          </div>
          <div className="saas-scroll max-h-[380px] divide-y divide-slate-200 overflow-y-auto">
            {alerts.length === 0 && (
              <div className="p-6 text-center text-xs text-slate-500">
                No revision mismatch alerts logged.
              </div>
            )}
            {alerts.map((a) => (
              <div key={a.id} className="space-y-1.5 px-5 py-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono-num font-semibold text-slate-900">
                      {a.order_number}
                    </span>
                    <span className="font-mono-num text-slate-500">#{a.part_number}</span>
                    <span
                      className={`rounded-full border px-2 py-0.5 font-mono-num text-[10px] font-semibold ${
                        a.status === "OPEN"
                          ? "border-rose-200 bg-rose-50 text-rose-800"
                          : "border-emerald-200 bg-emerald-50 text-emerald-800"
                      }`}
                    >
                      {a.status}
                    </span>
                  </div>
                  <span className="font-mono-num text-[10px] text-slate-500">{a.ecn_number}</span>
                </div>

                <div className="text-slate-600">
                  <span className="font-mono-num font-semibold text-rose-800">
                    Rev {a.old_revision}
                  </span>{" "}
                  ({a.outdated_doc_code}) →{" "}
                  <span className="font-mono-num font-semibold text-emerald-800">
                    Rev {a.new_revision}
                  </span>{" "}
                  {a.latest_doc_code ? `(${a.latest_doc_code})` : ""}
                </div>
                <p className="text-[11px] text-slate-500">{a.change_summary}</p>

                {a.status === "OPEN" ? (
                  <button
                    type="button"
                    onClick={() => setAckAlert(a)}
                    className="t-press t-focus inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-800 hover:bg-rose-100"
                  >
                    <Unlock className="h-3 w-3" />
                    Acknowledge &amp; clear hold
                  </button>
                ) : (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-2.5 py-1.5 text-[11px] text-emerald-900">
                    <strong>{a.acknowledged_by}</strong>: {a.acknowledgement_note}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Modal: ECN Revision Bump */}
      {bumpModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="t-backdrop-in fixed inset-0 bg-slate-900/35"
            onClick={() => setBumpModalOpen(false)}
            aria-hidden="true"
          />
          <div className="t-drawer-in relative z-10 w-full max-w-lg rounded-xl border border-slate-200 bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <div className="provenance">STAGED ENGINEERING CHANGE CONTROL</div>
                <h3 className="mt-0.5 font-display-serif text-xl font-normal text-slate-900">
                  Issue Revision Bump
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setBumpModalOpen(false)}
                className="t-press t-focus cursor-pointer rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCustomBump} className="mt-4 space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="micro-label block">Part Number</span>
                  <select
                    value={bumpPartNumber}
                    onChange={(e) => setBumpPartNumber(e.target.value)}
                    className="t-focus w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-900"
                  >
                    {parts.map((p) => (
                      <option key={p.part_number} value={p.part_number}>
                        {p.part_number} (Rev {p.current_revision})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="micro-label block">Target Revision</span>
                  <input
                    required
                    value={bumpNewRev}
                    onChange={(e) => setBumpNewRev(e.target.value.toUpperCase())}
                    className="t-focus w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 font-mono-num text-xs text-slate-900"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="micro-label block">ECN Number</span>
                  <input
                    required
                    value={bumpEcn}
                    onChange={(e) => setBumpEcn(e.target.value)}
                    className="t-focus w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 font-mono-num text-xs text-slate-900"
                  />
                </label>
                <label className="space-y-1">
                  <span className="micro-label block">Authorizing Engineer</span>
                  <input
                    required
                    value={bumpBy}
                    onChange={(e) => setBumpBy(e.target.value)}
                    className="t-focus w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-900"
                  />
                </label>
              </div>

              <label className="block space-y-1">
                <span className="micro-label block">Change Summary</span>
                <textarea
                  required
                  rows={3}
                  value={bumpSummary}
                  onChange={(e) => setBumpSummary(e.target.value)}
                  className="t-focus w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-900"
                />
              </label>

              <div className="flex justify-end gap-2 border-t border-slate-200 pt-3">
                <button
                  type="button"
                  onClick={() => setBumpModalOpen(false)}
                  className="t-press t-focus cursor-pointer rounded-lg border border-slate-200 px-3.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busyId === "custom-bump"}
                  className="t-press t-focus cursor-pointer rounded-lg bg-[var(--brand,#D97706)] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[var(--brand-hover,#B45309)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {busyId === "custom-bump"
                    ? "Sweeping orders..."
                    : "Apply ECN & lock mismatched orders"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Staged Human-in-the-Loop Sign-Off */}
      {ackAlert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="t-backdrop-in fixed inset-0 bg-slate-900/35"
            onClick={() => setAckAlert(null)}
            aria-hidden="true"
          />
          <div className="t-drawer-in relative z-10 w-full max-w-lg rounded-xl border border-slate-200 bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <div className="provenance text-rose-700">STAGED REVISION SIGN-OFF</div>
                <h3 className="mt-0.5 font-display-serif text-xl font-normal text-slate-900">
                  {ackAlert.order_number} · Part #{ackAlert.part_number}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setAckAlert(null)}
                className="t-press t-focus cursor-pointer rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                aria-label="Close sign-off dialog"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-900">
              Active order references <strong>Rev {ackAlert.old_revision}</strong> (
              {ackAlert.outdated_doc_code}) while engineering is at{" "}
              <strong>Rev {ackAlert.new_revision}</strong> ({ackAlert.ecn_number}).{" "}
              {ackAlert.change_summary}
            </div>

            <form onSubmit={handleAcknowledgeSubmit} className="mt-4 space-y-3.5 text-xs">
              <label className="block space-y-1">
                <span className="micro-label block">Disposition Action</span>
                <select
                  value={ackAction}
                  onChange={(e) => setAckAction(e.target.value as ResolutionAction)}
                  className="t-focus w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-900"
                >
                  <option value="update_to_latest_setup_sheet">
                    Update order to Rev {ackAlert.new_revision} setup sheet (
                    {ackAlert.latest_doc_code || `Rev ${ackAlert.new_revision}`})
                  </option>
                  <option value="run_under_deviation_ecn">
                    Authorize ECN deviation (finish current lot on Rev {ackAlert.old_revision})
                  </option>
                </select>
              </label>

              <label className="block space-y-1">
                <span className="micro-label block">Signed Off By</span>
                <input
                  required
                  value={ackBy}
                  onChange={(e) => setAckBy(e.target.value)}
                  className="t-focus w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-900"
                />
              </label>

              <label className="block space-y-1">
                <span className="micro-label block">Verification Note</span>
                <textarea
                  required
                  rows={3}
                  value={ackNote}
                  onChange={(e) => setAckNote(e.target.value)}
                  className="t-focus w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-900"
                />
              </label>

              <div className="flex justify-end gap-2 border-t border-slate-200 pt-3">
                <button
                  type="button"
                  onClick={() => setAckAlert(null)}
                  className="t-press t-focus cursor-pointer rounded-lg border border-slate-200 px-3.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busyId === `ack-${ackAlert.id}`}
                  className="t-press t-focus cursor-pointer rounded-lg bg-[var(--brand,#D97706)] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[var(--brand-hover,#B45309)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {busyId === `ack-${ackAlert.id}`
                    ? "Recording sign-off..."
                    : "Confirm sign-off & unlock"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
