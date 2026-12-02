import { Send, X } from "lucide-react"
import { formatCurrency } from "@/lib/format"
import type { Estimate } from "@/types/estimate"

export function SendEstimateModal({
  estimate,
  onClose,
  onSend,
}: {
  estimate: Estimate
  onClose: () => void
  onSend: () => void
}) {
  return (
    <div className="modal-layer">
      <button
        className="modal-scrim"
        aria-label="Close send dialog"
        onClick={onClose}
      />
      <div className="modal send-modal">
        <div className="modal-head">
          <div>
            <span className="eyebrow">Simulated email workflow</span>
            <h2>Send estimate</h2>
            <p>
              {estimate.id} · {formatCurrency(estimate.amount)}
            </p>
          </div>
          <button className="icon-button" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <div className="modal-body">
          <div className="prototype-notice">
            This prototype updates status and activity only. It does not send an
            external email or generate a real PDF.
          </div>
          <div className="form-grid">
            <label className="span-2">
              Recipient
              <input defaultValue={estimate.recipient} />
            </label>
            <label className="span-2">
              Subject
              <input
                defaultValue={`Golden Touch Restoration Estimate ${estimate.id}`}
              />
            </label>
            <label className="span-2">
              Message
              <textarea
                rows={6}
                defaultValue={`Hello,\n\nPlease review the attached estimate for ${estimate.client}'s restoration project.\n\nGolden Touch Restoration Specialist`}
              />
            </label>
          </div>
        </div>
        <div className="modal-footer">
          <button className="button secondary" onClick={onClose}>
            Cancel
          </button>
          <span />
          <button className="button primary" onClick={onSend}>
            <Send size={15} /> Simulate Send
          </button>
        </div>
      </div>
    </div>
  )
}
