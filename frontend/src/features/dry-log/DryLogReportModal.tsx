import { useState } from "react"
import { createPortal } from "react-dom"
import { ArrowLeft, FileDown, FileText, Mail, Printer } from "lucide-react"
import { DryLogReport } from "@/features/dry-log/DryLogReport"
import { EmailReportDialog } from "@/features/dry-log/EmailReportDialog"
import type { EmailResult } from "@/api/useCrmData"
import { buildDryLogPdf, exportDryLogDocx, exportDryLogPdf } from "@/lib/dryLogExport"
import type { ReportModel } from "@/lib/dryLogReport"

/** Full-screen report preview with Export PDF / Word, Print and Email. */
export function DryLogReportModal({
  report,
  caption,
  emailTo,
  emailEnabled,
  onEmail,
  onClose,
  notify,
}: {
  report: ReportModel
  /** e.g. "Current version" or "Version saved Dec 18, 2:30 PM". */
  caption: string
  emailTo: string
  emailEnabled: boolean
  /** Sends the report PDF by email from the server. */
  onEmail: (
    mail: { to: string; subject: string; message: string },
    pdf: Blob,
    fileName: string,
  ) => Promise<EmailResult | null>
  onClose: () => void
  notify: (message: string) => void
}) {
  const [busy, setBusy] = useState("")
  const [emailOpen, setEmailOpen] = useState(false)

  const run = async (kind: string, task: () => Promise<void>) => {
    setBusy(kind)
    try {
      await task()
      notify(`${kind} downloaded`)
    } catch {
      notify(`Could not create the ${kind}. Please try again.`)
    } finally {
      setBusy("")
    }
  }
  const pdf = () => run("PDF", () => exportDryLogPdf(report))

  // Rendered at <body> level so printing can hide the app (#root) and print only the report.
  return createPortal(
    <div className="dl-report-layer">
      <div className="dl-report-toolbar">
        <button className="button quiet" onClick={onClose}>
          <ArrowLeft size={16} /> Back to dry log
        </button>
        <span className="dl-report-caption">{caption}</span>
        <div className="dl-report-actions">
          <button className="button secondary" disabled={Boolean(busy)} onClick={pdf}>
            <FileDown size={15} /> {busy === "PDF" ? "Creating…" : "Export to PDF"}
          </button>
          <button
            className="button secondary"
            disabled={Boolean(busy)}
            onClick={() => run("Word file", () => exportDryLogDocx(report))}
          >
            <FileText size={15} /> {busy === "Word file" ? "Creating…" : "Export to Word"}
          </button>
          <button className="button secondary" onClick={() => window.print()}>
            <Printer size={15} /> Print Report
          </button>
          <button className="button primary" onClick={() => setEmailOpen(true)}>
            <Mail size={15} /> Email Report
          </button>
        </div>
      </div>
      <div className="dl-report-page dry-report-print">
        <DryLogReport report={report} />
      </div>
      {emailOpen && (
        <EmailReportDialog
          defaultTo={emailTo}
          subject={`Daily Drying Logs — ${report.details[0][1]} — Claim ${report.details[1][1]}`}
          emailEnabled={emailEnabled}
          onDownloadPdf={pdf}
          onSend={async (mail) => {
            let file: Blob
            try {
              file = await buildDryLogPdf(report)
            } catch {
              notify("Could not create the PDF. Please try again.")
              return false
            }
            const result = await onEmail(mail, file, `${report.fileBase}.pdf`)
            if (result === "sent") notify(`Dry log report emailed to ${mail.to}`)
            else if (result === "failed") notify("The email could not be delivered. Please try again.")
            else if (result) notify("Email is not set up on the server.")
            return result === "sent"
          }}
          onClose={() => setEmailOpen(false)}
        />
      )}
    </div>,
    document.body,
  )
}
