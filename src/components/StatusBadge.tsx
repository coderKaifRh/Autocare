import React from "react";

const STATUS_STYLES: Record<string, { label: string; classes: string }> = {
  CHECKED_IN: {
    label: "Checked In",
    classes: "bg-slate-100 text-slate-700 border-slate-200",
  },
  DIAGNOSING: {
    label: "Diagnosing",
    classes: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  AWAITING_APPROVAL: {
    label: "Awaiting Approval",
    classes: "bg-amber-50 text-amber-700 border-amber-200",
  },
  IN_PROGRESS: {
    label: "In Progress",
    classes: "bg-blue-50 text-blue-700 border-blue-200",
  },
  READY: {
    label: "Ready for Pickup",
    classes: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  COMPLETED: {
    label: "Completed",
    classes: "bg-teal-50 text-teal-800 border-teal-200",
  },
  CANCELLED: {
    label: "Cancelled",
    classes: "bg-rose-50 text-rose-700 border-rose-200",
  },
};

export function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_STYLES[status] || {
    label: status,
    classes: "bg-slate-100 text-slate-700 border-slate-200",
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${cfg.classes}`}
    >
      {cfg.label}
    </span>
  );
}

export function PaymentBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    PAID: "bg-emerald-50 text-emerald-700 border-emerald-200",
    PARTIAL: "bg-amber-50 text-amber-700 border-amber-200",
    UNPAID: "bg-rose-50 text-rose-700 border-rose-200",
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${
        map[status] || "bg-slate-100 text-slate-700 border-slate-200"
      }`}
    >
      {status}
    </span>
  );
}
