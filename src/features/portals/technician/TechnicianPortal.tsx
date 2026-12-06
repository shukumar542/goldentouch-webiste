import { useState } from "react"
import {
  Bell,
  BriefcaseBusiness,
  CalendarDays,
  Camera,
  Clock3,
  MapPin,
  Droplets,
  Truck,
  User,
} from "lucide-react"
import type { DryLogsState } from "@/features/dry-log/useDryLogs"
import { TechnicianDryLogs } from "@/features/portals/technician/TechnicianDryLogs"
import type { Client } from "@/types/client"
import { VehicleCheckSheet } from "@/features/vehicle-check/VehicleCheckSheet"
import type { VehicleChecksState } from "@/features/vehicle-check/useVehicleChecks"
import { PortalHeading } from "@/features/portals/shared/PortalHeading"
import { PortalNotifications } from "@/features/portals/shared/PortalNotifications"
import { PortalProfile } from "@/features/portals/shared/PortalProfile"
import { PortalShell } from "@/features/portals/shared/PortalShell"
import { PortalSchedule } from "@/features/portals/technician/PortalSchedule"
import { TechnicianJobDrawer } from "@/features/portals/technician/TechnicianJobDrawer"
import { TechnicianPhotos } from "@/features/portals/technician/TechnicianPhotos"
import type { CalendarEvent } from "@/types/calendar"
import type { Job } from "@/types/job"
import type { PhotoCategory, PropertyPhoto } from "@/types/photo"
import type { JobResourceRecord } from "@/types/resources"

const technicianNav = [
  { label: "My Jobs", icon: <BriefcaseBusiness size={18} /> },
  { label: "Schedule", icon: <CalendarDays size={18} /> },
  { label: "Photos", icon: <Camera size={18} /> },
  { label: "Dry Logs", icon: <Droplets size={18} /> },
  { label: "Vehicle Check", icon: <Truck size={18} /> },
  { label: "Notifications", icon: <Bell size={18} /> },
  { label: "Profile", icon: <User size={18} /> },
]

export function TechnicianPortal({
  jobs,
  events,
  photos,
  resources,
  vehicleChecks,
  clients,
  dryLogs,
  onAudit,
  onSaveResource,
  onSwitchRole,
  onProgress,
  onPhoto,
  notify,
}: {
  jobs: Job[]
  events: CalendarEvent[]
  photos: PropertyPhoto[]
  resources: JobResourceRecord[]
  vehicleChecks: VehicleChecksState
  clients: Client[]
  dryLogs: DryLogsState
  onAudit: (action: string, jobId: string) => void
  onSaveResource: (record: JobResourceRecord, action: string) => void
  onSwitchRole: () => void
  onProgress: (id: string, note: string) => void
  onPhoto: (jobId: string, category: PhotoCategory) => void
  notify: (message: string) => void
}) {
  const [active, setActive] = useState("My Jobs")
  const [selected, setSelected] = useState<Job | null>(null)
  const assigned = jobs.filter((job) => job.technicians.includes("J. Foster"))
  const schedule = events.filter((event) =>
    event.technicians.includes("J. Foster"),
  )
  return (
    <PortalShell
      role="Technician"
      identity="Jamie Foster"
      subtitle="Field Technician"
      initials="JF"
      nav={technicianNav}
      active={active}
      onNav={setActive}
      onSwitchRole={onSwitchRole}
    >
      {active === "My Jobs" && (
        <>
          <PortalHeading
            eyebrow="Field assignments"
            title="Good morning, Jamie"
            description={`${assigned.length} assigned jobs · ${schedule.length} upcoming schedule items`}
          />
          <div className="field-alert">
            <Clock3 size={17} />
            <div>
              <strong>Next arrival · 9:00 AM</strong>
              <span>GTR-1047 at 1197 Arbor Creek Way</span>
            </div>
            <button onClick={() => setActive("Schedule")}>View schedule</button>
          </div>
          <div className="mobile-job-list">
            {assigned.map((job) => (
              <article key={job.id} onClick={() => setSelected(job)}>
                <div className="mobile-job-top">
                  <span className={`portal-type ${job.type.toLowerCase()}`}>
                    {job.type}
                  </span>
                  <span className={`priority ${job.priority.toLowerCase()}`}>
                    {job.priority}
                  </span>
                </div>
                <span className="portal-job-id">{job.id}</span>
                <h3>{job.client}</h3>
                <p>
                  <MapPin size={13} />
                  {job.address}
                </p>
                <div className="mobile-job-meta">
                  <span>
                    <CalendarDays size={13} />
                    {job.scheduled}
                  </span>
                  <strong>{job.stage}</strong>
                </div>
              </article>
            ))}
          </div>
        </>
      )}
      {active === "Schedule" && (
        <PortalSchedule
          events={schedule}
          onOpen={(event) => {
            const job = jobs.find((item) => item.id === event.jobId)
            if (job) setSelected(job)
          }}
        />
      )}
      {active === "Photos" && (
        <TechnicianPhotos
          jobs={assigned}
          photos={photos.filter((photo) =>
            assigned.some((job) => job.id === photo.jobId),
          )}
          onPhoto={onPhoto}
        />
      )}
      {active === "Notifications" && (
        <PortalNotifications
          items={[
            [
              "Schedule updated",
              "GTR-1047 inspection moved to 9:00 AM.",
              "10 min ago",
            ],
            [
              "New assignment",
              "You were assigned to GTR-1048 water mitigation.",
              "1 hr ago",
            ],
            [
              "Photo request",
              "Add equipment placement photos for GTR-1043.",
              "Yesterday",
            ],
          ]}
        />
      )}
      {active === "Dry Logs" && (
        <TechnicianDryLogs
          jobs={assigned}
          clients={clients}
          dryLogs={dryLogs}
          userName="Jamie Foster"
          onAudit={onAudit}
          notify={notify}
        />
      )}
      {active === "Vehicle Check" && (
        <>
          <PortalHeading
            eyebrow="Fleet"
            title="Vehicle check"
            description="Add today's check and tick each item. Problems alert the office automatically."
          />
          <VehicleCheckSheet
            state={vehicleChecks}
            canManageLists={false}
            canDeleteRows={false}
            notify={notify}
          />
        </>
      )}
      {active === "Profile" && (
        <PortalProfile
          name="Jamie Foster"
          role="Field Technician"
          phone="(404) 555-0314"
          email="jamie.foster@goldentouch.example.com"
          onSwitchRole={onSwitchRole}
        />
      )}
      {selected && (
        <TechnicianJobDrawer
          job={selected}
          resource={
            resources.find((record) => record.jobId === selected.id) || {
              jobId: selected.id,
              equipment: [],
              materials: [],
              vehicles: [],
              receipts: [],
            }
          }
          onSaveResource={onSaveResource}
          onClose={() => setSelected(null)}
          onProgress={(note) => {
            onProgress(selected.id, note)
            setSelected(null)
          }}
          onPhoto={(category) => {
            onPhoto(selected.id, category)
            notify("Field photo added to the connected job gallery")
          }}
        />
      )}
    </PortalShell>
  )
}
