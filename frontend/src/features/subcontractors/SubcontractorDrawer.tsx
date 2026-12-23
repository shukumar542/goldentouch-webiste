import { useState } from "react"
import { Building2, Calculator, Check, ChevronRight, X } from "lucide-react"
import { InfoSection } from "@/components/ui/InfoSection"
import { displayDay, today } from "@/lib/calendarDates"
import { getTierTotals } from "@/lib/subcontractorPayments"
import { formatCurrency } from "@/lib/format"
import type { Job } from "@/types/job"
import type { PaymentTier, Subcontractor } from "@/types/subcontractor"

export function SubcontractorDrawer({
  subcontractor,
  jobs,
  onClose,
  onSave,
}: {
  subcontractor: Subcontractor
  jobs: Job[]
  onClose: () => void
  onSave: (subcontractor: Subcontractor) => void
}) {
  const [draft, setDraft] = useState(subcontractor)
  const [tab, setTab] = useState("Payment Schedule")
  const [error, setError] = useState("")
  const totals = getTierTotals(draft)
  const percentTotal = draft.tiers.reduce((sum, tier) => sum + tier.percent, 0)
  const updateTier = (index: number, patch: Partial<PaymentTier>) =>
    setDraft((current) => ({
      ...current,
      tiers: current.tiers.map((tier, i) =>
        i === index ? { ...tier, ...patch } : tier,
      ),
    }))
  const save = () => {
    if (Math.abs(percentTotal - 100) > 0.001)
      return setError(
        `Tier percentages must total 100%. Current total: ${percentTotal.toFixed(1)}%.`,
      )
    setError("")
    onSave(draft)
  }
  return (
    <div className="drawer-layer">
      <button
        className="drawer-scrim"
        aria-label="Close subcontractor"
        onClick={onClose}
      />
      <aside className="drawer sub-drawer">
        <div className="drawer-head">
          <div className="drawer-identity">
            <div className="trade-avatar large">
              {draft.name
                .split(" ")
                .map((word) => word[0])
                .join("")
                .slice(0, 2)}
            </div>
            <div>
              <span className="job-number">{draft.id}</span>
              <h2>{draft.name}</h2>
              <p>
                {draft.trade} · {jobs.length} assigned jobs
              </p>
            </div>
          </div>
          <button className="icon-button" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <div className="drawer-summary">
          <div>
            <span>Contract total</span>
            <strong>{formatCurrency(draft.contractTotal)}</strong>
          </div>
          <div>
            <span>Total paid</span>
            <strong>{formatCurrency(totals.paid)}</strong>
          </div>
          <div>
            <span>Remaining</span>
            <strong>{formatCurrency(totals.remaining)}</strong>
          </div>
        </div>
        <div className="drawer-tabs">
          {["Payment Schedule", "Assigned Jobs", "Profile"].map((item) => (
            <button
              className={tab === item ? "active" : ""}
              key={item}
              onClick={() => setTab(item)}
            >
              {item}
            </button>
          ))}
        </div>
        <div className="drawer-content">
          {tab === "Payment Schedule" && (
            <>
              {error && <div className="form-alert">{error}</div>}
              <div className="payment-heading">
                <div>
                  <h3>Three-tier payment calculator</h3>
                  <p>
                    Amounts reconcile to the contract total with accurate
                    final-tier rounding.
                  </p>
                </div>
                <div
                  className={
                    Math.abs(percentTotal - 100) < 0.001
                      ? "percent-total valid"
                      : "percent-total invalid"
                  }
                >
                  {percentTotal.toFixed(1)}% total
                </div>
              </div>
              <label className="contract-input">
                Agreed contract total
                <input
                  type="number"
                  value={draft.contractTotal}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      contractTotal: Number(e.target.value),
                    })
                  }
                />
              </label>
              <div className="tier-list">
                {draft.tiers.map((tier, index) => (
                  <div
                    className={`tier-row ${tier.paid ? "is-paid" : ""}`}
                    key={tier.label}
                  >
                    <button
                      className="tier-check"
                      onClick={() =>
                        updateTier(index, {
                          paid: !tier.paid,
                          date: !tier.paid ? displayDay(today()) : "",
                        })
                      }
                    >
                      {tier.paid && <Check size={15} />}
                    </button>
                    <div className="tier-name">
                      <strong>
                        Tier {index + 1} · {tier.label}
                      </strong>
                      <span>
                        {tier.paid
                          ? `Paid ${tier.date}`
                          : "Payment outstanding"}
                      </span>
                    </div>
                    <label>
                      Percent
                      <input
                        type="number"
                        step="0.1"
                        value={tier.percent}
                        onChange={(e) =>
                          updateTier(index, { percent: Number(e.target.value) })
                        }
                      />
                    </label>
                    <div className="tier-amount">
                      <span>Amount</span>
                      <strong>{formatCurrency(totals.amounts[index])}</strong>
                    </div>
                  </div>
                ))}
              </div>
              <div className="payment-reconcile">
                <div>
                  <span>Total paid</span>
                  <strong>{formatCurrency(totals.paid)}</strong>
                </div>
                <div>
                  <span>Remaining balance</span>
                  <strong>{formatCurrency(totals.remaining)}</strong>
                </div>
              </div>
            </>
          )}
          {tab === "Assigned Jobs" && (
            <div className="linked-list">
              {jobs.map((job) => (
                <div key={job.id}>
                  <div className={`type-icon ${job.type.toLowerCase()}`}>
                    <Building2 size={16} />
                  </div>
                  <div>
                    <strong>
                      {job.id} · {job.client}
                    </strong>
                    <span>
                      {job.address} · {job.scheduled}
                    </span>
                  </div>
                  <ChevronRight size={16} />
                </div>
              ))}
            </div>
          )}
          {tab === "Profile" && (
            <InfoSection
              title="Trade partner profile"
              rows={[
                ["Business name", draft.name],
                ["Specialty", draft.trade],
                ["Phone", draft.phone],
                ["Email", draft.email],
                ["Work status", draft.status],
              ]}
            />
          )}
        </div>
        <div className="drawer-footer">
          <button className="button secondary" onClick={onClose}>
            Close
          </button>
          <button className="button primary" onClick={save}>
            <Calculator size={15} /> Save payment schedule
          </button>
        </div>
      </aside>
    </div>
  )
}
