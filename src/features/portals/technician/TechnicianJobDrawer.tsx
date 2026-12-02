import { useState } from "react"
import { Camera, Navigation, Phone, Send, X } from "lucide-react"
import { InfoRows } from "@/components/ui/InfoRows"
import { FieldResourcesPanel } from "@/features/resources/FieldResourcesPanel"
import type { Job } from "@/types/job"
import type { PhotoCategory } from "@/types/photo"
import type { JobResourceRecord } from "@/types/resources"

export function TechnicianJobDrawer({
  job,
  resource,
  onSaveResource,
  onClose,
  onProgress,
  onPhoto,
}: {
  job: Job
  resource: JobResourceRecord
  onSaveResource: (record: JobResourceRecord, action: string) => void
  onClose: () => void
  onProgress: (note: string) => void
  onPhoto: (category: PhotoCategory) => void
}) {
  const [note, setNote] = useState("")
  return (
    <div className="portal-drawer-layer">
      <button
        className="drawer-scrim"
        aria-label="Close job"
        onClick={onClose}
      />
      <aside className="portal-drawer">
        <div className="portal-drawer-head">
          <div>
            <span>{job.id}</span>
            <h2>{job.client}</h2>
            <p>
              {job.type} restoration · {job.stage}
            </p>
          </div>
          <button onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <div className="field-quick-actions">
          <a href={`tel:${job.phone}`}>
            <Phone size={18} />
            <span>Call client</span>
          </a>
          <a
            href={`https://maps.google.com/?q=${encodeURIComponent(job.address)}`}
            target="_blank"
            rel="noreferrer"
          >
            <Navigation size={18} />
            <span>Open map</span>
          </a>
          <button
            onClick={() => onPhoto("Work-in-Progress / Equipment Placement")}
          >
            <Camera size={18} />
            <span>Add photo</span>
          </button>
        </div>
        <div className="portal-drawer-body">
          <InfoRows
            rows={[
              ["Property address", job.address],
              ["Scheduled", job.scheduled],
              ["Project manager", job.manager],
              ["Assigned team", job.technicians],
              ["Scope of work", job.description],
            ]}
          />
          <FieldResourcesPanel record={resource} onSave={onSaveResource} />
          <div className="field-note">
            <h3>Progress update</h3>
            <p>Add a field note and move the job into active progress.</p>
            <textarea
              rows={5}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Describe work completed, equipment status, or site conditions…"
            />
            <button
              className="button primary"
              disabled={!note}
              onClick={() => onProgress(note)}
            >
              <Send size={15} /> Submit Progress Update
            </button>
          </div>
        </div>
      </aside>
    </div>
  )
}
