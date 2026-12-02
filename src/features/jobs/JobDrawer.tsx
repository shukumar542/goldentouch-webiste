import { useState } from "react"
import { Camera, FileText, X } from "lucide-react"
import { EmptyTab } from "@/components/ui/EmptyTab"
import { InfoSection } from "@/components/ui/InfoSection"
import { TimelineItem } from "@/components/ui/TimelineItem"
import { ResourcesCostsTab } from "@/features/resources/ResourcesCostsTab"
import { formatCurrency } from "@/lib/format"
import type { DemoRole } from "@/types/auth"
import type { Job, Stage } from "@/types/job"
import type { JobResourceRecord } from "@/types/resources"
import type { AuditEntry, CustomFieldDefinition } from "@/types/settings"

const drawerTabs = [
  "General Details",
  "Resources & Costs",
  "Insurance / Adjuster Info",
  "Estimates",
  "Subcontractors",
  "Photos",
  "Documents",
  "Activity / Audit History",
]

function JobDrawer({
  job,
  stages,
  customFields,
  activities,
  role,
  resource,
  onSaveResource,
  tab,
  onTab,
  onClose,
  onMove,
  onSave,
}: {
  job: Job
  stages: string[]
  customFields: CustomFieldDefinition[]
  activities: AuditEntry[]
  role: DemoRole
  resource: JobResourceRecord
  onSaveResource: (record: JobResourceRecord, action: string) => void
  tab: string
  onTab: (tab: string) => void
  onClose: () => void
  onMove: (stage: Stage) => void
  onSave: (job: Job) => void
}) {
  const [draft, setDraft] = useState(job)
  const update = (key: keyof Job, value: string | number) =>
    setDraft((current) => ({ ...current, [key]: value }))
  return (
    <div className="drawer-layer">
      <button
        className="drawer-scrim"
        aria-label="Close job details"
        onClick={onClose}
      />
      <aside
        className={`drawer ${
          tab === "Resources & Costs" ? "resource-drawer" : ""
        }`}
      >
        <div className="drawer-head">
          <div>
            <span className="job-number">{job.id}</span>
            <h2>{job.client}</h2>
            <p>{job.address}</p>
          </div>
          <button className="icon-button" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <div className="drawer-summary">
          <label>
            Current stage
            <select
              value={draft.stage}
              onChange={(event) => {
                update("stage", event.target.value)
                onMove(event.target.value as Stage)
              }}
            >
              {stages.map((stage) => (
                <option key={stage}>{stage}</option>
              ))}
            </select>
          </label>
          <div>
            <span>Priority</span>
            <strong className={`priority ${draft.priority.toLowerCase()}`}>
              {draft.priority}
            </strong>
          </div>
          <div>
            <span>Estimate</span>
            <strong>{formatCurrency(draft.estimate)}</strong>
          </div>
        </div>
        <div className="drawer-tabs">
          {drawerTabs.map((item) => (
            <button
              className={tab === item ? "active" : ""}
              key={item}
              onClick={() => onTab(item)}
            >
              {item}
            </button>
          ))}
        </div>
        <div className="drawer-content">
          {tab === "General Details" && (
            <div className="form-section">
              <div className="section-title">
                <div>
                  <h3>Job information</h3>
                  <p>Core job and property details.</p>
                </div>
              </div>
              <div className="form-grid">
                <label>
                  Client name
                  <input
                    value={draft.client}
                    onChange={(event) => update("client", event.target.value)}
                  />
                </label>
                <label>
                  Job type
                  <select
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
                    value={draft.address}
                    onChange={(event) => update("address", event.target.value)}
                  />
                </label>
                {customFields
                  .filter((field) => field.recordType === "Job")
                  .map((field) => (
                    <label key={field.id}>
                      {field.label}
                      {field.required ? " *" : ""}
                      <input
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
                <label>
                  Client phone
                  <input
                    value={draft.phone}
                    onChange={(event) => update("phone", event.target.value)}
                  />
                </label>
                <label>
                  Project manager
                  <input
                    value={draft.manager}
                    onChange={(event) => update("manager", event.target.value)}
                  />
                </label>
                <label className="span-2">
                  Scope of work
                  <textarea
                    rows={4}
                    value={draft.description}
                    onChange={(event) =>
                      update("description", event.target.value)
                    }
                  />
                </label>
              </div>
            </div>
          )}
          {tab === "Resources & Costs" && (
            <ResourcesCostsTab
              record={resource}
              role={role}
              onSave={onSaveResource}
            />
          )}
          {tab === "Insurance / Adjuster Info" && (
            <InfoSection
              title="Insurance claim"
              rows={[
                ["Insurance carrier", draft.carrier],
                ["Claim number", draft.claim],
                ["Adjuster", "Lauren Whitaker"],
                ["Adjuster phone", "(404) 555-0170"],
                ["Policy number", "HO-44-208194"],
                ["Deductible", "$2,500"],
              ]}
            />
          )}
          {tab === "Estimates" && (
            <InfoSection
              title="Estimate summary"
              rows={[
                ["Current estimate", formatCurrency(draft.estimate)],
                ["Amount collected", formatCurrency(draft.paid)],
                ["Outstanding", formatCurrency(draft.estimate - draft.paid)],
                [
                  "Status",
                  draft.paid >= draft.estimate
                    ? "Paid in full"
                    : draft.paid > 0
                      ? "Partially paid"
                      : "Pending payment",
                ],
              ]}
            />
          )}
          {tab === "Subcontractors" && (
            <InfoSection
              title="Assigned subcontractor"
              rows={[
                ["Company", draft.subcontractor],
                ["Payment status", draft.subStatus],
                ["Outstanding balance", formatCurrency(draft.subOutstanding)],
                ["Assigned scope", "Specialty trade work per approved scope"],
              ]}
            />
          )}
          {tab === "Photos" && (
            <EmptyTab
              icon={<Camera size={24} />}
              title="12 property photos"
              text="Initial damage, equipment placement, and completion photos will be managed here."
            />
          )}
          {tab === "Documents" && (
            <EmptyTab
              icon={<FileText size={24} />}
              title="4 linked documents"
              text="Authorization of Work, estimate, scope, and claim correspondence."
            />
          )}
          {tab === "Activity / Audit History" && (
            <div className="timeline">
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
                  title="Job record created"
                  meta={`Marcus Reed · ${draft.updated}`}
                />
              )}
            </div>
          )}
        </div>
        <div className="drawer-footer">
          <button className="button secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="button primary" onClick={() => onSave(draft)}>
            Save changes
          </button>
        </div>
      </aside>
    </div>
  )
}
