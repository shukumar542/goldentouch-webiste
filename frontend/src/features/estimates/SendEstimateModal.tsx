import { useState } from "react"
import { Send, X } from "lucide-react"
import { formatCurrency } from "@/lib/format"
import type { Estimate } from "@/types/estimate"

type Mail = { recipient: string; subject: string; message: string }

export function SendEstimateModal({
  estimate,
  defaultRecipient,
  emailEnabled,
  onClose,
  onSend,
}: {
  estimate: Estimate
  defaultRecipient: string
  /** Whether the server can actually send email. */
  emailEnabled: boolean
  onClose: () => void
  onSend: (mail: Mail) => Promise<void>
}) {
  const [mail, setMail] = useState<Mail>({
    recipient: defaultRecipient,
    subject: `Golden Touch Restoration Estimate ${estimate.id}`,
    message: `Hello,\n\nPlease review the estimate for ${estimate.client}'s restoration project below.`,
  })
  const [error, setError] = useState("")
  const [sending, setSending] = useState(false)
  const send = async () => {
    if (!/^\S+@\S+\.\S+$/.test(mail.recipient.trim()))
      return setError("Enter the recipient's email address.")
    setError("")
    setSending(true)
    await onSend({ ...mail, recipient: mail.recipient.trim() })
    setSending(false)
  }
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
            <span className="eyebrow">Estimate delivery</span>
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
            {emailEnabled
              ? "The email includes your message, the scope, line items and total. The status changes to Sent and is recorded in the job's activity."
              : "Email is not set up on the server yet: the estimate is marked as sent and recorded in the job's activity. Download the PDF from the estimate preview and email it yourself."}
          </div>
          {error && <div className="form-alert">{error}</div>}
          <div className="form-grid">
            <label className="span-2">
              Recipient email *
              <input
                type="email"
                value={mail.recipient}
                onChange={(event) => setMail({ ...mail, recipient: event.target.value })}
                placeholder="adjuster@insurer.com"
              />
            </label>
            <label className="span-2">
              Subject
              <input
                value={mail.subject}
                onChange={(event) => setMail({ ...mail, subject: event.target.value })}
              />
            </label>
            <label className="span-2">
              Message
              <textarea
                rows={6}
                value={mail.message}
                onChange={(event) => setMail({ ...mail, message: event.target.value })}
              />
            </label>
          </div>
        </div>
        <div className="modal-footer">
          <button className="button secondary" onClick={onClose}>
            Cancel
          </button>
          <span />
          <button className="button primary" onClick={send} disabled={sending}>
            <Send size={15} />{" "}
            {sending ? "Sending…" : emailEnabled ? "Send email" : "Mark as Sent"}
          </button>
        </div>
      </div>
    </div>
  )
}
