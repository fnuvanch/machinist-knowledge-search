import type { DocType, OrderStatus } from "../types";

export function DocTypeBadge({ type }: { type: DocType }) {
  switch (type) {
    case "setup_sheet":
      return (
        <span className="inline-flex items-center rounded-pill bg-accent-soft px-2.5 py-0.5 text-[11px] font-semibold text-accent-ink">
          Setup Sheet
        </span>
      );
    case "traveler":
      return (
        <span className="inline-flex items-center rounded-pill bg-info-soft px-2.5 py-0.5 text-[11px] font-semibold text-info">
          Shop Traveler
        </span>
      );
    case "shift_log":
      return (
        <span className="inline-flex items-center rounded-pill bg-warn-soft px-2.5 py-0.5 text-[11px] font-semibold text-warn">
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
      <span className="inline-flex items-center gap-1 rounded-pill bg-bad-soft px-2.5 py-0.5 font-mono text-[11px] font-semibold text-bad">
        Rev {revision} · Superseded
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-pill bg-good-soft px-2.5 py-0.5 font-mono text-[11px] font-semibold text-good">
      Rev {revision} · Current
    </span>
  );
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  switch (status) {
    case "BLOCKED_REV_MISMATCH":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-pill bg-bad-soft px-2.5 py-0.5 text-[11px] font-semibold text-bad">
          <span className="h-1.5 w-1.5 rounded-full bg-bad" />
          BLOCKED · REV MISMATCH
        </span>
      );
    case "RELEASED":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-pill bg-good-soft px-2.5 py-0.5 text-[11px] font-semibold text-good">
          <span className="h-1.5 w-1.5 rounded-full bg-good" />
          RELEASED
        </span>
      );
    case "IN_PROGRESS":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-pill bg-info-soft px-2.5 py-0.5 text-[11px] font-semibold text-info">
          <span className="h-1.5 w-1.5 rounded-full bg-info" />
          IN PROGRESS
        </span>
      );
    case "READY":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-pill bg-raised px-2.5 py-0.5 text-[11px] font-semibold text-secondary ring-1 ring-line">
          READY
        </span>
      );
    case "COMPLETED":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-pill bg-raised px-2.5 py-0.5 text-[11px] font-semibold text-muted">
          COMPLETED
        </span>
      );
  }
}
