import type { DocType, OrderStatus } from "../types";

export function DocTypeBadge({ type }: { type: DocType }) {
  switch (type) {
    case "setup_sheet":
      return (
        <span className="inline-flex items-center rounded-full border border-brand-border bg-brand-soft px-2 py-0.5 text-[11px] font-medium text-brand-text">
          Setup Sheet
        </span>
      );
    case "traveler":
      return (
        <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-800">
          Traveler
        </span>
      );
    case "shift_log":
      return (
        <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">
          Shift Log
        </span>
      );
  }
}

export function RevisionStatusBadge({
  revision,
  isSuperseded,
}: {
  revision: string;
  isSuperseded: boolean;
}) {
  if (isSuperseded) {
    return (
      <span className="inline-flex items-center rounded-full border border-red-200 bg-red-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-red-800">
        Rev {revision} · Superseded
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-800">
      Rev {revision} · Current
    </span>
  );
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  switch (status) {
    case "BLOCKED_REV_MISMATCH":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-[11px] font-semibold text-red-800">
          <span className="h-1.5 w-1.5 rounded-full bg-red-600" />
          Hold · Rev Mismatch
        </span>
      );
    case "RELEASED":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
          Released
        </span>
      );
    case "IN_PROGRESS":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-800">
          <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
          In Progress
        </span>
      );
    case "READY":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-subtle px-2.5 py-0.5 text-[11px] font-medium text-secondary">
          Ready
        </span>
      );
    case "COMPLETED":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-subtle px-2.5 py-0.5 text-[11px] font-medium text-muted">
          Completed
        </span>
      );
  }
}
