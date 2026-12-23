import { useState } from "react"
import { Eye, Plus, X } from "lucide-react"
import { formatCurrency } from "@/lib/format"
import type { Client } from "@/types/client"
import type { Estimate, EstimateStatus } from "@/types/estimate"
import type { Job } from "@/types/job"

export function EstimateModal({
  estimate,
  jobs,
  clients,
  isNew,
  onClose,
  onSave,
  onPreview,
}: {
  estimate: Estimate
  jobs: Job[]
  clients: Client[]
  isNew: boolean
  onClose: () => void
  onSave: (estimate: Estimate, isNew: boolean) => void
  onPreview: (estimate: Estimate) => void
}) {
  const [draft, setDraft] = useState(estimate)
  const [items, setItems] = useState([
    {
      description: estimate.scope || "Mitigation and restoration services",
      quantity: 1,
      unitPrice: estimate.amount || 0,
    },
  ])
  const subtotal = items.reduce(
    (sum, item) => sum + item.quantity * item.unitPrice,
    0,
  )
  const finalDraft = {
    ...draft,
    amount: subtotal,
    scope: items.map((item) => item.description).join("; "),
  }
  const updateJob = (id: string) => {
    const job = jobs.find((item) => item.id === id)
    setDraft((current) => ({
      ...current,
      jobId: id,
      client: job?.client || current.client,
      recipient: job?.client || current.recipient,
      scope: job?.description || current.scope,
    }))
  }
  return (
    <div className="modal-layer">
      <button
        className="modal-scrim"
        aria-label="Close estimate"
        onClick={onClose}
      />
      <div className="modal estimate-modal">
        <div className="modal-head">
          <div>
            <span className="eyebrow">
              {isNew ? "Create estimate" : draft.id}
            </span>
            <h2>Estimate editor</h2>
            <p>Line item totals update automatically.</p>
          </div>
          <button className="icon-button" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <div className="modal-body">
          <div className="form-grid">
            <label>
              Linked job
              <select
                value={draft.jobId}
                onChange={(e) => updateJob(e.target.value)}
              >
                {jobs.map((job) => (
                  <option key={job.id} value={job.id}>
                    {job.id} · {job.client}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Client
              <select
                value={draft.client}
                onChange={(e) => setDraft({ ...draft, client: e.target.value })}
              >
                {clients.map((client) => (
                  <option key={client.id}>{client.name}</option>
                ))}
              </select>
            </label>
            <label>
              Estimate number
              <input
                value={isNew ? "Assigned when saved" : draft.id}
                readOnly
                disabled
              />
            </label>
            <label>
              Estimate date
              <input
                value={draft.date}
                onChange={(e) => setDraft({ ...draft, date: e.target.value })}
              />
            </label>
          </div>
          <div className="line-item-head">
            <div>
              <h3>Line items</h3>
              <p>Descriptions, quantities, and unit prices.</p>
            </div>
            <button
              className="text-button"
              onClick={() =>
                setItems([
                  ...items,
                  { description: "", quantity: 1, unitPrice: 0 },
                ])
              }
            >
              <Plus size={14} /> Add item
            </button>
          </div>
          <div className="line-items">
            <div className="line-item labels">
              <span>Description</span>
              <span>Qty</span>
              <span>Unit price</span>
              <span>Total</span>
              <span />
            </div>
            {items.map((item, index) => (
              <div className="line-item" key={index}>
                <input
                  value={item.description}
                  onChange={(e) =>
                    setItems(
                      items.map((row, i) =>
                        i === index
                          ? { ...row, description: e.target.value }
                          : row,
                      ),
                    )
                  }
                />
                <input
                  type="number"
                  value={item.quantity}
                  onChange={(e) =>
                    setItems(
                      items.map((row, i) =>
                        i === index
                          ? { ...row, quantity: Number(e.target.value) }
                          : row,
                      ),
                    )
                  }
                />
                <input
                  type="number"
                  value={item.unitPrice}
                  onChange={(e) =>
                    setItems(
                      items.map((row, i) =>
                        i === index
                          ? { ...row, unitPrice: Number(e.target.value) }
                          : row,
                      ),
                    )
                  }
                />
                <strong>
                  {formatCurrency(item.quantity * item.unitPrice)}
                </strong>
                <button
                  disabled={items.length === 1}
                  onClick={() => setItems(items.filter((_, i) => i !== index))}
                >
                  <X size={14} />
                </button>
              </div>
            ))}
          </div>
          <div className="estimate-total">
            <span>Estimate total</span>
            <strong>{formatCurrency(subtotal)}</strong>
          </div>
          <div className="form-grid estimate-options">
            <label>
              Recipient
              <input
                value={draft.recipient}
                onChange={(e) =>
                  setDraft({ ...draft, recipient: e.target.value })
                }
              />
            </label>
            <label>
              Payment status
              <select
                value={draft.status}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    status: e.target.value as EstimateStatus,
                  })
                }
              >
                <option>Draft</option>
                <option>Sent to Client/Insurance</option>
                <option>Pending Payment</option>
                <option>Partially Paid</option>
                <option>Paid in Full</option>
              </select>
            </label>
            <label>
              Amount collected
              <input
                type="number"
                value={draft.paid}
                onChange={(e) =>
                  setDraft({ ...draft, paid: Number(e.target.value) })
                }
              />
            </label>
          </div>
        </div>
        <div className="modal-footer">
          <button className="button secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            className="button secondary"
            onClick={() => onPreview(finalDraft)}
          >
            <Eye size={15} /> Preview
          </button>
          <span />
          <button
            className="button primary"
            disabled={subtotal <= 0}
            onClick={() => onSave(finalDraft, isNew)}
          >
            Save Draft
          </button>
        </div>
      </div>
    </div>
  )
}
