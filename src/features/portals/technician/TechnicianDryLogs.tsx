import { useState } from "react"
import { ArrowLeft, ChevronRight, Droplets, MapPin } from "lucide-react"
import { PortalHeading } from "@/features/portals/shared/PortalHeading"
import { DryLogWorkspace } from "@/features/dry-log/DryLogWorkspace"
import type { DryLogsState } from "@/features/dry-log/useDryLogs"
import { countReadings } from "@/lib/dryLog"
import type { Client } from "@/types/client"
import type { Job } from "@/types/job"

/** Technician portal: pick one of the assigned jobs, then fill in its dry log on site. */
export function TechnicianDryLogs({
  jobs,
  clients,
  dryLogs,
  userName,
  onAudit,
  notify,
}: {
  jobs: Job[]
  clients: Client[]
  dryLogs: DryLogsState
  userName: string
  onAudit: (action: string, jobId: string) => void
  notify: (message: string) => void
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const selected = jobs.find((job) => job.id === selectedId)

  if (selected)
    return (
      <>
        <button className="job-back" onClick={() => setSelectedId(null)}>
          <ArrowLeft size={16} /> All dry logs
        </button>
        <PortalHeading
          eyebrow={`${selected.id} · ${selected.type} loss`}
          title={`Dry log — ${selected.client}`}
          description={selected.address}
        />
        <DryLogWorkspace
          job={selected}
          client={clients.find((client) => client.name === selected.client)}
          dryLogs={dryLogs}
          userName={userName}
          onAudit={(action) => onAudit(action, selected.id)}
          notify={notify}
        />
      </>
    )

  return (
    <>
      <PortalHeading
        eyebrow="Drying"
        title="Dry logs"
        description="Daily drying records for your assigned jobs. Changes save automatically."
      />
      <div className="dl-job-list">
        {jobs.map((job) => {
          const log = dryLogs.logs[job.id]
          const counts = log ? countReadings(log.content) : null
          return (
            <button key={job.id} onClick={() => setSelectedId(job.id)}>
              <Droplets size={20} />
              <span>
                <strong>
                  {job.id} · {job.client}
                </strong>
                <small>
                  <MapPin size={12} /> {job.address}
                </small>
                <em>
                  {counts
                    ? `${counts.levels} levels · ${counts.rooms} rooms · ${counts.readings} readings`
                    : "Not started"}
                </em>
              </span>
              <ChevronRight size={18} />
            </button>
          )
        })}
      </div>
    </>
  )
}
