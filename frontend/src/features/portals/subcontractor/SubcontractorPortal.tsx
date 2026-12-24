import { useState } from "react"
import {
  BriefcaseBusiness,
  CalendarDays,
  Camera,
  Check,
  ChevronRight,
  CircleDollarSign,
  FileSpreadsheet,
  MapPin,
  ShieldCheck,
  User,
} from "lucide-react"
import { PortalHeading } from "@/features/portals/shared/PortalHeading"
import { PortalProfile } from "@/features/portals/shared/PortalProfile"
import { PortalShell } from "@/features/portals/shared/PortalShell"
import { PartnerJobDrawer } from "@/features/portals/subcontractor/PartnerJobDrawer"
import { getTierTotals } from "@/lib/subcontractorPayments"
import { PortalSchedule } from "@/features/portals/technician/PortalSchedule"
import { SubcontractorSheet } from "@/features/subcontractor-sheet/SubcontractorSheet"
import type { SubcontractorSheetState } from "@/features/subcontractor-sheet/useSubcontractorSheet"
import { formatCurrency } from "@/lib/format"
import type { CalendarEvent } from "@/types/calendar"
import type { Job } from "@/types/job"
import type { PropertyPhoto } from "@/types/photo"
import type { Subcontractor } from "@/types/subcontractor"
import type { AppNotification } from "@/types/notification"
import { plural } from "@/lib/plural"
import { usePathTab } from "@/lib/router"

const subcontractorNav = [
  { label: "Assigned Jobs", icon: <BriefcaseBusiness size={18} /> },
  { label: "Schedule", icon: <CalendarDays size={18} /> },
  { label: "Payments", icon: <CircleDollarSign size={18} /> },
  { label: "Purchase Spreadsheet", icon: <FileSpreadsheet size={18} /> },
  { label: "Photos / Progress", icon: <Camera size={18} /> },
  { label: "Profile", icon: <User size={18} /> },
]

