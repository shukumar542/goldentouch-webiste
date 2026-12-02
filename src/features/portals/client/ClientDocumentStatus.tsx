import type { DocumentStatus } from "@/types/document"

export function ClientDocumentStatus({ status }: { status: DocumentStatus }) {
  const tone =
    status === "Signed & Completed"
      ? "paid"
      : status === "Viewed"
        ? "sent"
        : status === "Sent"
          ? "pending"
          : "draft"
  return <span className={`status-badge ${tone}`}>{status}</span>
}
