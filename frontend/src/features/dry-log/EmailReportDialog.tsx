import { useState } from "react"
import { Mail, X } from "lucide-react"

type ReportMail = { to: string; subject: string; message: string }

/**
 * Email form for the dry log report. When email is set up on the server the
 * PDF is attached and sent; otherwise it explains that and offers the PDF.
 */
export function EmailReportDialog({
  defaultTo,
  subject: defaultSubject,
  emailEnabled,
  onDownloadPdf,
  onSend,
  onClose,
}: {
  defaultTo: string
  subject: string
  emailEnabled: boolean
  onDownloadPdf: () => void
  /** Resolves to true when the email went out (the dialog then closes). */
  onSend: (mail: ReportMail) => Promise<boolean>
  onClose: () => void
}) {
  const [to, setTo] = useState(defaultTo)
  const [subject, setSubject] = useState(defaultSubject)
  const [message, setMessage] = useState(
    "Hello,\n\nPlease find attached the daily drying logs for this claim.\n\nRegards,\nGolden Touch Restoration",
  )
  const [error, setError] = useState("")
  const [sending, setSending] = useState(false)
  const send = async () => {
    if (!/^\S+@\S+\.\S+$/.test(to.trim())) return setError("Enter the recipient's email address.")
    setError("")
    setSending(true)
    const sent = await onSend({ to: to.trim(), subject, message })
    setSending(false)
    if (sent) onClose()
  }
  return (
    <div className="modal-layer dl-top-layer">
      <button className="modal-scrim" aria-label="Close email dialog" onClick={onClose} />
      <div className="modal send-modal">
        <div className="modal-head">
          <div>
            <span className="eyebrow">Email report</span>
            <h2>Email dry log report</h2>
            <p>The PDF report is attached to the email.</p>
          </div>
          <button className="icon-button" aria-label="Close" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <div className="modal-body dl-email-body">
          {!emailEnabled && (
            <div className="prototype-notice">
              Email is not set up on the server yet. Download the PDF and attach it to an email
              yourself.
            </div>
          )}
          {error && <div className="form-alert">{error}</div>}
          <label className="dl-field">
            <span>To</span>
            <input type="email" value={to} onChange={(event) => setTo(event.target.value)} />
          </label>
          <label className="dl-field">
            <span>Subject</span>
            <input value={subject} onChange={(event) => setSubject(event.target.value)} />
          </label>
          <label className="dl-field">
            <span>Message</span>
            <textarea rows={5} value={message} onChange={(event) => setMessage(event.target.value)} />
          </label>
          <div className="dl-email-actions">
            <button className="button secondary" onClick={onDownloadPdf}>
              Download PDF
            </button>
            <button
              className="button primary"
              disabled={!emailEnabled || sending}
              onClick={send}
            >
              <Mail size={15} /> {sending ? "Sending…" : "Send email"}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
