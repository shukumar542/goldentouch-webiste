import { useState } from "react"
import { Mail, Phone, ShieldCheck } from "lucide-react"
import { ModuleHeader } from "@/components/ui/ModuleHeader"
import { SubcontractorDrawer } from "@/features/subcontractors/SubcontractorDrawer"
import { getTierTotals } from "@/lib/subcontractorPayments"
import { formatCurrency } from "@/lib/format"
import type { Job } from "@/types/job"
import type { Subcontractor } from "@/types/subcontractor"

export function SubcontractorsModule({
  subcontractors,
  jobs,
  query,
  onSave,
}: {
  subcontractors: Subcontractor[]
  jobs: Job[]
  query: string
  onSave: (subcontractor: Subcontractor) => void
}) {
  const [selected, setSelected] = useState<Subcontractor | null>(null)
  const filtered = subcontractors.filter((sub) =>
    [sub.name, sub.trade, sub.phone, sub.email].some((value) =>
      value.toLowerCase().includes(query.toLowerCase()),
    ),
  )
  const totalFees = subcontractors.reduce(
    (sum, sub) => sum + sub.contractTotal,
    0,
  )
  const paid = subcontractors.reduce(
    (sum, sub) => sum + getTierTotals(sub).paid,
    0,
  )
  return (
    <>
      <ModuleHeader
        eyebrow="Trade partner network"
        title="Subcontractors"
        description="Track assigned work, three-tier contracts, payment progress, and remaining balances."
        action={() => setSelected(subcontractors[0])}
        actionLabel="Manage Payments"
      />
      <div className="finance-summary">
        <div>
          <span>Active subcontractors</span>
          <strong>
            {subcontractors.filter((sub) => sub.status === "Active").length}
          </strong>
          <small>
            {
              jobs.filter((job) => job.subcontractor !== "Unassigned")
                .length
            }{" "}
            assigned jobs
          </small>
        </div>
        <div>
          <span>Total agreed fees</span>
          <strong>{formatCurrency(totalFees)}</strong>
          <small>Current active contracts</small>
        </div>
        <div>
          <span>Outstanding balance</span>
          <strong>{formatCurrency(totalFees - paid)}</strong>
          <small>
            {Math.round((paid / totalFees) * 100)}% of fees paid
          </small>
        </div>
      </div>
      <section className="data-panel">
        <div className="data-toolbar">
          <div>
            <h2>Subcontractor directory</h2>
            <p>{filtered.length} trade partners</p>
          </div>
          <span className="helper-label">
            <ShieldCheck size={15} /> Financials restricted by role
          </span>
        </div>
        <div className="sub-grid">
          {filtered.map((sub) => {
            const totals = getTierTotals(sub)
            return (
              <article
                className="sub-card"
                key={sub.id}
                onClick={() => setSelected(sub)}
              >
                <div className="sub-card-head">
                  <div className="trade-avatar">
                    {sub.name
                      .split(" ")
                      .map((word) => word[0])
                      .join("")
                      .slice(0, 2)}
                  </div>
                  <div>
                    <h3>{sub.name}</h3>
                    <span>{sub.trade}</span>
                  </div>
                  <span className="status-badge paid">{sub.status}</span>
                </div>
                <div className="sub-contact">
                  <span>
                    <Phone size={13} />
                    {sub.phone}
                  </span>
                  <span>
                    <Mail size={13} />
                    {sub.email}
                  </span>
                </div>
                <div className="sub-financials">
                  <div>
                    <span>Assigned jobs</span>
                    <strong>{sub.jobIds.length}</strong>
                  </div>
                  <div>
                    <span>Agreed fees</span>
                    <strong>{formatCurrency(sub.contractTotal)}</strong>
                  </div>
                  <div>
                    <span>Remaining</span>
                    <strong>{formatCurrency(totals.remaining)}</strong>
                  </div>
                </div>
                <div className="payment-progress">
                  <div
                    style={{
                      width: `${Math.min(100, (totals.paid / sub.contractTotal) * 100)}%`,
                    }}
                  />
                  <span>
                    {Math.round((totals.paid / sub.contractTotal) * 100)}%
                    paid
                  </span>
                </div>
              </article>
            )
          })}
        </div>
      </section>
      {selected && (
        <SubcontractorDrawer
          subcontractor={selected}
          jobs={jobs.filter((job) => selected.jobIds.includes(job.id))}
          onClose={() => setSelected(null)}
          onSave={(updated) => {
            onSave(updated)
            setSelected(updated)
          }}
        />
      )}
    </>
  )
}
