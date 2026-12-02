import { useState } from "react"
import { Send, X } from "lucide-react"
import { InfoRows } from "@/components/ui/InfoRows"
import { getTierTotals } from "@/lib/subcontractorPayments"
import { formatCurrency } from "@/lib/format"
import type { Job } from "@/types/job"
import type { Subcontractor } from "@/types/subcontractor"

export function PartnerJobDrawer({
  job,
  subcontractor,
  onClose,
  notify,
}: {
  job: Job
  subcontractor: Subcontractor
  onClose: () => void
  notify: (message: string) => void
}) {
  const [note, setNote] = useState("")
  const amounts = getTierTotals(subcontractor)
  return (
    <div className="portal-drawer-layer">
      <button
        className="drawer-scrim"
        aria-label="Close job"
        onClick={onClose}
      />
      <aside className="portal-drawer">
        <div className="portal-drawer-head">
          <div>
            <span>{job.id}</span>
            <h2>{job.client}</h2>
            <p>{job.address}</p>
          </div>
          <button onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <div className="portal-drawer-body">
          <InfoRows
            rows={[
              ["Work details", job.description],
              ["Schedule", job.scheduled],
              ["Agreed contract", formatCurrency(subcontractor.contractTotal)],
              ["Paid to date", formatCurrency(amounts.paid)],
              [
                "Remaining balance",
                formatCurrency(subcontractor.contractTotal - amounts.paid),
              ],
            ]}
          />
          <div className="field-note">
            <h3>Work progress</h3>
            <p>Share an update with the Golden Touch project team.</p>
            <textarea
              rows={5}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Describe completed work, blockers, or material status…"
            />
            <button
              className="button primary"
              disabled={!note}
              onClick={() => {
                notify(
                  "Subcontractor progress update added to the job activity",
                )
                onClose()
              }}
            >
              <Send size={15} /> Submit Update
            </button>
          </div>
        </div>
      </aside>
    </div>
  )
}