export function SubcontractorPortal({
  subcontractor,
  jobs,
  events,
  photos,
  sheet,
  onSwitchRole,
  onChangePassword,
  onProgress,
  notifications,
  onReadNotifications,
  notify,
  onUploadPhotos,
}: {
  subcontractor: Subcontractor
  jobs: Job[]
  events: CalendarEvent[]
  photos: PropertyPhoto[]
  sheet: SubcontractorSheetState
  onSwitchRole: () => void
  onChangePassword: (current: string, next: string) => Promise<boolean>
  /** Adds a work-progress note to the job's activity. */
  onProgress: (jobId: string, note: string) => Promise<boolean>
  notifications: AppNotification[]
  onReadNotifications: () => void
  notify: (message: string) => void
  /** Opens the file picker and uploads progress photos to the job. */
  onUploadPhotos?: (jobId: string) => void
}) {
  // The open tab lives in the address (/schedule, /photos …) so a reload stays on it.
  const [active, setActive] = usePathTab(subcontractorNav.map((item) => item.label), "Assigned Jobs")
  const [uploadJob, setUploadJob] = useState("")
  const [selected, setSelected] = useState<Job | null>(null)
  const assigned = jobs.filter((job) => subcontractor.jobIds.includes(job.id))
  const schedule = events.filter((event) =>
    event.subcontractors.includes(subcontractor.name),
  )
  const amounts = getTierTotals(subcontractor)
  return (
    <PortalShell
      role="Subcontractor"
      identity={subcontractor.name}
      subtitle={subcontractor.trade}
      initials="PR"
      nav={subcontractorNav}
      active={active}
      onNav={setActive}
      onSwitchRole={onSwitchRole}
      notifications={notifications}
      onReadNotifications={onReadNotifications}
    >
      {active === "Assigned Jobs" && (
        <>
          <PortalHeading
            eyebrow="Authorized assignments"
            title="Assigned jobs"
            description={`${plural(assigned.length, "job")} visible to ${subcontractor.name}`}
          />
          <div className="permission-banner">
            <ShieldCheck size={16} />
            <span>
              You can only view jobs assigned to your company. Internal claim
              and company financial data are hidden.
            </span>
          </div>
          <div className="partner-job-grid">
            {assigned.map((job) => (
              <article key={job.id} onClick={() => setSelected(job)}>
                <div className="partner-job-head">
                  <span>{job.id}</span>
                  <strong>{job.stage}</strong>
                </div>
                <h3>{job.client}</h3>
                <p>
                  <MapPin size={13} />
                  {job.address}
                </p>
                <div>
                  <span>Work details</span>
                  <strong>{job.description}</strong>
                </div>
                <footer>
                  <span>
                    <CalendarDays size={13} />
                    {job.scheduled}
                  </span>
                  <ChevronRight size={16} />
                </footer>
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
      {active === "Payments" && (
        <>
          <PortalHeading
            eyebrow="Contract payments"
            title="Payment schedule"
            description="Only your agreed contract and payment progress are shown."
          />
          <div className="portal-payment-summary">
            <div>
              <span>Agreed contract total</span>
              <strong>{formatCurrency(subcontractor.contractTotal)}</strong>
            </div>
            <div>
              <span>Total paid</span>
              <strong>{formatCurrency(amounts.paid)}</strong>
            </div>
            <div>
              <span>Remaining balance</span>
              <strong>
                {formatCurrency(subcontractor.contractTotal - amounts.paid)}
              </strong>
            </div>
          </div>
          <div className="portal-tier-list">
            {subcontractor.tiers.map((tier, index) => (
              <article className={tier.paid ? "paid" : ""} key={tier.label}>
                <div className="portal-tier-number">
                  {tier.paid ? <Check size={16} /> : index + 1}
                </div>
                <div>
                  <strong>
                    Tier {index + 1} · {tier.label}
                  </strong>
                  <span>{tier.percent}% of contract</span>
                </div>
                <div>
                  <strong>{formatCurrency(amounts.amounts[index])}</strong>
                  <span>
                    {tier.paid ? `Paid ${tier.date}` : "Payment outstanding"}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </>
      )}
      {active === "Purchase Spreadsheet" && (
        <>
          <PortalHeading
            eyebrow="Receipts"
            title="My purchase spreadsheet"
            description="Upload a receipt and its items are added to your spreadsheet automatically."
          />
          <SubcontractorSheet
            subcontractors={[subcontractor]}
            lockedSubcontractorId={subcontractor.id}
            receipts={sheet.receipts}
            purchases={sheet.purchases}
            jobIds={subcontractor.jobIds}
            canOpenJob={(jobId) => subcontractor.jobIds.includes(jobId)}
            onOpenJob={(jobId) =>
              setSelected(jobs.find((job) => job.id === jobId) ?? null)
            }
            onUpload={sheet.uploadReceipts}
            onSetJob={sheet.setPurchaseJob}
            notify={notify}
          />
        </>
      )}
      {active === "Photos / Progress" && (
        <>
          <PortalHeading
            eyebrow="Work documentation"
            title="Photos & progress"
            description="Upload authorized progress records for assigned jobs only."
          />
          <label className="partner-upload-job">
            Job
            <select
              value={uploadJob || assigned[0]?.id || ""}
              onChange={(event) => setUploadJob(event.target.value)}
            >
              {assigned.map((job) => (
                <option key={job.id} value={job.id}>
                  {job.id} · {job.client}
                </option>
              ))}
            </select>
          </label>
          <button
            className="partner-upload"
            disabled={!assigned.length}
            onClick={() => {
              const jobId = uploadJob || assigned[0]?.id
              if (jobId && onUploadPhotos) onUploadPhotos(jobId)
              else notify("No assigned job to upload to")
            }}
          >
            <Camera size={24} />
            <strong>Add progress photos</strong>
            <span>Choose from camera or device</span>
          </button>
          <div className="portal-photo-grid">
            {photos
              .filter((photo) => assigned.some((job) => job.id === photo.jobId))
              .map((photo) => (
                <article key={photo.id}>
                  <img src={photo.url} alt={photo.caption} />
                  <div>
                    <strong>{photo.caption}</strong>
                    <span>{photo.jobId}</span>
                  </div>
                </article>
              ))}
          </div>
        </>
      )}
      {active === "Profile" && (
        <PortalProfile
          name={subcontractor.name}
          role={subcontractor.trade}
          phone={subcontractor.phone}
          email={subcontractor.email}
          onSwitchRole={onSwitchRole}
          onChangePassword={onChangePassword}
        />
      )}
      {selected && (
        <PartnerJobDrawer
          job={selected}
          subcontractor={subcontractor}
          onClose={() => setSelected(null)}
          onProgress={(note) => onProgress(selected.id, note)}
        />
      )}
    </PortalShell>
  )
}
