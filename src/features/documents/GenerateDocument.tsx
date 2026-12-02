import { useEffect, useState } from "react"
import { Check, ChevronRight, FileCheck2, X } from "lucide-react"
import { documentTemplates, templateContent } from "@/data/documents"
import type { Client } from "@/types/client"
import type { VaultDocument } from "@/types/document"
import type { Job } from "@/types/job"

export function GenerateDocument({
  jobs,
  clients,
  onClose,
  onSave,
}: {
  jobs: Job[]
  clients: Client[]
  onClose: () => void
  onSave: (document: VaultDocument) => void
}) {
  const [step, setStep] = useState(1)
  const [jobId, setJobId] = useState(jobs[0].id)
  const [template, setTemplate] = useState(documentTemplates[0].name)
  const job = jobs.find((item) => item.id === jobId) || jobs[0]
  const client = clients.find((item) => item.name === job.client) || clients[0]
  const populated = templateContent[template]
    .replaceAll("{{Client_Name}}", job.client)
    .replaceAll("{{Property_Address}}", job.address)
    .replaceAll("{{Claim_Number}}", job.claim)
    .replaceAll(
      "{{Estimate_Total}}",
      new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 0,
      }).format(job.estimate),
    )
  const [edited, setEdited] = useState("")
  useEffect(() => setEdited(populated), [populated])
  const document: VaultDocument = {
    id: `DOC-${311 + (Date.now() % 100)}`,
    name: `${template} — ${job.client}`,
    client: job.client,
    jobId,
    template,
    created: "Jun 16, 2025",
    sent: "",
    recipient: client.email,
    status: "Draft",
    content: edited,
    updated: "Just now",
  }
  return (
    <div className="modal-layer">
      <button
        className="modal-scrim"
        aria-label="Close generator"
        onClick={onClose}
      />
      <div className="modal document-modal">
        <div className="modal-head">
          <div>
            <span className="eyebrow">Template population</span>
            <h2>Generate document</h2>
            <p>CRM fields are populated from the connected client and job.</p>
          </div>
          <button className="icon-button" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <div className="steps document-steps">
          {["Select records", "Review document", "Finalize"].map(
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
            <div className="form-grid">
              <label>
                Client and job
                <select
                  value={jobId}
                  onChange={(event) => setJobId(event.target.value)}
                >
                  {jobs.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.id} · {item.client}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Document template
                <select
                  value={template}
                  onChange={(event) => setTemplate(event.target.value)}
                >
                  {documentTemplates.map((item) => (
                    <option key={item.name}>{item.name}</option>
                  ))}
                </select>
              </label>
              <div className="mapping-preview span-2">
                <strong>Fields available from CRM</strong>
                <span>
                  <Check size={13} /> Client_Name
                </span>
                <span>
                  <Check size={13} /> Property_Address
                </span>
                <span>
                  <Check size={13} /> Claim_Number
                </span>
                <span>
                  <Check size={13} /> Estimate_Total
                </span>
              </div>
            </div>
          )}
          {step === 2 && (
            <div className="document-review">
              <div className="prototype-notice">
                Review and edit supported populated fields before generating the
                record.
              </div>
              <textarea
                value={edited}
                onChange={(event) => setEdited(event.target.value)}
                rows={12}
              />
            </div>
          )}
          {step === 3 && (
            <div className="finalize-document">
              <FileCheck2 size={30} />
              <h3>Ready to generate</h3>
              <p>
                {template} will be saved to {job.client} and {job.id} as a
                draft.
              </p>
              <div>
                <span>Recipient</span>
                <strong>{client.email}</strong>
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
            <button
              className="button primary"
              onClick={() => setStep(step + 1)}
            >
              Continue <ChevronRight size={15} />
            </button>
          ) : (
            <button className="button primary" onClick={() => onSave(document)}>
              <Check size={15} /> Generate Document
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
