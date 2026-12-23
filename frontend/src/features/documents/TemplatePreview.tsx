import { useState } from "react"
import { PenLine, X } from "lucide-react"
import { BrandLogo } from "@/components/ui/BrandLogo"
import { fillTemplate, templateParts, templateValues } from "@/lib/templateFill"
import type { DocumentTemplate } from "@/types/document"
import type { Job } from "@/types/job"

export function TemplatePreview({
  template,
  jobs,
  onClose,
  onEdit,
}: {
  template: DocumentTemplate
  jobs: Job[]
  onClose: () => void
  onEdit?: () => void
}) {
  // "" shows the template with its fields; a job id shows it filled for that job.
  const [jobId, setJobId] = useState("")
  const job = jobs.find((item) => item.id === jobId)
  return (
    <div className="drawer-layer">
      <button
        className="drawer-scrim"
        aria-label="Close template preview"
        onClick={onClose}
      />
      <aside className="drawer preview-drawer">
        <div className="drawer-head">
          <div>
            <span className="job-number">TEMPLATE PREVIEW</span>
            <h2>{template.name}</h2>
            <p>
              {template.fields} mapped fields · Updated {template.updated}
            </p>
          </div>
          <button className="icon-button" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <div className="drawer-content preview-surface">
          <label className="template-preview-job">
            Show with data from
            <select value={jobId} onChange={(event) => setJobId(event.target.value)}>
              <option value="">Field names (no job)</option>
              {jobs.map((item) => (
                <option value={item.id} key={item.id}>
                  {item.id} · {item.client}
                </option>
              ))}
            </select>
          </label>
          <div className="paper-preview">
            <div className="paper-brand-row">
              <BrandLogo className="brand-logo-paper" />
              <div className="paper-brand">
                <strong>Golden Touch</strong>
                <span>Restoration Specialist</span>
              </div>
            </div>
            <div className="paper-title">
              <span>{template.name.toUpperCase()}</span>
            </div>
            <p className="template-paper-text">
              {job
                ? fillTemplate(template.body, templateValues(job))
                : templateParts(template.body).map((part, index) =>
                    part.field ? (
                      <mark className="template-field" key={index}>
                        {part.field.replaceAll("_", " ")}
                      </mark>
                    ) : (
                      <span key={index}>{part.text}</span>
                    ),
                  )}
            </p>
            <div className="template-signature-line">
              <span>Client signature</span>
              <span>Date</span>
            </div>
          </div>
        </div>
        <div className="drawer-footer">
          <button className="button secondary" onClick={onClose}>
            Close
          </button>
          {onEdit && (
            <button className="button primary" onClick={onEdit}>
              <PenLine size={15} /> Edit template
            </button>
          )}
        </div>
      </aside>
    </div>
  )
}
