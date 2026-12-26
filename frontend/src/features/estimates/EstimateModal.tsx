import { useState } from "react"
import { Eye, Plus, X } from "lucide-react"
import { CustomFieldInputs, missingCustomFields } from "@/components/ui/CustomFieldInputs"
import { dayFromDisplay, displayDay, today } from "@/lib/calendarDates"
import { formatCurrency } from "@/lib/format"
import type { Client } from "@/types/client"
import type { Estimate, EstimateLineItem, EstimateStatus } from "@/types/estimate"
import type { Job } from "@/types/job"
import { SERVICE_TYPES, type ServiceType } from "@/types/payments"
import type { CustomFieldDefinition } from "@/types/settings"

const STATUSES: EstimateStatus[] = [
  "Draft",
  "Sent to Client/Insurance",
  "Pending Payment",
  "Partially Paid",
  "Paid in Full",
]

const blankItem = (): EstimateLineItem => ({ description: "", quantity: 1, unit: "", unitPrice: 0 })

export function EstimateModal({
  estimate,
  jobs,
  clients,
  isNew,
  customFields = [],
  onClose,
  onSave,
  onPreview,
}: {
  estimate: Estimate
  jobs: Job[]
  clients: Client[]
  isNew: boolean
  customFields?: CustomFieldDefinition[]
  onClose: () => void
  onSave: (estimate: Estimate, isNew: boolean) => void
  onPreview: (estimate: Estimate) => void
}) {
  const [draft, setDraft] = useState(estimate)
  const [error, setError] = useState("")
  // Saved items, or one line for an older estimate that only has a total.
  const [items, setItems] = useState<EstimateLineItem[]>(
    estimate.lineItems?.length
      ? estimate.lineItems
      : estimate.amount > 0
        ? [{ description: estimate.scope || "Restoration services", quantity: 1, unit: "", unitPrice: estimate.amount }]
        : [blankItem()],
  )
  const subtotal = Math.round(items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0) * 100) / 100
  const finalDraft: Estimate = { ...draft, amount: subtotal, lineItems: items }
  const job = jobs.find((item) => item.id === draft.jobId)

  const updateJob = (id: string) => {
    const next = jobs.find((item) => item.id === id)
    const client = clients.find((item) => item.name === next?.client)
    setDraft((current) => ({
      ...current,
      jobId: id,
      client: next?.client || current.client,
      recipient: client?.email || current.recipient,
      scope: current.scope || next?.description || "",
    }))
  }
  const updateItem = (index: number, change: Partial<EstimateLineItem>) =>
    setItems(items.map((row, i) => (i === index ? { ...row, ...change } : row)))

  const save = () => {
    if (!draft.jobId) return setError("Choose the job this estimate belongs to.")
    if (items.some((item) => !item.description.trim()))
      return setError("Every line item needs a description (or remove the empty line).")
    if (subtotal <= 0) return setError("Add at least one line item with a price.")
    if (draft.paid > subtotal) return setError("The amount collected is more than the estimate total.")
    const missing = missingCustomFields(customFields, "Estimate", draft.customFields)
    if (missing.length) return setError(`Required: ${missing.join(", ")}.`)
    setError("")
    onSave(finalDraft, isNew)
  }

  return (
    <div className="modal-layer">
      <button className="modal-scrim" aria-label="Close estimate" onClick={onClose} />
      <div className="modal estimate-modal">
        <div className="modal-head">
          <div>
            <span className="eyebrow">{isNew ? "Create estimate" : draft.id}</span>
            <h2>Estimate editor</h2>
            <p>Line item totals update automatically.</p>
          </div>
          <button className="icon-button" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <div className="modal-body">
          {error && <div className="form-alert">{error}</div>}
          <div className="form-grid">
            <label>
              Linked job *
              <select value={draft.jobId} onChange={(e) => updateJob(e.target.value)}>
                {!draft.jobId && <option value="">Choose a job</option>}
                {jobs.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.id} · {item.client}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Client
              {/* The client always comes from the linked job. */}
              <input value={job?.client ?? draft.client} readOnly disabled />
            </label>
            <label>
              Service type
              <select
                value={draft.serviceType ?? ""}
                onChange={(e) => setDraft({ ...draft, serviceType: (e.target.value || null) as ServiceType | null })}
              >
                <option value="">Not set</option>
                {SERVICE_TYPES.map((service) => (
                  <option key={service}>{service}</option>
                ))}
              </select>
            </label>
            <label>
              Estimate number
              <input value={isNew ? "Assigned when saved" : draft.id} readOnly disabled />
            </label>
            <label>
              Estimate date
              <input
                type="date"
                value={dayFromDisplay(draft.date) ?? today()}
                onChange={(e) =>
                  e.target.value && setDraft({ ...draft, date: displayDay(e.target.value) })
                }
              />
            </label>
            <label className="span-2">
              Scope of work
              <textarea
                rows={3}
                value={draft.scope}
                onChange={(e) => setDraft({ ...draft, scope: e.target.value })}
                placeholder="Summary of the work covered by this estimate"
              />
            </label>
          </div>
          <div className="line-item-head">
            <div>
              <h3>Line items</h3>
              <p>Descriptions, quantities, units, and unit prices.</p>
            </div>
            <button className="text-button" onClick={() => setItems([...items, blankItem()])}>
              <Plus size={14} /> Add item
            </button>
          </div>
          <div className="line-items with-unit">
            <div className="line-item labels">
              <span>Description</span>
              <span>Qty</span>
              <span>Unit</span>
              <span>Unit price</span>
              <span>Total</span>
              <span />
            </div>
            {items.map((item, index) => (
              <div className="line-item" key={index}>
                <input
                  aria-label="Description"
                  value={item.description}
                  onChange={(e) => updateItem(index, { description: e.target.value })}
                />
                <input
                  aria-label="Quantity"
                  type="number"
                  min="0"
                  step="any"
                  value={item.quantity}
                  onChange={(e) => updateItem(index, { quantity: Math.max(0, Number(e.target.value)) })}
                />
                <input
                  aria-label="Unit"
                  value={item.unit}
                  placeholder="sq ft"
                  onChange={(e) => updateItem(index, { unit: e.target.value })}
                />
                <input
                  aria-label="Unit price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={item.unitPrice}
                  onChange={(e) => updateItem(index, { unitPrice: Math.max(0, Number(e.target.value)) })}
                />
                <strong>{formatCurrency(item.quantity * item.unitPrice)}</strong>
                <button
                  aria-label="Remove item"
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
              Recipient email
              <input
                value={draft.recipient}
                onChange={(e) => setDraft({ ...draft, recipient: e.target.value })}
              />
            </label>
            <label>
              Payment status
              <select
                value={draft.status}
                onChange={(e) => setDraft({ ...draft, status: e.target.value as EstimateStatus })}
              >
                {STATUSES.map((status) => (
                  <option key={status}>{status}</option>
                ))}
              </select>
            </label>
            <label>
              Amount collected
              <input
                type="number"
                min="0"
                step="0.01"
                value={draft.paid}
                onChange={(e) => setDraft({ ...draft, paid: Math.max(0, Number(e.target.value)) })}
              />
            </label>
            <CustomFieldInputs
              fields={customFields}
              recordType="Estimate"
              values={draft.customFields}
              onChange={(customFields) => setDraft({ ...draft, customFields })}
            />
          </div>
        </div>
        <div className="modal-footer">
          <button className="button secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="button secondary" onClick={() => onPreview(finalDraft)}>
            <Eye size={15} /> Preview
          </button>
          <span />
          <button className="button primary" onClick={save}>
            {isNew ? "Create estimate" : "Save estimate"}
          </button>
        </div>
      </div>
    </div>
  )
}
