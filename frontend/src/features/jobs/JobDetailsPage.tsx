import { type ReactNode, useState } from "react"
import {
  ArrowLeft,
  Camera,
  Edit3,
  FileText,
  MoreHorizontal,
  ShieldCheck,
} from "lucide-react"
import { EmptyTab } from "@/components/ui/EmptyTab"
import { downloadJobSummaryPdf } from "@/lib/jobSummaryPdf"
import { PersonSelect } from "@/components/ui/PersonSelect"
import { TechnicianPicker } from "@/components/ui/TechnicianPicker"
import { NO_PEOPLE, type PeopleOptions } from "@/types/people"
import type { Client } from "@/types/client"
import { InfoSection } from "@/components/ui/InfoSection"
import { TimelineItem } from "@/components/ui/TimelineItem"
import { JobPaymentsTab } from "@/features/payments/JobPaymentsTab"
import { ResourcesCostsTab } from "@/features/resources/ResourcesCostsTab"
import { formatCurrency } from "@/lib/format"
import type { DemoRole } from "@/types/auth"
import type { Job, Stage } from "@/types/job"
import type { JobResourceRecord } from "@/types/resources"
import type { AuditEntry, CustomFieldDefinition } from "@/types/settings"

export const jobDetailTabs = [
  "Overview",
  "Dry Log",
  "Materials Used",
  "Equipment Used",
  "Vehicles Used",
  "Receipts & Expenses",
  "Payments",
  "Subcontractors",
  "Photos & Documents",
  "Activity Log",
]

