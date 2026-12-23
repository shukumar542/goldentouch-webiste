import { useState } from "react"
import { Building2, ChevronRight, Mail, Pencil, Phone, X } from "lucide-react"
import { InfoSection } from "@/components/ui/InfoSection"
import { TimelineItem } from "@/components/ui/TimelineItem"
import { formatCurrency } from "@/lib/format"
import type { Client } from "@/types/client"
import type { Job } from "@/types/job"
import type { CustomFieldDefinition } from "@/types/settings"

export function ClientDrawer({
  client,
  jobs,
  customFields = [],
  onClose,
  onEdit,
}: {
  client: Client
  jobs: Job[]
  customFields?: CustomFieldDefinition[]
  onClose: () => void
  onEdit: () => void
}) {
  const [tab, setTab] = useState("Profile")
  return (
    <div className="drawer-layer">
      <button
        className="drawer-scrim"
        aria-label="Close client"
        onClick={onClose}
      />
      <aside className="drawer">
        <div className="drawer-head">
          <div className="drawer-identity">
            <div className="client-avatar large">
              {client.name
                .split(" ")
                .map((word) => word[0])
                .join("")}
            </div>
            <div>
              <span className="job-number">{client.id}</span>
              <h2>{client.name}</h2>
              <p>{client.address}</p>
            </div>
          </div>
          <button className="icon-button" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <div className="contact-strip">
          <a href={`tel:${client.phone}`}>
            <Phone size={14} />
            {client.phone}
          </a>
          <a href={`mailto:${client.email}`}>
            <Mail size={14} />
            {client.email}
          </a>
        </div>
        <div className="drawer-tabs">
          {["Profile", "Insurance & Adjuster", "Linked Jobs", "Activity"].map(
            (item) => (
              <button
                className={tab === item ? "active" : ""}
                key={item}
                onClick={() => setTab(item)}
              >
                {item}
              </button>
            ),
          )}
        </div>
        <div className="drawer-content">
          {tab === "Profile" && (
            <>
              <InfoSection
                title="Client profile"
                rows={[
                  ["Primary phone", client.phone],
                  ["Alternate phone", client.alternatePhone || "Not provided"],
                  ["Email address", client.email],
                  ["Damaged property", client.address],
                  ["Billing address", client.billingAddress],
                ]}
              />
              {customFields.some((field) => field.recordType === "Client") && (
                <div className="spaced-info">
                  <InfoSection
                    title="Other details"
                    rows={customFields
                      .filter((field) => field.recordType === "Client")
                      .map((field) => [field.label, client.customFields?.[field.id] || "Not provided"])}
                  />
                </div>
              )}
            </>
          )}
          {tab === "Insurance & Adjuster" && (
            <>
              <InfoSection
                title="Insurance claim"
                rows={[
                  ["Insurance company", client.carrier],
                  ["Policy number", client.policy],
                  ["Claim number", client.claim],
                  ["Deductible", formatCurrency(client.deductible)],
                  ["Coverage limit", formatCurrency(client.coverage)],
                ]}
              />
              <div className="spaced-info">
                <InfoSection
                  title="Adjuster"
                  rows={[
                    ["Adjuster name", client.adjuster],
                    ["Direct phone", client.adjusterPhone],
                    ["Email", client.adjusterEmail],
                    ["Field notes", client.notes],
                  ]}
                />
              </div>
            </>
          )}
          {tab === "Linked Jobs" && (
            <div className="linked-list">
              {jobs.map((job) => (
                <div key={job.id}>
                  <div className={`type-icon ${job.type.toLowerCase()}`}>
                    <Building2 size={16} />
                  </div>
                  <div>
                    <strong>
                      {job.id} · {job.type} restoration
                    </strong>
                    <span>
                      {job.stage} · {formatCurrency(job.estimate)}
                    </span>
                  </div>
                  <ChevronRight size={16} />
                </div>
              ))}
            </div>
          )}
          {tab === "Activity" && (
            <div className="phase-timeline">
              <TimelineItem
                title="Client record last updated"
                meta={client.lastActivity}
              />
              {jobs.map((job) => (
                <TimelineItem
                  key={job.id}
                  title={`${job.id} · ${job.stage}`}
                  meta={`Job updated ${job.updated}`}
                />
              ))}
            </div>
          )}
        </div>
        <div className="drawer-footer">
          <button className="button secondary" onClick={onClose}>
            Close
          </button>
          <button className="button primary" onClick={onEdit}>
            <Pencil size={15} /> Edit client
          </button>
        </div>
      </aside>
    </div>
  )
}
