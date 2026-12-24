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
import { minutesOf, shortDate, today } from "@/lib/calendarDates"
import { TechnicianJobDrawer } from "@/features/portals/technician/TechnicianJobDrawer"
import { TechnicianPhotos } from "@/features/portals/technician/TechnicianPhotos"
import type { CalendarEvent } from "@/types/calendar"
import type { Job } from "@/types/job"
import type { PhotoCategory, PropertyPhoto } from "@/types/photo"
import type { JobResourceRecord } from "@/types/resources"
import type { AppNotification } from "@/types/notification"
import { usePathTab } from "@/lib/router"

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
  onChangePassword,
  onSavePhone,
  notifications,
  onReadNotifications,
  onProgress,
  onPhoto,
  notify,
  user,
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
  onChangePassword: (current: string, next: string) => Promise<boolean>
  onSavePhone: (phone: string) => Promise<boolean>
  notifications: AppNotification[]
  onReadNotifications: () => void
  onProgress: (id: string, note: string) => void
  onPhoto: (jobId: string, category: PhotoCategory) => void
  notify: (message: string) => void
  /** Signed-in technician. */
  user: { name: string; initials: string; email: string; phone: string }
}) {
  // The open tab lives in the address (/schedule, /photos …) so a reload stays on it.
  const [active, setActive] = usePathTab(technicianNav.map((item) => item.label), "My Jobs")
  const [selected, setSelected] = useState<Job | null>(null)
  // The server only returns this technician's jobs and events.
  const assigned = jobs
  const schedule = events
  const now = today()
  const upcoming = events
    .filter((event) => event.date >= now)
    .sort((a, b) => a.date.localeCompare(b.date) || minutesOf(a.start) - minutesOf(b.start))
  const upcomingCount = upcoming.length
  const next = upcoming[0]
  const hour = new Date().getHours()
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening"
  const firstName = user.name.split(" ")[0]
  return (
    <PortalShell
      role="Technician"
      identity={user.name}
      subtitle="Field Technician"
      initials={user.initials}
      nav={technicianNav}
      active={active}
      onNav={setActive}
      onSwitchRole={onSwitchRole}
      notifications={notifications}
      onReadNotifications={onReadNotifications}
    >
      {active === "My Jobs" && (
        <>
          <PortalHeading
            eyebrow="Field assignments"
            title={`${greeting}, ${firstName}`}
            description={`${assigned.length} assigned job${assigned.length === 1 ? "" : "s"} · ${upcomingCount} upcoming schedule item${upcomingCount === 1 ? "" : "s"}`}
          />
          <div className="field-alert">
            <Clock3 size={17} />
            <div>
              {next ? (
                <>
                  <strong>
                    Next arrival · {next.date === now ? "Today" : shortDate(next.date)}, {next.start}
                  </strong>
                  <span>
                    {next.jobId} at {next.address}
                  </span>
                </>
              ) : (
                <>
                  <strong>No upcoming visits</strong>
                  <span>New assignments appear here and in your schedule.</span>
                </>
              )}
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
          notifications={notifications}
          onRead={onReadNotifications}
        />
      )}
      {active === "Dry Logs" && (
        <TechnicianDryLogs
          jobs={assigned}
          clients={clients}
          dryLogs={dryLogs}
          userName={user.name}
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
          name={user.name}
          role="Field Technician"
          phone={user.phone}
          email={user.email}
          onSwitchRole={onSwitchRole}
          onChangePassword={onChangePassword}
          onSavePhone={onSavePhone}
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
