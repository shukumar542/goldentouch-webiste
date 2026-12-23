import { useState } from "react"
import { Download, Pencil, X } from "lucide-react"
import { BrandLogo } from "@/components/ui/BrandLogo"
import { downloadEstimatePdf } from "@/lib/estimatePdf"
import { formatCurrency, formatCurrencyPrecise } from "@/lib/format"
import type { Estimate } from "@/types/estimate"
import type { Job } from "@/types/job"

export function EstimatePreview({
  estimate,
  job,
  onClose,
  onEdit,
  notify,
}: {
  estimate: Estimate
  job?: Job
  onClose: () => void
  onEdit: () => void
  notify?: (message: string) => void
}) {
  const [downloading, setDownloading] = useState(false)
  const download = async () => {
    setDownloading(true)
    try {
      await downloadEstimatePdf(estimate, job)
    } catch {
      notify?.("The PDF could not be created. Please try again.")
    } finally {
      setDownloading(false)
    }
  }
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
                {job?.address && <p>{job.address}</p>}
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
            {(estimate.lineItems?.length ?? 0) > 0 && (
              <table className="paper-items">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Qty</th>
                    <th>Unit price</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {estimate.lineItems!.map((item, index) => (
                    <tr key={index}>
                      <td>{item.description}</td>
                      <td>
                        {item.quantity} {item.unit}
                      </td>
                      <td>{formatCurrencyPrecise(item.unitPrice)}</td>
                      <td>{formatCurrencyPrecise(item.quantity * item.unitPrice)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <div className="paper-total">
              <span>Total estimate</span>
              <strong>{formatCurrency(estimate.amount)}</strong>
            </div>
          </div>
        </div>
        <div className="drawer-footer">
          <button className="button secondary" onClick={onClose}>
            Close
          </button>
          <button
            className="button secondary"
            onClick={download}
            disabled={downloading}
          >
            <Download size={15} /> {downloading ? "Preparing…" : "Download PDF"}
          </button>
          <button className="button primary" onClick={onEdit}>
            <Pencil size={15} /> Edit estimate
          </button>
        </div>
      </aside>
    </div>
  )
}
