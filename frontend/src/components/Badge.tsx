import type { DocType, OrderStatus } from "../types";

export function DocTypeBadge({ type }: { type: DocType }) {
  switch (type) {
    case "setup_sheet":
      return (
        <span className="inline-flex items-center rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-800">
          Setup Sheet
        </span>
      );
    case "traveler":
      return (
        <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
          Shop Traveler
        </span>
      );
    case "shift_log":
      return (
        <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
          Shift Log
        </span>
      );
  }
}

export function DocTypeShortTag({ type, revision }: { type: DocType; revision: string }) {
  const label =
    type === "setup_sheet"
      ? `SOP REV ${revision}`
      : type === "traveler"
      ? `TRAVELER REV ${revision}`
      : `SHIFT LOG · REV ${revision}`;
  return <span className="provenance">{label}</span>;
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
      <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 font-mono-num text-[11px] font-semibold text-rose-800">
        Rev {revision} · Superseded
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono-num text-[11px] font-semibold text-emerald-800">
      Rev {revision} · Current
    </span>
  );
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  switch (status) {
    case "BLOCKED_REV_MISMATCH":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-800">
          <span className="pulse-dot-stop h-1.5 w-1.5 rounded-full bg-rose-600" />
          Hold · Rev mismatch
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
        <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-800">
          <span className="h-1.5 w-1.5 rounded-full bg-indigo-600" />
          In progress
        </span>
      );
    case "READY":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
          Ready
        </span>
      );
    case "COMPLETED":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-500">
          Completed
        </span>
      );
  }
}

export function ConfidencePill({
  percent,
  flagged = false,
  animatePop = false,
}: {
  percent: number;
  flagged?: boolean;
  animatePop?: boolean;
}) {
  const tone =
    flagged || percent < 82
      ? "border-amber-200 bg-amber-50 text-amber-800"
      : "border-emerald-200 bg-emerald-50 text-emerald-800";

  return (
    <span
      key={animatePop ? `${percent}-${flagged}` : undefined}
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono-num text-[11px] font-semibold ${tone} ${
        animatePop ? "t-score-pop" : ""
      }`}
    >
      {percent}% grounding{flagged || percent < 82 ? " · review" : ""}
    </span>
  );
}
