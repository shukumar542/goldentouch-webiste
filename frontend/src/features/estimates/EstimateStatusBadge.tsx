import type { EstimateStatus } from "@/types/estimate"

export function EstimateStatusBadge({ status }: { status: EstimateStatus }) {
  const tone =
    status === "Paid in Full"
      ? "paid"
      : status === "Partially Paid"
        ? "partial"
        : status === "Draft"
          ? "draft"
          : status === "Pending Payment"
            ? "pending"
            : "sent"
  return <span className={`status-badge ${tone}`}>{status}</span>
}
