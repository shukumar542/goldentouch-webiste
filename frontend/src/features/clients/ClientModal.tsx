import { useState } from "react"
import { Check, X } from "lucide-react"
import { CustomFieldInputs, missingCustomFields } from "@/components/ui/CustomFieldInputs"
import { FormTitle } from "@/components/ui/FormTitle"
import type { Client } from "@/types/client"
import type { CustomFieldDefinition } from "@/types/settings"
import { insuranceCarriers } from "@/data/insuranceCarriers"

export function ClientModal({
  client,
  isNew,
  customFields = [],
  onClose,
  onSave,
}: {
  client: Client
  isNew: boolean
  customFields?: CustomFieldDefinition[]
  onClose: () => void
  onSave: (client: Client, isNew: boolean) => void
}) {
  const [draft, setDraft] = useState(client)
  const [error, setError] = useState("")
  const update = (key: keyof Client, value: string | number) =>
    setDraft((current) => ({ ...current, [key]: value }))
  const save = () => {
    if (!draft.name || !draft.phone || !draft.address)
      return setError("Name, primary phone, and property address are required.")
    const missing = missingCustomFields(customFields, "Client", draft.customFields)
    if (missing.length) return setError(`Required: ${missing.join(", ")}.`)
    onSave(draft, isNew)
  }
  return (
    <div className="modal-layer">
      <button
        className="modal-scrim"
        aria-label="Close client form"
        onClick={onClose}
      />
      <div className="modal wide-modal">
        <div className="modal-head">
          <div>
            <span className="eyebrow">
              {isNew ? "New CRM record" : draft.id}
            </span>
            <h2>{isNew ? "Add client and claim" : "Edit client and claim"}</h2>
            <p>Keep property, policy, and adjuster details connected.</p>
          </div>
          <button className="icon-button" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <div className="modal-body">
          {error && <div className="form-alert">{error}</div>}
          <FormTitle
            title="Personal details"
            text="Primary contact and property information."
          />
          <div className="form-grid">
            <label>
              Full name *
              <input
                value={draft.name}
                onChange={(e) => update("name", e.target.value)}
              />
            </label>
            <label>
              Email address
              <input
                type="email"
                value={draft.email}
                onChange={(e) => update("email", e.target.value)}
              />
            </label>
            <label>
              Primary phone *
              <input
                value={draft.phone}
                onChange={(e) => update("phone", e.target.value)}
              />
            </label>
            <label>
              Alternate phone
              <input
                value={draft.alternatePhone}
                onChange={(e) => update("alternatePhone", e.target.value)}
              />
            </label>
            <label className="span-2">
              Damaged property address *
              <input
                value={draft.address}
                onChange={(e) => update("address", e.target.value)}
              />
            </label>
            <label className="span-2">
              Billing address
              <input
                value={draft.billingAddress}
                onChange={(e) => update("billingAddress", e.target.value)}
              />
            </label>
          </div>
          <div className="form-divider" />
          <FormTitle
            title="Claim and adjuster"
            text="Insurance coverage and assigned claim contact."
          />
          <div className="form-grid">
            <label>
              Insurance company
              <input
                list="client-insurance-carriers"
                value={draft.carrier}
                onChange={(e) => update("carrier", e.target.value)}
                placeholder="Choose or type a carrier"
              />
              <datalist id="client-insurance-carriers">
                {insuranceCarriers.map((carrier) => (
                  <option key={carrier} value={carrier} />
                ))}
              </datalist>
            </label>
            <label>
              Policy number
              <input
                value={draft.policy}
                onChange={(e) => update("policy", e.target.value)}
              />
            </label>
            <label>
              Claim number
              <input
                value={draft.claim}
                onChange={(e) => update("claim", e.target.value)}
              />
            </label>
            <label>
              Deductible
              <input
                type="number"
                value={draft.deductible}
                onChange={(e) => update("deductible", Number(e.target.value))}
              />
            </label>
            <label>
              Adjuster name
              <input
                value={draft.adjuster}
                onChange={(e) => update("adjuster", e.target.value)}
              />
            </label>
            <label>
              Adjuster phone
              <input
                value={draft.adjusterPhone}
                onChange={(e) => update("adjusterPhone", e.target.value)}
              />
            </label>
            <label className="span-2">
              Adjuster email
              <input
                type="email"
                value={draft.adjusterEmail}
                onChange={(e) => update("adjusterEmail", e.target.value)}
              />
            </label>
          </div>
          <FormTitle title="Notes and other details" text="Internal notes and your custom client fields." />
          <div className="form-grid">
            <label className="span-2">
              Notes
              <textarea
                rows={3}
                value={draft.notes}
                onChange={(e) => update("notes", e.target.value)}
              />
            </label>
            <CustomFieldInputs
              fields={customFields}
              recordType="Client"
              values={draft.customFields}
              onChange={(customFields) => setDraft((current) => ({ ...current, customFields }))}
            />
          </div>
        </div>
        <div className="modal-footer">
          <button className="button secondary" onClick={onClose}>
            Cancel
          </button>
          <span />
          <button className="button primary" onClick={save}>
            <Check size={15} /> {isNew ? "Create client" : "Save changes"}
          </button>
        </div>
      </div>
    </div>
  )
}
