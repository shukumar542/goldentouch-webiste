import { Printer, ShieldCheck, X } from "lucide-react"
import { BrandLogo } from "@/components/ui/BrandLogo"
import { longDate, today } from "@/lib/calendarDates"
import { formatCurrency } from "@/lib/format"
import type { Job } from "@/types/job"

export function ReportPreview({
  jobs,
  onClose,
}: {
  jobs: Job[]
  onClose: () => void
}) {
  const estimate = jobs.reduce((sum, job) => sum + job.estimate, 0)
  const paid = jobs.reduce((sum, job) => sum + job.paid, 0)
  const subBalance = jobs.reduce((sum, job) => sum + job.subOutstanding, 0)
  return (
    <div className="report-layer">
      <button
        className="report-scrim"
        aria-label="Close report"
        onClick={onClose}
      />
      <div className="report-shell">
        <div className="report-toolbar">
          <div>
            <strong>PDF Summary Preview</strong>
            <span>{jobs.length} filtered jobs</span>
          </div>
          <button className="button secondary" onClick={() => window.print()}>
            <Printer size={15} /> Print / Save PDF
          </button>
          <button className="icon-button" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <div className="management-report">
          <header>
            <div className="report-brand">
              <BrandLogo className="brand-logo-paper" />
              <div>
                <strong>Golden Touch</strong>
                <span>Restoration Specialist</span>
              </div>
            </div>
            <div>
              <h1>Management Job Summary</h1>
              <p>Prepared {longDate(today())} · Filtered operational report</p>
            </div>
          </header>
          <div className="report-totals">
            <div>
              <span>Jobs included</span>
              <strong>{jobs.length}</strong>
            </div>
            <div>
              <span>Estimate value</span>
              <strong>{formatCurrency(estimate)}</strong>
            </div>
            <div>
              <span>Collected</span>
              <strong>{formatCurrency(paid)}</strong>
            </div>
            <div>
              <span>Subcontractor balance</span>
              <strong>{formatCurrency(subBalance)}</strong>
            </div>
          </div>
          <table>
            <thead>
              <tr>
                <th>Job</th>
                <th>Client / property</th>
                <th>Stage</th>
                <th>Estimate</th>
                <th>Paid</th>
                <th>Subcontractor</th>
              </tr>
            </thead>
            <tbody>
              {jobs.map((job) => (
                <tr key={job.id}>
                  <td>{job.id}</td>
                  <td>
                    <strong>{job.client}</strong>
                    <small>{job.address}</small>
                  </td>
                  <td>{job.stage}</td>
                  <td>{formatCurrency(job.estimate)}</td>
                  <td>{formatCurrency(job.paid)}</td>
                  <td>
                    <strong>{job.subcontractor}</strong>
                    <small>
                      {formatCurrency(job.subOutstanding)} remaining
                    </small>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <footer>
            <ShieldCheck size={14} />
            Report of the jobs currently shown on the dashboard (filters applied).
          </footer>
        </div>
      </div>
    </div>
  )
}
