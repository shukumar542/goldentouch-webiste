import { useState } from "react"
import { Mail, X } from "lucide-react"

/**
 * Email form for the dry log report. Sending needs the backend, so for now it
 * only explains that and offers the PDF to attach manually.
 */
export function EmailReportDialog({
  defaultTo,
  subject: defaultSubject,
  onDownloadPdf,
  onClose,
  notify,
}: {
  defaultTo: string
  subject: string
  onDownloadPdf: () => void
  onClose: () => void
  notify: (message: string) => void
}) {
  const [to, setTo] = useState(defaultTo)
  const [subject, setSubject] = useState(defaultSubject)
  const [message, setMessage] = useState(
    "Hello,\n\nPlease find attached the daily drying logs for this claim.\n\nRegards,\nGolden Touch Restoration",
  )
  return (
    <div className="modal-layer dl-top-layer">
      <button className="modal-scrim" aria-label="Close email dialog" onClick={onClose} />
      <div className="modal send-modal">
        <div className="modal-head">
          <div>
            <span className="eyebrow">Email report</span>
            <h2>Email dry log report</h2>
            <p>The PDF report is attached automatically once email sending is connected.</p>
          </div>
          <button className="icon-button" aria-label="Close" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <div className="modal-body dl-email-body">
          <div className="prototype-notice">
            Email sending will work after the backend is connected. For now, download the PDF and
            attach it to an email yourself.
          </div>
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
              Download PDF to attach
            </button>
            <button
              className="button primary"
              onClick={() => {
                notify("Not sent: email sending needs the backend. Download the PDF to send it manually.")
                onClose()
              }}
            >
              <Mail size={15} /> Send email
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
