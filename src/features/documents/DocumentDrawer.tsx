import { PenLine, Send, X } from "lucide-react"
import { BrandLogo } from "@/components/ui/BrandLogo"
import { DocumentStatusBadge } from "@/features/documents/DocumentStatusBadge"
import type { VaultDocument } from "@/types/document"

export function DocumentDrawer({
  document,
  onClose,
  onSend,
  onSign,
}: {
  document: VaultDocument
  onClose: () => void
  onSend: () => void
  onSign: () => void
}) {
  return (
    <div className="drawer-layer">
      <button
        className="drawer-scrim"
        aria-label="Close document"
        onClick={onClose}
      />
      <aside className="drawer">
        <div className="drawer-head">
          <div>
            <span className="job-number">{document.id}</span>
            <h2>{document.name}</h2>
            <p>
              {document.client} · {document.jobId}
            </p>
          </div>
          <button className="icon-button" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <div className="document-status-strip">
          <DocumentStatusBadge status={document.status} />
          <span>Created {document.created}</span>
          <span>{document.sent ? `Sent ${document.sent}` : "Not sent"}</span>
        </div>
        <div className="drawer-content preview-surface">
          <div className="paper-preview document-paper">
            <div className="paper-brand-row">
              <BrandLogo className="brand-logo-paper" />
              <div className="paper-brand">
                <strong>Golden Touch</strong>
                <span>Restoration Specialist</span>
              </div>
            </div>
            <h3>{document.template}</h3>
            <p>{document.content}</p>
            <div className="signature-line">
              <span>Client signature</span>
              <strong>
                {document.status.includes("Signed")
                  ? document.client
                  : "Pending signature"}
              </strong>
            </div>
            <small>
              Prototype document record — not a legally compliant electronic
              signature instrument.
            </small>
          </div>
        </div>
        <div className="drawer-footer">
          <button className="button secondary" onClick={onClose}>
            Close
          </button>
          {document.status === "Draft" && (
            <button className="button primary" onClick={onSend}>
              <Send size={15} /> Send for E-Sign
            </button>
          )}
          {document.status !== "Signed & Completed" && (
            <button className="button primary" onClick={onSign}>
              <PenLine size={15} /> Open Signing Link
            </button>
          )}
        </div>
      </aside>
    </div>
  )
}
