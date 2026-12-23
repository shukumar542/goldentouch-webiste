import { useState } from "react"
import { Check, ChevronRight, X } from "lucide-react"
import { PersonSelect } from "@/components/ui/PersonSelect"
import { TechnicianPicker } from "@/components/ui/TechnicianPicker"
import { insuranceCarriers } from "@/data/insuranceCarriers"
import type { Client } from "@/types/client"
import type { Job, JobType, Priority, Stage } from "@/types/job"
import type { PeopleOptions } from "@/types/people"
import type { CustomFieldDefinition } from "@/types/settings"

export function NewJobModal({
  nextId,
  stages,
  clients,
  people,
  defaultManager,
  customFields,
  onClose,
  onSave,
}: {
  nextId: string
  stages: string[]
  clients: Client[]
  people: PeopleOptions
  /** Pre-selected project manager (the signed-in user when they are staff). */
  defaultManager: string
  customFields: CustomFieldDefinition[]
  onClose: () => void
  onSave: (job: Job) => void
}) {
  const [step, setStep] = useState(1)
  const [errors, setErrors] = useState<string[]>([])
  const [form, setForm] = useState({
    client: "",
    phone: "",
    address: "",
    type: "Water" as JobType,
    priority: "Normal" as Priority,
    stage: (stages[0] ?? "Lead / Intake") as Stage,
    claim: "",
    carrier: "",
    estimate: "",
    date: "",
    manager: defaultManager || "Unassigned",
    technicians: "",
    description: "",
    subcontractor: "Unassigned",
    customValues: {} as Record<string, string>,
  })
  const set = (key: keyof typeof form, value: string) =>
    setForm((current) => ({ ...current, [key]: value }))
  /** Fills the client fields from a saved client. */
  const pickClient = (name: string) => {
    const client = clients.find((item) => item.name === name)
    if (!client) return
    setForm((current) => ({
      ...current,
      client: client.name,
      phone: client.phone,
      address: client.address,
      claim: client.claim,
      carrier: client.carrier,
    }))
  }
  const next = () => {
    const standardErrors =
      step === 1
        ? ["client", "address"].filter(
            (key) => !form[(key as keyof typeof form)],
          )
        : step === 2
          ? ["description"].filter((key) => !form[(key as keyof typeof form)])
          : []
    const customErrors =
      step === 1
        ? customFields
            .filter(
              (field) =>
                field.recordType === "Job" &&
                field.required &&
                !form.customValues[field.id],
            )
            .map((field) => field.id)
        : []
    const nextErrors = [...standardErrors, ...customErrors]
    setErrors(nextErrors)
    if (!nextErrors.length) setStep((current) => Math.min(3, current + 1))
  }
  const save = () =>
    onSave({
      id: nextId,
      client: form.client,
      phone: form.phone,
      address: form.address,
      claim: form.claim || "Claim not entered",
      carrier: form.carrier,
      type: form.type,
      priority: form.priority,
      stage: form.stage,
      estimate: Number(form.estimate) || 0,
      paid: 0,
      subcontractor: form.subcontractor,
      subStatus:
        form.subcontractor === "Unassigned"
          ? "Not assigned"
          : "Assignment pending",
      subOutstanding: 0,
      days: 0,
      scheduled: form.date
        ? new Date(`${form.date}T12:00:00`).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          })
        : "Not scheduled",
      manager: form.manager,
      technicians: form.technicians || "Unassigned",
      description: form.description,
      updated: "Just now",
      customFields: form.customValues,
    })
  return (
    <div className="modal-layer">
      <button
        className="modal-scrim"
        aria-label="Close new job"
        onClick={onClose}
      />
      <div className="modal">
        <div className="modal-head">
          <div>
            <span className="eyebrow">Create record</span>
            <h2>New restoration job</h2>
            <p>The next job number is assigned automatically when you save.</p>
          </div>
          <button className="icon-button" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <div className="steps">
          {["Client & property", "Job scope", "Schedule & team"].map(
            (label, index) => (
              <div className={step >= index + 1 ? "active" : ""} key={label}>
                <span>
                  {step > index + 1 ? <Check size={14} /> : index + 1}
                </span>
                <strong>{label}</strong>
              </div>
            ),
          )}
        </div>
        <div className="modal-body">
          {step === 1 && (
            <div className="form-section">
              <div className="section-title">
                <div>
                  <h3>Client and property</h3>
                  <p>Required fields are marked with an asterisk.</p>
                </div>
                {clients.length > 0 && (
                  <select
                    className="existing-client-select"
                    aria-label="Use an existing client"
                    value=""
                    onChange={(event) => pickClient(event.target.value)}
                  >
                    <option value="">Use an existing client…</option>
                    {clients.map((client) => (
                      <option key={client.id} value={client.name}>
                        {client.name} · {client.id}
                      </option>
                    ))}
                  </select>
                )}
              </div>
              <div className="form-grid">
                <label>
                  Client name *
                  <input
                    className={errors.includes("client") ? "invalid" : ""}
                    value={form.client}
                    onChange={(event) => set("client", event.target.value)}
                    placeholder="New client name, or pick one above"
                  />
                  {errors.includes("client") && (
                    <em>Client name is required.</em>
                  )}
                </label>
                <label>
                  Primary phone
                  <input
                    value={form.phone}
                    onChange={(event) => set("phone", event.target.value)}
                    placeholder="(404) 555-0123"
                  />
                </label>
                <label className="span-2">
                  Damaged property address *
                  <input
                    className={errors.includes("address") ? "invalid" : ""}
                    value={form.address}
                    onChange={(event) => set("address", event.target.value)}
                    placeholder="Street, city, state, ZIP"
                  />
                  {errors.includes("address") && (
                    <em>Property address is required.</em>
                  )}
                </label>
                {customFields
                  .filter((field) => field.recordType === "Job")
                  .map((field) => (
                    <label key={field.id}>
                      {field.label}
                      {field.required ? " *" : ""}
                      <input
                        className={errors.includes(field.id) ? "invalid" : ""}
                        value={form.customValues[field.id] || ""}
                        onChange={(event) =>
                          setForm((current) => ({
                            ...current,
                            customValues: {
                              ...current.customValues,
                              [field.id]: event.target.value,
                            },
                          }))
                        }
                        placeholder={field.type}
                      />
                      {errors.includes(field.id) && (
                        <em>{field.label} is required.</em>
                      )}
                    </label>
                  ))}
                <label>
                  Insurance carrier
                  <input
                    list="insurance-carriers"
                    value={form.carrier}
                    onChange={(event) => set("carrier", event.target.value)}
                    placeholder="Choose or type a carrier"
                  />
                  <datalist id="insurance-carriers">
                    {insuranceCarriers.map((carrier) => (
                      <option key={carrier} value={carrier} />
                    ))}
                  </datalist>
                </label>
                <label>
                  Claim number
                  <input
                    value={form.claim}
                    onChange={(event) => set("claim", event.target.value)}
                    placeholder="Optional"
                  />
                </label>
              </div>
            </div>
          )}
          {step === 2 && (
            <div className="form-section">
              <div className="section-title">
                <div>
                  <h3>Job scope</h3>
                  <p>Define the loss type, priority, and initial scope.</p>
                </div>
              </div>
              <div className="form-grid">
                <label>
                  Job type
                  <select
                    value={form.type}
                    onChange={(event) => set("type", event.target.value)}
                  >
                    <option>Water</option>
                    <option>Fire</option>
                    <option>Mold</option>
                    <option>Storm</option>
                  </select>
                </label>
                <label>
                  Priority
                  <select
                    value={form.priority}
                    onChange={(event) => set("priority", event.target.value)}
                  >
                    <option>Low</option>
                    <option>Normal</option>
                    <option>High</option>
                    <option>Urgent</option>
                  </select>
                </label>
                <label>
                  Initial stage
                  <select
                    value={form.stage}
                    onChange={(event) => set("stage", event.target.value)}
                  >
                    {stages.map((stage) => (
                      <option key={stage}>{stage}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Estimate amount
                  <input
                    type="number"
                    value={form.estimate}
                    onChange={(event) => set("estimate", event.target.value)}
                    placeholder="$0.00"
                  />
                </label>
                <label className="span-2">
                  Description and scope *
                  <textarea
                    className={errors.includes("description") ? "invalid" : ""}
                    rows={5}
                    value={form.description}
                    onChange={(event) => set("description", event.target.value)}
                    placeholder="Describe the loss, affected areas, and proposed work…"
                  />
                  {errors.includes("description") && (
                    <em>A scope description is required.</em>
                  )}
                </label>
              </div>
            </div>
          )}
          {step === 3 && (
            <div className="form-section">
              <div className="section-title">
                <div>
                  <h3>Schedule and assignments</h3>
                  <p>These details can be updated later.</p>
                </div>
              </div>
              <div className="form-grid">
                <label>
                  Inspection / start date
                  <input
                    type="date"
                    value={form.date}
                    onChange={(event) => set("date", event.target.value)}
                  />
                </label>
                <label>
                  Project manager
                  <PersonSelect
                    value={form.manager}
                    options={people.managers}
                    onChange={(value) => set("manager", value)}
                  />
                </label>
                <div className="span-2 picker-field">
                  <span>Assigned technicians</span>
                  <TechnicianPicker
                    value={form.technicians}
                    options={people.technicians}
                    onChange={(value) => set("technicians", value)}
                  />
                </div>
                <label>
                  Subcontractor
                  <PersonSelect
                    value={form.subcontractor}
                    options={people.subcontractors}
                    onChange={(value) => set("subcontractor", value)}
                  />
                </label>
                <div className="review-card span-2">
                  <Check size={18} />
                  <div>
                    <strong>Ready to create the job</strong>
                    <p>
                      The job will appear instantly in the selected pipeline
                      stage and client history.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
        <div className="modal-footer">
          <button
            className="button secondary"
            onClick={step === 1 ? onClose : () => setStep(step - 1)}
          >
            {step === 1 ? "Cancel" : "Back"}
          </button>
          <span>Step {step} of 3</span>
          {step < 3 ? (
            <button className="button primary" onClick={next}>
              Continue <ChevronRight size={16} />
            </button>
          ) : (
            <button className="button primary" onClick={save}>
              <Check size={16} /> Create Job
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