export function JobDetailsPage({
  job,
  stages,
  customFields,
  activities,
  role,
  tab,
  resource,
  photoCount,
  documentCount,
  dryLog,
  onTab,
  onBack,
  onMove,
  onSave,
  onSaveResource,
  onUploadReceipts,
  onOpenModule,
  people = NO_PEOPLE,
  client,
  notify,
  onActivity,
}: {
  job: Job
  stages: string[]
  customFields: CustomFieldDefinition[]
  activities: AuditEntry[]
  role: DemoRole
  tab: string
  resource: JobResourceRecord
  photoCount: number
  documentCount: number
  /** The job's dry log editor, rendered in the "Dry Log" tab. */
  dryLog: ReactNode
  onTab: (tab: string) => void
  onBack: () => void
  onMove: (stage: Stage) => void
  onSave: (job: Job) => void
  onSaveResource: (record: JobResourceRecord, action: string) => void
  onUploadReceipts?: (files: File[]) => void
  /** Opens Property Photos or Document Vault filtered to this job. */
  onOpenModule?: (module: "Property Photos" | "Document Vault & E-Sign") => void
  people?: PeopleOptions
  /** The job's client record, for insurance and adjuster details. */
  client?: Client
  notify: (message: string) => void
  /** Refreshes the job activity log after a change made inside a tab. */
  onActivity?: () => void
}) {
  const [draft, setDraft] = useState(job)
  const [editing, setEditing] = useState(false)
  const [actionsOpen, setActionsOpen] = useState(false)
  const update = (key: keyof Job, value: string | number) =>
    setDraft((current) => ({ ...current, [key]: value }))

  return (
    <div className="job-details-page">
      <button className="job-back" onClick={onBack}>
        <ArrowLeft size={16} /> Back to job pipeline
      </button>
      <section className="job-details-header">
        <div className="job-details-identity">
          <span className="job-number">{job.id}</span>
          <h1>{job.client}</h1>
          <p>{job.address}</p>
          <div>
            <span className={`type-badge ${job.type.toLowerCase()}`}>
              {job.type} restoration
            </span>
            <span className="job-status">{job.stage}</span>
          </div>
        </div>
        <div className="job-details-actions">
          <button
            className="button secondary"
            onClick={() => {
              setEditing(true)
              onTab("Overview")
            }}
          >
            <Edit3 size={15} /> Edit Job
          </button>
          <div className="export-menu">
            <button
              className="button quiet"
              onClick={() => setActionsOpen(!actionsOpen)}
            >
              <MoreHorizontal size={16} /> Additional Actions
            </button>
            {actionsOpen && (
              <div className="menu-popover job-actions-menu">
                <button
                  onClick={() => {
                    setActionsOpen(false)
                    downloadJobSummaryPdf(job, activities).catch(() =>
                      notify("The job summary could not be created. Please try again."),
                    )
                  }}
                >
                  Download job summary (PDF)
                </button>
                <button
                  onClick={() => {
                    void navigator.clipboard?.writeText(job.id)
                    notify(`${job.id} copied to the clipboard`)
                    setActionsOpen(false)
                  }}
                >
                  Copy job number
                </button>
                <button
                  onClick={() => {
                    if (window.confirm(`Mark ${job.id} as completed?`))
                      onMove("Completed / Paid")
                    setActionsOpen(false)
                  }}
                >
                  Mark completed
                </button>
              </div>
            )}
          </div>
        </div>
        <div className="job-details-meta">
          <div>
            <span>Project Manager</span>
            <strong>{job.manager}</strong>
          </div>
          <div>
            <span>Assigned Technician</span>
            <strong>{job.technicians}</strong>
          </div>
          <div>
            <span>Scheduled</span>
            <strong>{job.scheduled}</strong>
          </div>
          <div>
            <span>Estimate</span>
            <strong>{formatCurrency(job.estimate)}</strong>
          </div>
        </div>
      </section>

      <div className="job-details-tabs">
        {jobDetailTabs.map((item) => (
          <button
            className={tab === item ? "active" : ""}
            key={item}
            onClick={() => onTab(item)}
          >
            {item}
          </button>
        ))}
      </div>

      <section className="job-details-content">
        {tab === "Overview" && (
          <div className="job-overview-grid">
            <div className="form-section">
              <div className="section-title">
                <div>
                  <h3>Job information</h3>
                  <p>Core client, property, assignment, and scope details.</p>
                </div>
                {!editing && (
                  <button
                    className="text-button"
                    onClick={() => setEditing(true)}
                  >
                    Edit details
                  </button>
                )}
              </div>
              <div className="form-grid">
                <label>
                  Client name
                  <input
                    disabled={!editing}
                    value={draft.client}
                    onChange={(event) => update("client", event.target.value)}
                  />
                </label>
                <label>
                  Job type
                  <select
                    disabled={!editing}
                    value={draft.type}
                    onChange={(event) => update("type", event.target.value)}
                  >
                    <option>Water</option>
                    <option>Fire</option>
                    <option>Mold</option>
                    <option>Storm</option>
                  </select>
                </label>
                <label className="span-2">
                  Property address
                  <input
                    disabled={!editing}
                    value={draft.address}
                    onChange={(event) => update("address", event.target.value)}
                  />
                </label>
                <label>
                  Current status
                  <select
                    disabled={!editing}
                    value={draft.stage}
                    onChange={(event) => update("stage", event.target.value)}
                  >
                    {stages.map((stage) => (
                      <option key={stage}>{stage}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Project manager
                  <PersonSelect
                    disabled={!editing}
                    value={draft.manager}
                    options={people.managers}
                    onChange={(value) => update("manager", value)}
                  />
                </label>
                <div className="span-2 picker-field">
                  <span>Assigned technicians</span>
                  <TechnicianPicker
                    disabled={!editing}
                    value={draft.technicians}
                    options={people.technicians}
                    onChange={(value) => update("technicians", value)}
                  />
                </div>
                {customFields
                  .filter((field) => field.recordType === "Job")
                  .map((field) => (
                    <label key={field.id}>
                      {field.label}
                      {field.required ? " *" : ""}
                      <input
                        disabled={!editing}
                        value={draft.customFields?.[field.id] || ""}
                        onChange={(event) =>
                          setDraft((current) => ({
                            ...current,
                            customFields: {
                              ...current.customFields,
                              [field.id]: event.target.value,
                            },
                          }))
                        }
                      />
                    </label>
                  ))}
                <label className="span-2">
                  Scope of work
                  <textarea
                    disabled={!editing}
                    rows={4}
                    value={draft.description}
                    onChange={(event) =>
                      update("description", event.target.value)
                    }
                  />
                </label>
              </div>
              {editing && (
                <div className="overview-save">
                  <button
                    className="button secondary"
                    onClick={() => {
                      setDraft(job)
                      setEditing(false)
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    className="button primary"
                    onClick={() => {
                      onSave(draft)
                      if (draft.stage !== job.stage) onMove(draft.stage)
                      setEditing(false)
                    }}
                  >
                    Save changes
                  </button>
                </div>
              )}
            </div>
            <InfoSection
              title="Claim & financial summary"
              rows={[
                ["Claim number", draft.claim],
                ["Insurance carrier", draft.carrier],
                ["Current estimate", formatCurrency(draft.estimate)],
                ["Amount collected", formatCurrency(draft.paid)],
                ["Outstanding", formatCurrency(draft.estimate - draft.paid)],
              ]}
            />
            <InfoSection
              title="Insurance & adjuster"
              rows={[
                ["Policy number", client?.policy || "Not provided"],
                ["Deductible", client ? formatCurrency(client.deductible) : "Not provided"],
                ["Adjuster", client?.adjuster || "Not assigned"],
                ["Adjuster phone", client?.adjusterPhone || "Not provided"],
                ["Adjuster email", client?.adjusterEmail || "Not provided"],
              ]}
            />
          </div>
        )}
        {tab === "Materials Used" && (
          <ResourcesCostsTab
            record={resource}
            role={role}
            focus="materials"
            onSave={onSaveResource}
          />
        )}
        {tab === "Equipment Used" && (
          <ResourcesCostsTab
            record={resource}
            role={role}
            focus="equipment"
            onSave={onSaveResource}
          />
        )}
        {tab === "Vehicles Used" && (
          <ResourcesCostsTab
            record={resource}
            role={role}
            focus="vehicles"
            onSave={onSaveResource}
          />
        )}
        {tab === "Receipts & Expenses" &&
          (role === "Admin / Management" ? (
            <ResourcesCostsTab
              record={resource}
              role={role}
              focus="receipts"
              onSave={onSaveResource}
              onUploadReceipts={onUploadReceipts}
            />
          ) : (
            <div className="empty-module">
              <ShieldCheck size={25} />
              <h3>Receipt expenses are restricted</h3>
              <p>
                Office project managers can view resource totals, while receipt
                uploads and extracted purchase details are admin-only.
              </p>
            </div>
          ))}
        {tab === "Payments" && <JobPaymentsTab key={job.id} jobId={job.id} notify={notify} onChanged={onActivity} />}
        {tab === "Subcontractors" && (
          <div className="job-subcontractor-panel">
            <InfoSection
              title="Assigned subcontractor"
              rows={[
                ["Company", draft.subcontractor],
                ["Payment status", draft.subStatus],
                ["Outstanding balance", formatCurrency(draft.subOutstanding)],
              ]}
            />
          </div>
        )}
        {tab === "Photos & Documents" && (
          <div className="job-file-summary">
            <EmptyTab
              icon={<Camera size={24} />}
              title={`${photoCount} property photos`}
              text="Damage, equipment placement, progress, and completion photos linked to this job."
              actionLabel="Open photos"
              onAction={onOpenModule && (() => onOpenModule("Property Photos"))}
            />
            <EmptyTab
              icon={<FileText size={24} />}
              title={`${documentCount} linked documents`}
              text="Authorizations, estimates, scopes, invoices, and claim correspondence."
              actionLabel="Open documents"
              onAction={onOpenModule && (() => onOpenModule("Document Vault & E-Sign"))}
            />
          </div>
        )}
        {tab === "Dry Log" && dryLog}
        {tab === "Activity Log" && (
          <div className="timeline job-activity">
            {activities.length ? (
              activities.map((entry) => (
                <TimelineItem
                  key={entry.id}
                  title={entry.action}
                  meta={`${entry.user} · ${entry.timestamp}`}
                />
              ))
            ) : (
              <TimelineItem
                title="No activity recorded yet"
                meta={`Last updated ${draft.updated}`}
              />
            )}
          </div>
        )}
      </section>
    </div>
  )
}
