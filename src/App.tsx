import { useMemo, useState } from "react"
import {
  CalendarDays,
  Check,
  Filter,
  LayoutDashboard,
  Plus,
  SlidersHorizontal,
  TableProperties,
} from "lucide-react"
import { Header } from "@/components/layout/Header"
import { Sidebar } from "@/components/layout/Sidebar"
import { defaultStages } from "@/constants/pipeline"
import { seedEvents } from "@/data/calendarEvents"
import { seedClients } from "@/data/clients"
import { seedDocuments } from "@/data/documents"
import { seedEstimates } from "@/data/estimates"
import { seedJobs } from "@/data/jobs"
import { seedPhotos } from "@/data/photos"
import { seedJobResources } from "@/data/resources"
import { seedAuditEntries, seedCustomFields } from "@/data/settings"
import { seedSubcontractors } from "@/data/subcontractors"
import { LoginScreen } from "@/features/auth/LoginScreen"
import { RoleChooser } from "@/features/auth/RoleChooser"
import { WorkCalendarModule } from "@/features/calendar/WorkCalendarModule"
import { ClientsModule } from "@/features/clients/ClientsModule"
import { Kpis } from "@/features/dashboard/Kpis"
import { ModulePreview } from "@/features/dashboard/ModulePreview"
import { DocumentsModule } from "@/features/documents/DocumentsModule"
import { EstimatesModule } from "@/features/estimates/EstimatesModule"
import { DryLogWorkspace } from "@/features/dry-log/DryLogWorkspace"
import { useDryLogs } from "@/features/dry-log/useDryLogs"
import { JobCalendarView } from "@/features/jobs/JobCalendarView"
import { JobDetailsPage } from "@/features/jobs/JobDetailsPage"
import { JobKanban } from "@/features/jobs/JobKanban"
import { JobTable } from "@/features/jobs/JobTable"
import { NewJobModal } from "@/features/jobs/NewJobModal"
import { PhotosModule } from "@/features/photos/PhotosModule"
import { ClientPortal } from "@/features/portals/client/ClientPortal"
import { SubcontractorPortal } from "@/features/portals/subcontractor/SubcontractorPortal"
import { TechnicianPortal } from "@/features/portals/technician/TechnicianPortal"
import { ReportPreview } from "@/features/reports/ReportPreview"
import { SettingsModule } from "@/features/settings/SettingsModule"
import { SubcontractorSheet } from "@/features/subcontractor-sheet/SubcontractorSheet"
import { useSubcontractorSheet } from "@/features/subcontractor-sheet/useSubcontractorSheet"
import { SubcontractorsModule } from "@/features/subcontractors/SubcontractorsModule"
import { useVehicleChecks } from "@/features/vehicle-check/useVehicleChecks"
import { VehicleCheckSheet } from "@/features/vehicle-check/VehicleCheckSheet"
import type { DemoRole } from "@/types/auth"
import type { CalendarEvent } from "@/types/calendar"
import type { DocumentStatus, VaultDocument } from "@/types/document"
import type { Job, JobType, Stage, ViewMode } from "@/types/job"
import type { PhotoCategory, PropertyPhoto } from "@/types/photo"
import type { AppNotification } from "@/types/notification"
import type { AuditEntry, CustomFieldDefinition } from "@/types/settings"

