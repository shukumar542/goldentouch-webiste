import { Pencil, X } from "lucide-react"
import { BrandLogo } from "@/components/ui/BrandLogo"
import { formatCurrency } from "@/lib/format"
import type { Estimate } from "@/types/estimate"

export function EstimatePreview({
  estimate,
  onClose,
  onEdit,
}: {
  estimate: Estimate
  onClose: () => void
  onEdit: () => void
}) {
  return (
    <div className="drawer-layer">
      <button
        className="drawer-scrim"
        aria-label="Close estimate preview"
        onClick={onClose}
      />
      <aside className="drawer preview-drawer">
        <div className="drawer-head">
          <div>
            <span className="job-number">PDF PREVIEW · {estimate.id}</span>
            <h2>Restoration estimate</h2>
            <p>
              {estimate.client} · {estimate.jobId}
            </p>
          </div>
          <button className="icon-button" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <div className="drawer-content preview-surface">
          <div className="paper-preview">
            <div className="paper-brand-row">
              <BrandLogo className="brand-logo-paper" />
              <div className="paper-brand">
                <strong>Golden Touch</strong>
                <span>Restoration Specialist</span>
              </div>
            </div>
            <div className="paper-title">
              <span>ESTIMATE</span>
              <strong>{estimate.id}</strong>
            </div>
            <div className="paper-meta">
              <div>
                <span>Prepared for</span>
                <strong>{estimate.client}</strong>
                <p>Linked job {estimate.jobId}</p>
              </div>
              <div>
                <span>Estimate date</span>
                <strong>{estimate.date}</strong>
                <p>Status: {estimate.status}</p>
              </div>
            </div>
            <div className="paper-scope">
              <span>Scope of work</span>
              <p>{estimate.scope}</p>
            </div>
            <div className="paper-total">
              <span>Total estimate</span>
              <strong>{formatCurrency(estimate.amount)}</strong>
            </div>
            <p className="paper-note">
              Prototype preview only. No PDF file has been generated or
              delivered externally.
            </p>
          </div>
        </div>
        <div className="drawer-footer">
          <button className="button secondary" onClick={onClose}>
            Close
          </button>
          <button className="button primary" onClick={onEdit}>
            <Pencil size={15} /> Edit estimate
          </button>
        </div>
      </aside>
    </div>
  )
}