function App() {
  const [jobs, setJobs] = useState(seedJobs)
  const [clients, setClients] = useState(seedClients)
  const [estimates, setEstimates] = useState(seedEstimates)
  const [subcontractors, setSubcontractors] = useState(seedSubcontractors)
  const [photos, setPhotos] = useState(seedPhotos)
  const [documents, setDocuments] = useState(seedDocuments)
  const [events, setEvents] = useState(seedEvents)
  const [jobResources, setJobResources] = useState(seedJobResources)
  const subcontractorSheet = useSubcontractorSheet()
  const dryLogs = useDryLogs()
  const [notifications, setNotifications] = useState<AppNotification[]>([])
  const [pipelineStages, setPipelineStages] = useState<string[]>([
    ...defaultStages,
  ])
  const [customFields, setCustomFields] =
    useState<CustomFieldDefinition[]>(seedCustomFields)
  const [auditEntries, setAuditEntries] =
    useState<AuditEntry[]>(seedAuditEntries)
  const [role, setRole] = useState<DemoRole>("Admin / Management")
  const [authenticated, setAuthenticated] = useState(false)
  const [roleChooserOpen, setRoleChooserOpen] = useState(false)
  const [view, setView] = useState<ViewMode>("kanban")
  const [query, setQuery] = useState("")
  const [stageFilter, setStageFilter] = useState<Stage | "All stages">(
    "All stages",
  )
  const [typeFilter, setTypeFilter] = useState<JobType | "All types">(
    "All types",
  )
  const [selectedJob, setSelectedJob] = useState<Job | null>(null)
  const [detailTab, setDetailTab] = useState("Overview")
  const [newJobOpen, setNewJobOpen] = useState(false)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [activeNav, setActiveNav] = useState("Dashboard")
  const [toast, setToast] = useState("")
  const [calendarMonth, setCalendarMonth] = useState("June 2025")
  const [carrierFilter, setCarrierFilter] = useState("All carriers")
  const [paymentFilter, setPaymentFilter] = useState("All payments")
  const [subFilter, setSubFilter] = useState("All subcontractors")
  const [priorityFilter, setPriorityFilter] = useState("All priorities")
  const [reportPreviewOpen, setReportPreviewOpen] = useState(false)
  const currentUserName =
    role === "Technician / Field Team"
      ? "Jamie Foster"
      : role === "Admin / Management"
        ? "Marcus Reed"
        : "Elena Torres"
  const vehicleChecks = useVehicleChecks({
    onIssue: (entry, item) => {
      const vehicle = entry.vehicle || "A vehicle"
      setNotifications((current) => [
        {
          id: `NT-${Date.now()}`,
          title: `${vehicle} needs attention`,
          message: `${item.label} marked as a problem${entry.checkedBy ? ` by ${entry.checkedBy}` : ""} on ${entry.date}.`,
          time: "Just now",
          read: false,
        },
        ...current,
      ])
      logAudit(
        `Vehicle check problem: ${item.label}`,
        vehicle,
        "Vehicle check",
        currentUserName,
      )
      showToast("Problem recorded — the admin has been notified")
    },
  })
  const openJobById = (jobId: string) => {
    const job = jobs.find((item) => item.id === jobId)
    if (!job) return
    setActiveNav("Dashboard")
    openJob(job)
  }

  const filteredJobs = useMemo(() => {
    const term = query.toLowerCase()
    return jobs.filter((job) => {
      const matchesSearch = [job.id, job.client, job.address, job.claim].some(
        (value) => value.toLowerCase().includes(term),
      )
      const matchesStage =
        stageFilter === "All stages" || job.stage === stageFilter
      const matchesType = typeFilter === "All types" || job.type === typeFilter
      const matchesCarrier =
        carrierFilter === "All carriers" || job.carrier === carrierFilter
      const paymentState =
        job.paid >= job.estimate ? "Paid" : job.paid > 0 ? "Partial" : "Pending"
      const matchesPayment =
        paymentFilter === "All payments" || paymentState === paymentFilter
      const matchesSub =
        subFilter === "All subcontractors" || job.subcontractor === subFilter
      const matchesPriority =
        priorityFilter === "All priorities" || job.priority === priorityFilter
      return (
        matchesSearch &&
        matchesStage &&
        matchesType &&
        matchesCarrier &&
        matchesPayment &&
        matchesSub &&
        matchesPriority
      )
    })
  }, [
    jobs,
    query,
    stageFilter,
    typeFilter,
    carrierFilter,
    paymentFilter,
    subFilter,
    priorityFilter,
  ])

  const metrics = useMemo(
    () => ({
      active: jobs.filter((job) => job.stage !== "Completed / Paid").length,
      estimates: jobs
        .filter((job) =>
          ["Estimate Sent", "Insurance Approval Pending"].includes(job.stage),
        )
        .reduce((sum, job) => sum + job.estimate, 0),
      paid: jobs.reduce((sum, job) => sum + job.paid, 0),
      signatures: documents.filter(
        (document) => document.status !== "Signed & Completed",
      ).length,
      subOutstanding: jobs.reduce((sum, job) => sum + job.subOutstanding, 0),
    }),
    [jobs, documents],
  )

  const moveJob = (id: string, stage: Stage) => {
    const previous = jobs.find((job) => job.id === id)?.stage
    setJobs((current) =>
      current.map((job) =>
        job.id === id ? { ...job, stage, days: 0, updated: "Just now" } : job,
      ),
    )
    if (selectedJob?.id === id)
      setSelectedJob({ ...selectedJob, stage, days: 0, updated: "Just now" })
    showToast(`Job ${id} moved to ${stage}`)
    setAuditEntries((current) => [
      {
        id: `AUD-${Date.now()}`,
        action: `Job moved from ${previous} to ${stage}`,
        user: role === "Admin / Management" ? "Marcus Reed" : "Elena Torres",
        timestamp: "Just now",
        record: id,
        type: "Stage change",
      },
      ...current,
    ])
  }

  const showToast = (message: string) => {
    setToast(message)
    window.setTimeout(() => setToast(""), 2600)
  }

  const logAudit = (
    action: string,
    record: string,
    type: string,
    user = role === "Admin / Management" ? "Marcus Reed" : "Elena Torres",
  ) => {
    setAuditEntries((current) => [
      {
        id: `AUD-${Date.now()}-${current.length}`,
        action,
        user,
        timestamp: "Just now",
        record,
        type,
      },
      ...current,
    ])
  }

  const addJob = (job: Job) => {
    setJobs((current) => [job, ...current])
    setJobResources((current) => [
      ...current,
      {
        jobId: job.id,
        equipment: [],
        materials: [],
        vehicles: [],
        receipts: [],
      },
    ])
    setClients((current) =>
      current.some((client) => client.name === job.client)
        ? current
        : [
            {
              id: `CL-${2413 + current.length}`,
              name: job.client,
              phone: job.phone,
              alternatePhone: "",
              email: "",
              address: job.address,
              billingAddress: job.address,
              carrier: job.carrier,
              policy: "",
              claim: job.claim,
              deductible: 0,
              coverage: 0,
              adjuster: "",
              adjusterPhone: "",
              adjusterEmail: "",
              notes: "Created with new job.",
              lastActivity: "Just now",
            },
            ...current,
          ],
    )
    setNewJobOpen(false)
    setActiveNav("Dashboard")
    showToast(`${job.id} created and added to ${job.stage}`)
    setAuditEntries((current) => [
      {
        id: `AUD-${Date.now()}`,
        action: "Job created from lead intake",
        user: "Marcus Reed",
        timestamp: "Just now",
        record: job.id,
        type: "Job",
      },
      ...current,
    ])
  }

  const clearFilters = () => {
    setQuery("")
    setStageFilter("All stages")
    setTypeFilter("All types")
    setCarrierFilter("All carriers")
    setPaymentFilter("All payments")
    setSubFilter("All subcontractors")
    setPriorityFilter("All priorities")
  }

  const openJob = (job: Job) => {
    setSelectedJob(job)
    setDetailTab("Overview")
  }

  const exportFilteredJobs = () => {
    const headers = [
      "Job Number",
      "Client",
      "Property Address",
      "Claim Number",
      "Insurance Carrier",
      "Job Type",
      "Current Stage",
      "Estimate",
      "Paid",
      "Subcontractor",
      "Subcontractor Remaining",
      "Payment Status",
      "Scheduled Date",
    ]
    const rows = filteredJobs.map((job) => [
      job.id,
      job.client,
      job.address,
      job.claim,
      job.carrier,
      job.type,
      job.stage,
      job.estimate,
      job.paid,
      job.subcontractor,
      job.subOutstanding,
      job.paid >= job.estimate ? "Paid" : job.paid > 0 ? "Partial" : "Pending",
      job.scheduled,
    ])
    const csv = [headers, ...rows]
      .map((row) =>
        row
          .map((value) => `"${String(value).replaceAll('"', '""')}"`)
          .join(","),
      )
      .join("\n")
    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8" }),
    )
    const anchor = document.createElement("a")
    anchor.href = url
    anchor.download = "golden-touch-filtered-jobs.csv"
    anchor.click()
    URL.revokeObjectURL(url)
    showToast(`${filteredJobs.length} filtered jobs exported for Excel`)
  }

  const chooseRole = (nextRole: DemoRole) => {
    setRole(nextRole)
    setRoleChooserOpen(false)
    setSelectedJob(null)
    setNewJobOpen(false)
    if (
      nextRole === "Admin / Management" ||
      nextRole === "Office Staff / Project Manager"
    ) {
      setActiveNav("Dashboard")
    }
  }

  const portalToast = toast && (
    <div className="toast">
      <span>
        <Check size={16} />
      </span>
      {toast}
    </div>
  )

  const roleChooser = roleChooserOpen && (
    <RoleChooser
      current={role}
      onChoose={chooseRole}
      onClose={() => setRoleChooserOpen(false)}
    />
  )

  if (!authenticated) {
    return (
      <LoginScreen
        onLogin={(loginRole) => {
          setRole(loginRole)
          setAuthenticated(true)
        }}
      />
    )
  }

  if (role === "Technician / Field Team") {
    return (
      <>
        <TechnicianPortal
          jobs={jobs}
          events={events}
          photos={photos}
          resources={jobResources}
          vehicleChecks={vehicleChecks}
          clients={clients}
          dryLogs={dryLogs}
          onAudit={(action, jobId) =>
            logAudit(action, jobId, "Dry log", "Jamie Foster")
          }
          onSaveResource={(record, action) => {
            setJobResources((current) =>
              current.some((item) => item.jobId === record.jobId)
                ? current.map((item) =>
                    item.jobId === record.jobId ? record : item,
                  )
                : [...current, record],
            )
            logAudit(action, record.jobId, "Resources", "Jamie Foster")
            showToast(action)
          }}
          onSwitchRole={() => setRoleChooserOpen(true)}
          onProgress={(id, note) => {
            setJobs((current) =>
              current.map((job) =>
                job.id === id
                  ? { ...job, stage: "In Progress", updated: "Just now" }
                  : job,
              ),
            )
            showToast(`Progress note added to ${id}: ${note}`)
            logAudit(
              "Technician progress update submitted",
              id,
              "Field update",
              "Jamie Foster",
            )
          }}
          onPhoto={(jobId: string, category: PhotoCategory) => {
            const job = jobs.find((item) => item.id === jobId)
            if (!job) return
            const photo: PropertyPhoto = {
              id: `PH-${220 + photos.length}`,
              jobId,
              client: job.client,
              category,
              url:
                photos[photos.length % Math.max(1, photos.length)]?.url || "",
              caption: "Mobile field upload from technician portal.",
              uploaded: "Just now",
              author: "Jamie Foster",
            }
            setPhotos((current) => [photo, ...current])
            showToast("Technician photo added to the connected job")
            logAudit(
              "Mobile field photo uploaded",
              jobId,
              "Photo",
              "Jamie Foster",
            )
          }}
          notify={showToast}
        />
        {roleChooser}
        {portalToast}
      </>
    )
  }

  if (role === "Subcontractor") {
    return (
      <>
        <SubcontractorPortal
          subcontractor={subcontractors[0]}
          jobs={jobs}
          events={events}
          photos={photos}
          sheet={subcontractorSheet}
          onSwitchRole={() => setRoleChooserOpen(true)}
          notify={showToast}
        />
        {roleChooser}
        {portalToast}
      </>
    )
  }

  if (role === "Client / Property Owner") {
    return (
      <>
        <ClientPortal
          client={clients[0]}
          jobs={jobs}
          documents={documents}
          onSwitchRole={() => setRoleChooserOpen(true)}
          onSign={(id, status) => {
            const related = documents.find((document) => document.id === id)
            setDocuments((current) =>
              current.map((document) =>
                document.id === id
                  ? { ...document, status, updated: "Just now" }
                  : document,
              ),
            )
            if (status === "Signed & Completed") {
              showToast("Document signed and linked to the client record")
            }
            if (related) {
              logAudit(
                `Client document status changed to ${status}`,
                related.jobId,
                "E-Sign",
                related.client,
              )
            }
          }}
        />
        {roleChooser}
        {portalToast}
      </>
    )
  }

  return (
    <div className="app-shell">
      <Sidebar
        role={role}
        active={activeNav}
        open={sidebarOpen}
        onRole={() => setRoleChooserOpen(true)}
        onClose={() => setSidebarOpen(false)}
        onSelect={(label) => {
          setActiveNav(label)
          setSidebarOpen(false)
        }}
      />
      <div className="workspace">
        <Header
          role={role}
          notifications={role === "Admin / Management" ? notifications : []}
          onReadNotifications={() =>
            setNotifications((current) =>
              current.map((item) => ({ ...item, read: true })),
            )
          }
          onRole={() => setRoleChooserOpen(true)}
          query={query}
          onQuery={setQuery}
          onMenu={() => setSidebarOpen(true)}
          onNew={() => setNewJobOpen(true)}
          onExport={(kind) =>
            kind === "Excel" ? exportFilteredJobs() : setReportPreviewOpen(true)
          }
        />
        <main className="main">
          {activeNav === "Dashboard" ? (
            selectedJob ? (
              <JobDetailsPage
                job={selectedJob}
                stages={pipelineStages}
                customFields={customFields}
                activities={auditEntries.filter(
                  (entry) => entry.record === selectedJob.id,
                )}
                role={role}
                tab={detailTab}
                onTab={setDetailTab}
                resource={
                  jobResources.find(
                    (record) => record.jobId === selectedJob.id,
                  ) || {
                    jobId: selectedJob.id,
                    equipment: [],
                    materials: [],
                    vehicles: [],
                    receipts: [],
                  }
                }
                photoCount={
                  photos.filter((photo) => photo.jobId === selectedJob.id)
                    .length
                }
                documentCount={
                  documents.filter(
                    (document) => document.jobId === selectedJob.id,
                  ).length
                }
                dryLog={
                  <DryLogWorkspace
                    job={selectedJob}
                    client={clients.find(
                      (client) => client.name === selectedJob.client,
                    )}
                    dryLogs={dryLogs}
                    userName={currentUserName}
                    onAudit={(action) =>
                      logAudit(action, selectedJob.id, "Dry log")
                    }
                    notify={showToast}
                  />
                }
                onBack={() => setSelectedJob(null)}
                onMove={(stage) => moveJob(selectedJob.id, stage)}
                onSave={(updated) => {
                  setJobs((current) =>
                    current.map((job) =>
                      job.id === updated.id ? updated : job,
                    ),
                  )
                  setSelectedJob(updated)
                  showToast("Job details saved")
                  logAudit("Job details updated", updated.id, "Job")
                }}
                onSaveResource={(record, action) => {
                  setJobResources((current) =>
                    current.some((item) => item.jobId === record.jobId)
                      ? current.map((item) =>
                          item.jobId === record.jobId ? record : item,
                        )
                      : [...current, record],
                  )
                  logAudit(action, record.jobId, "Resources")
                  showToast(action)
                }}
                notify={showToast}
              />
            ) : (
              <>
                <div className="page-heading">
                  <div>
                    <div className="eyebrow">Operations overview</div>
                    <h1>Restoration dashboard</h1>
                    <p>
                      Monitor every active claim, schedule, and financial
                      milestone in one place.
                    </p>
                  </div>
                  <div className="heading-actions">
                    <button
                      className="button secondary"
                      onClick={() => setFiltersOpen(!filtersOpen)}
                    >
                      <SlidersHorizontal size={16} /> Filters{" "}
                      {(stageFilter !== "All stages" ||
                        typeFilter !== "All types" ||
                        carrierFilter !== "All carriers" ||
                        paymentFilter !== "All payments" ||
                        subFilter !== "All subcontractors" ||
                        priorityFilter !== "All priorities") && (
                        <span className="filter-count">
                          {
                            [
                              stageFilter !== "All stages",
                              typeFilter !== "All types",
                              carrierFilter !== "All carriers",
                              paymentFilter !== "All payments",
                              subFilter !== "All subcontractors",
                              priorityFilter !== "All priorities",
                            ].filter(Boolean).length
                          }
                        </span>
                      )}
                    </button>
                    <button
                      className="button primary desktop-new"
                      onClick={() => setNewJobOpen(true)}
                    >
                      <Plus size={17} /> New Job
                    </button>
                  </div>
                </div>

                <Kpis metrics={metrics} />

                <section className="board-panel">
                  <div className="board-toolbar">
                    <div>
                      <h2>Job pipeline</h2>
                      <p>
                        {filteredJobs.length} of {jobs.length} jobs shown
                      </p>
                    </div>
                    <div className="toolbar-right">
                      <div className="view-switcher" aria-label="Job view">
                        <button
                          className={view === "kanban" ? "active" : ""}
                          onClick={() => setView("kanban")}
                        >
                          <LayoutDashboard size={16} />
                          <span>Board</span>
                        </button>
                        <button
                          className={view === "table" ? "active" : ""}
                          onClick={() => setView("table")}
                        >
                          <TableProperties size={16} />
                          <span>List</span>
                        </button>
                        <button
                          className={view === "calendar" ? "active" : ""}
                          onClick={() => setView("calendar")}
                        >
                          <CalendarDays size={16} />
                          <span>Calendar</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {(filtersOpen ||
                    stageFilter !== "All stages" ||
                    typeFilter !== "All types" ||
                    carrierFilter !== "All carriers" ||
                    paymentFilter !== "All payments" ||
                    subFilter !== "All subcontractors" ||
                    priorityFilter !== "All priorities") && (
                    <div className="filter-bar">
                      <Filter size={16} />
                      <label>
                        Stage
                        <select
                          value={stageFilter}
                          onChange={(event) =>
                            setStageFilter(
                              event.target.value as Stage | "All stages",
                            )
                          }
                        >
                          <option>All stages</option>
                          {pipelineStages.map((stage) => (
                            <option key={stage}>{stage}</option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Carrier
                        <select
                          value={carrierFilter}
                          onChange={(event) =>
                            setCarrierFilter(event.target.value)
                          }
                        >
                          <option>All carriers</option>
                          {[...new Set(jobs.map((job) => job.carrier))].map(
                            (carrier) => (
                              <option key={carrier}>{carrier}</option>
                            ),
                          )}
                        </select>
                      </label>
                      <label>
                        Payment
                        <select
                          value={paymentFilter}
                          onChange={(event) =>
                            setPaymentFilter(event.target.value)
                          }
                        >
                          <option>All payments</option>
                          <option>Pending</option>
                          <option>Partial</option>
                          <option>Paid</option>
                        </select>
                      </label>
                      <label>
                        Subcontractor
                        <select
                          value={subFilter}
                          onChange={(event) => setSubFilter(event.target.value)}
                        >
                          <option>All subcontractors</option>
                          {[
                            ...new Set(jobs.map((job) => job.subcontractor)),
                          ].map((sub) => (
                            <option key={sub}>{sub}</option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Priority
                        <select
                          value={priorityFilter}
                          onChange={(event) =>
                            setPriorityFilter(event.target.value)
                          }
                        >
                          <option>All priorities</option>
                          <option>Low</option>
                          <option>Normal</option>
                          <option>High</option>
                          <option>Urgent</option>
                        </select>
                      </label>
                      <label>
                        Job type
                        <select
                          value={typeFilter}
                          onChange={(event) =>
                            setTypeFilter(
                              event.target.value as JobType | "All types",
                            )
                          }
                        >
                          <option>All types</option>
                          <option>Water</option>
                          <option>Fire</option>
                          <option>Mold</option>
                          <option>Storm</option>
                        </select>
                      </label>
                      <button className="text-button" onClick={clearFilters}>
                        Clear all
                      </button>
                    </div>
                  )}

                  {view === "kanban" && (
                    <JobKanban
                      stages={pipelineStages}
                      jobs={filteredJobs}
                      hideEmptyStages={filteredJobs.length < jobs.length}
                      onOpen={openJob}
                      onMove={moveJob}
                    />
                  )}
                  {view === "table" && (
                    <JobTable
                      stages={pipelineStages}
                      jobs={filteredJobs}
                      onOpen={openJob}
                      onMove={moveJob}
                    />
                  )}
                  {view === "calendar" && (
                    <JobCalendarView
                      jobs={filteredJobs}
                      month={calendarMonth}
                      onMonth={setCalendarMonth}
                      onOpen={openJob}
                    />
                  )}
                </section>
              </>
            )
          ) : activeNav === "Clients & Claims" ? (
            <ClientsModule
              clients={clients}
              jobs={jobs}
              query={query}
              onSave={(client, isNew) => {
                setClients((current) =>
                  isNew
                    ? [client, ...current]
                    : current.map((item) =>
                        item.id === client.id ? client : item,
                      ),
                )
                if (!isNew) {
                  const previous = clients.find((item) => item.id === client.id)
                  if (previous) {
                    setJobs((current) =>
                      current.map((job) =>
                        job.client === previous.name
                          ? {
                              ...job,
                              client: client.name,
                              phone: client.phone,
                              address: client.address,
                              carrier: client.carrier,
                              claim: client.claim,
                              updated: "Just now",
                            }
                          : job,
                      ),
                    )
                    setEstimates((current) =>
                      current.map((estimate) =>
                        estimate.client === previous.name
                          ? { ...estimate, client: client.name }
                          : estimate,
                      ),
                    )
                  }
                }
                showToast(
                  isNew ? "Client record created" : "Client details saved",
                )
              }}
            />
          ) : activeNav === "Estimates & Billing" ? (
            <EstimatesModule
              estimates={estimates}
              jobs={jobs}
              clients={clients}
              query={query}
              onSave={(estimate, isNew) => {
                setEstimates((current) =>
                  isNew
                    ? [estimate, ...current]
                    : current.map((item) =>
                        item.id === estimate.id ? estimate : item,
                      ),
                )
                setJobs((current) =>
                  current.map((job) =>
                    job.id === estimate.jobId
                      ? {
                          ...job,
                          estimate: estimate.amount,
                          paid: estimate.paid,
                          updated: "Just now",
                        }
                      : job,
                  ),
                )
                showToast(isNew ? "Estimate draft created" : "Estimate updated")
                logAudit(
                  isNew ? "Estimate draft created" : "Estimate updated",
                  estimate.jobId,
                  "Estimate",
                )
              }}
              onSend={(id) => {
                setEstimates((current) =>
                  current.map((estimate) =>
                    estimate.id === id
                      ? {
                          ...estimate,
                          status: "Sent to Client/Insurance",
                          updated: "Just now",
                        }
                      : estimate,
                  ),
                )
                showToast("Estimate marked as sent in this prototype")
                const sent = estimates.find((estimate) => estimate.id === id)
                if (sent) logAudit("Estimate sent", sent.jobId, "Estimate")
              }}
            />
          ) : activeNav === "Subcontractors" ? (
            <SubcontractorsModule
              subcontractors={subcontractors}
              jobs={jobs}
              query={query}
              onSave={(updated) => {
                setSubcontractors((current) =>
                  current.map((sub) => (sub.id === updated.id ? updated : sub)),
                )
                const paid = updated.tiers.reduce(
                  (sum, tier, index) =>
                    sum +
                    (tier.paid
                      ? index === updated.tiers.length - 1
                        ? updated.contractTotal -
                          updated.tiers
                            .slice(0, -1)
                            .reduce(
                              (subtotal, item) =>
                                subtotal +
                                Math.round(
                                  ((updated.contractTotal * item.percent) /
                                    100) *
                                    100,
                                ) /
                                  100,
                              0,
                            )
                        : Math.round(
                            ((updated.contractTotal * tier.percent) / 100) *
                              100,
                          ) / 100
                      : 0),
                  0,
                )
                const remaining = Math.max(0, updated.contractTotal - paid)
                setJobs((current) =>
                  current.map((job) =>
                    updated.jobIds.includes(job.id)
                      ? {
                          ...job,
                          subOutstanding: Math.round(
                            remaining / updated.jobIds.length,
                          ),
                          subStatus:
                            remaining === 0
                              ? "Paid in full"
                              : paid > 0
                                ? "Partially paid"
                                : "Outstanding",
                          updated: "Just now",
                        }
                      : job,
                  ),
                )
                showToast("Payment tiers and dashboard balance updated")
                logAudit(
                  "Subcontractor payment schedule updated",
                  updated.jobIds[0] || updated.id,
                  "Payment",
                )
              }}
            />
          ) : activeNav === "Subcontractor Spreadsheet" &&
            role === "Admin / Management" ? (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">Subcontractors</div>
                  <h1>Subcontractor spreadsheet</h1>
                  <p>
                    Pick a subcontractor, upload their receipt, and every item
                    is added to their spreadsheet automatically.
                  </p>
                </div>
              </div>
              <SubcontractorSheet
                subcontractors={subcontractors}
                receipts={subcontractorSheet.receipts}
                purchases={subcontractorSheet.purchases}
                jobIds={jobs.map((job) => job.id)}
                canOpenJob={(jobId) => jobs.some((job) => job.id === jobId)}
                onOpenJob={openJobById}
                onUpload={(subcontractor, files) => {
                  subcontractorSheet.uploadReceipts(subcontractor, files)
                  logAudit(
                    `${files.length} receipt(s) uploaded for ${subcontractor.name}`,
                    subcontractor.id,
                    "Expense",
                  )
                }}
                onSetJob={subcontractorSheet.setPurchaseJob}
                notify={showToast}
              />
            </>
          ) : activeNav === "Vehicle Check" ? (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">Fleet</div>
                  <h1>Vehicle check</h1>
                  <p>
                    Daily, weekly and monthly checks for every company vehicle.
                    Problems alert the admin automatically.
                  </p>
                </div>
              </div>
              <VehicleCheckSheet
                state={vehicleChecks}
                canManageLists={role === "Admin / Management"}
                canDeleteRows={role === "Admin / Management"}
                notify={showToast}
              />
            </>
          ) : activeNav === "Property Photos" ? (
            <PhotosModule
              photos={photos}
              jobs={jobs}
              query={query}
              onAdd={(photo) => {
                setPhotos((current) => [photo, ...current])
                showToast("Photo added to the connected job gallery")
                logAudit("Property photo uploaded", photo.jobId, "Photo")
              }}
              onDelete={(id) => {
                setPhotos((current) =>
                  current.filter((photo) => photo.id !== id),
                )
                showToast("Photo removed from the prototype gallery")
              }}
              notify={showToast}
            />
          ) : activeNav === "Document Vault & E-Sign" ? (
            <DocumentsModule
              documents={documents}
              jobs={jobs}
              clients={clients}
              query={query}
              onSave={(document: VaultDocument) => {
                setDocuments((current) => [document, ...current])
                showToast("Generated document linked to client and job")
              }}
              onStatus={(id: string, status: DocumentStatus) => {
                const related = documents.find((document) => document.id === id)
                setDocuments((current) =>
                  current.map((document) =>
                    document.id === id
                      ? {
                          ...document,
                          status,
                          sent:
                            status === "Sent" && !document.sent
                              ? "Just now"
                              : document.sent,
                          updated: "Just now",
                        }
                      : document,
                  ),
                )
                if (related) {
                  logAudit(
                    `Document status changed to ${status}`,
                    related.jobId,
                    "E-Sign",
                    status === "Signed & Completed"
                      ? related.client
                      : undefined,
                  )
                }
              }}
              notify={showToast}
            />
          ) : activeNav === "Work Calendar" ? (
            <WorkCalendarModule
              events={events}
              jobs={jobs}
              clients={clients}
              query={query}
              onSave={(event: CalendarEvent, isNew: boolean) => {
                setEvents((current) =>
                  isNew
                    ? [event, ...current]
                    : current.map((item) =>
                        item.id === event.id ? event : item,
                      ),
                )
                setJobs((current) =>
                  current.map((job) =>
                    job.id === event.jobId
                      ? {
                          ...job,
                          scheduled: `Jun ${event.date}, 2025`,
                          updated: "Just now",
                        }
                      : job,
                  ),
                )
                showToast(
                  isNew
                    ? "Calendar event created and job schedule updated"
                    : "Calendar event and job schedule updated",
                )
                logAudit(
                  isNew ? "Calendar event created" : "Schedule changed",
                  event.jobId,
                  "Schedule",
                )
              }}
              notify={showToast}
            />
          ) : activeNav === "Settings" ? (
            <SettingsModule
              stages={pipelineStages}
              jobs={jobs}
              customFields={customFields}
              auditEntries={auditEntries}
              onStages={(nextStages) => {
                if (nextStages.length === pipelineStages.length) {
                  const changedIndex = nextStages.findIndex(
                    (stage, index) => stage !== pipelineStages[index],
                  )
                  if (
                    changedIndex >= 0 &&
                    pipelineStages.filter(
                      (stage, index) => stage !== nextStages[index],
                    ).length === 1
                  ) {
                    const previousStage = pipelineStages[changedIndex]
                    const nextStage = nextStages[changedIndex]
                    setJobs((current) =>
                      current.map((job) =>
                        job.stage === previousStage
                          ? { ...job, stage: nextStage, updated: "Just now" }
                          : job,
                      ),
                    )
                  }
                }
                setPipelineStages(nextStages)
              }}
              onCustomFields={setCustomFields}
              onPaymentConfig={(percentages) => {
                setSubcontractors((current) => {
                  const updated = current.map((sub) => ({
                    ...sub,
                    tiers: sub.tiers.map((tier, index) => ({
                      ...tier,
                      percent: percentages[index],
                    })),
                  }))
                  setJobs((currentJobs) =>
                    currentJobs.map((job) => {
                      const sub = updated.find(
                        (item) => item.name === job.subcontractor,
                      )
                      if (!sub) return job
                      const tierAmounts = sub.tiers.map((tier, index) =>
                        index === sub.tiers.length - 1
                          ? sub.contractTotal -
                            sub.tiers
                              .slice(0, -1)
                              .reduce(
                                (sum, item) =>
                                  sum +
                                  Math.round(
                                    ((sub.contractTotal * item.percent) / 100) *
                                      100,
                                  ) /
                                    100,
                                0,
                              )
                          : Math.round(
                              ((sub.contractTotal * tier.percent) / 100) * 100,
                            ) / 100,
                      )
                      const paid = tierAmounts.reduce(
                        (sum, amount, index) =>
                          sum + (sub.tiers[index].paid ? amount : 0),
                        0,
                      )
                      return {
                        ...job,
                        subOutstanding: Math.round(
                          Math.max(0, sub.contractTotal - paid) /
                            sub.jobIds.length,
                        ),
                      }
                    }),
                  )
                  return updated
                })
                showToast("Default payment tier configuration applied")
              }}
              notify={showToast}
            />
          ) : (
            <ModulePreview
              name={activeNav}
              onBack={() => setActiveNav("Dashboard")}
            />
          )}
        </main>
      </div>

      {newJobOpen && (
        <NewJobModal
          stages={pipelineStages}
          customFields={customFields}
          nextId={`GTR-${1049 + Math.max(0, jobs.length - seedJobs.length)}`}
          onClose={() => setNewJobOpen(false)}
          onSave={addJob}
        />
      )}
      {roleChooser}
      {reportPreviewOpen && (
        <ReportPreview
          jobs={filteredJobs}
          onClose={() => setReportPreviewOpen(false)}
        />
      )}
      {toast && (
        <div className="toast">
          <span>
            <Check size={16} />
          </span>
          {toast}
        </div>
      )}
    </div>
  )
}

export default App
