import { useCallback, useEffect, useMemo, useState } from "react"
import {
  CalendarDays,
  Check,
  Filter,
  LayoutDashboard,
  Plus,
  SlidersHorizontal,
  TableProperties,
} from "lucide-react"
import { api, errorMessage, setUnauthorizedHandler, tokenStore } from "@/api/client"
import { clientFromJob, toRole } from "@/api/adapters"
import type { ApiUser } from "@/api/types"
import { pickFiles, useCrmData } from "@/api/useCrmData"
import { Header } from "@/components/layout/Header"
import { Sidebar } from "@/components/layout/Sidebar"
import { LoginScreen } from "@/features/auth/LoginScreen"
import { ResetPasswordScreen } from "@/features/auth/ResetPasswordScreen"
import { WorkCalendarModule } from "@/features/calendar/WorkCalendarModule"
import { ClientsModule } from "@/features/clients/ClientsModule"
import { Kpis } from "@/features/dashboard/Kpis"
import { ModulePreview } from "@/features/dashboard/ModulePreview"
import { DocumentsModule } from "@/features/documents/DocumentsModule"
import { PublicSignScreen } from "@/features/documents/PublicSignScreen"
import { EstimatesModule } from "@/features/estimates/EstimatesModule"
import { DryLogWorkspace } from "@/features/dry-log/DryLogWorkspace"
import { useDryLogs } from "@/features/dry-log/useDryLogs"
import { JobCalendarView } from "@/features/jobs/JobCalendarView"
import { JobDetailsPage, jobDetailTabs } from "@/features/jobs/JobDetailsPage"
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
import type { Job, JobType, Stage, ViewMode } from "@/types/job"
import type { AuditEntry } from "@/types/settings"
import { dayFromDisplay, displayDay, today } from "@/lib/calendarDates"
import { downloadExcel, isoToDate, type ExcelColumn } from "@/lib/excel"
import type { PeopleOptions } from "@/types/people"
import { plural } from "@/lib/plural"
import { allNavItems, canSeeNavItem, NAV_LABELS } from "@/components/layout/navigation"
import { labelFromSlug, navigate, slugify, useLocation, useQueryTab } from "@/lib/router"
import { AppShellSkeleton, PageSkeleton, PortalSkeleton } from "@/components/ui/Skeleton"

/** Public pages opened from emails: /reset-password?token=… and /sign?token=… */
const publicPage = (() => {
  const token = new URLSearchParams(window.location.search).get("token")
  if (!token) return null
  if (window.location.pathname.startsWith("/reset-password")) return { kind: "reset" as const, token }
  if (window.location.pathname.startsWith("/sign")) return { kind: "sign" as const, token }
  return null
})()

function App() {
  const [user, setUser] = useState<ApiUser | null>(null)
  const [booting, setBooting] = useState(Boolean(tokenStore.get()))
  const [toast, setToast] = useState("")
  const showToast = useCallback((message: string) => {
    setToast(message)
    window.setTimeout(() => setToast(""), 3200)
  }, [])

  const signOut = useCallback(() => {
    if (tokenStore.get()) api.post("/auth/logout").catch(() => undefined)
    tokenStore.clear()
    setUser(null)
    navigate("/", true)
  }, [])

  // Restore the session from a saved token; any 401 later signs out.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      tokenStore.clear()
      setUser(null)
    })
    if (!tokenStore.get()) return
    api
      .get<ApiUser>("/auth/me")
      .then(setUser)
      .catch(() => tokenStore.clear())
      .finally(() => setBooting(false))
  }, [])

  const login = async (email: string, password: string, remember: boolean) => {
    const result = await api.post<{ token: string; user: ApiUser }>("/auth/login", { email, password }, false)
    tokenStore.set(result.token, remember)
    setUser(result.user)
  }

  const role: DemoRole = user ? toRole(user.role) : "Admin / Management"
  const isAdmin = user?.role === "admin"
  const isStaff = isAdmin || user?.role === "office_staff"
  const crm = useCrmData(user, showToast)
  const {
    jobs,
    clients,
    estimates,
    subcontractors,
    photos,
    documents,
    events,
    jobResources,
    pipelineStages,
    customFields,
    auditEntries,
    notifications,
  } = crm
  const people = useMemo<PeopleOptions>(
    () => ({
      managers: crm.directory
        .filter((person) => person.role === "admin" || person.role === "office_staff")
        .map((person) => person.name),
      technicians: crm.directory
        .filter((person) => person.role === "technician")
        .map((person) => person.name),
      subcontractors: subcontractors
        .filter((sub) => sub.status !== "Inactive")
        .map((sub) => sub.name),
    }),
    [crm.directory, subcontractors],
  )
  const subcontractorSheet = useSubcontractorSheet({
    enabled: user?.role === "admin" || user?.role === "subcontractor",
    onError: showToast,
  })
  const dryLogs = useDryLogs({ enabled: isStaff || user?.role === "technician", onError: showToast })
  // Board / List / Calendar on the dashboard is kept in the address (?view=list).
  const [viewLabel, setViewLabel] = useQueryTab("view", ["Board", "List", "Calendar"] as const, "Board")
  const view: ViewMode = viewLabel === "List" ? "table" : viewLabel === "Calendar" ? "calendar" : "kanban"
  const setView = (mode: ViewMode) => setViewLabel(mode === "table" ? "List" : mode === "calendar" ? "Calendar" : "Board")
  const [query, setQuery] = useState("")
  const [stageFilter, setStageFilter] = useState<Stage | "All stages">(
    "All stages",
  )
  const [typeFilter, setTypeFilter] = useState<JobType | "All types">(
    "All types",
  )
  // The open page lives in the address: /clients, /jobs/GTR-1048?tab=dry-log … (reload keeps you there).
  const location = useLocation()
  const routeJobId = location.segments[0] === "jobs" ? location.segments[1] : undefined
  const selectedJob = routeJobId ? (jobs.find((job) => job.id === routeJobId) ?? null) : null
  const setSelectedJob = (job: Job | null) => {
    if (job) navigate(routeJobId === job.id ? `${location.path}${window.location.search}` : `/jobs/${job.id}`)
    else navigate("/")
  }
  const [jobActivity, setJobActivity] = useState<AuditEntry[]>([])
  const detailTab = labelFromSlug(jobDetailTabs, location.params.get("tab") ?? undefined, "Overview")
  const setDetailTab = (tab: string) =>
    routeJobId && navigate(`/jobs/${routeJobId}${tab === "Overview" ? "" : `?tab=${slugify(tab)}`}`, true)
  const [newJobOpen, setNewJobOpen] = useState(false)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const routeNav = routeJobId ? "Dashboard" : labelFromSlug(NAV_LABELS, location.segments[0], "Dashboard")
  // Pages someone may not open (e.g. Settings for office staff) fall back to the dashboard.
  const activeNav = allNavItems.some((item) => item.label === routeNav && canSeeNavItem(item, role)) ? routeNav : "Dashboard"
  const setActiveNav = (label: string) => navigate(label === "Dashboard" ? "/" : `/${slugify(label)}`)
  const [calendarMonth, setCalendarMonth] = useState(today)
  const [carrierFilter, setCarrierFilter] = useState("All carriers")
  const [paymentFilter, setPaymentFilter] = useState("All payments")
  const [subFilter, setSubFilter] = useState("All subcontractors")
  const [priorityFilter, setPriorityFilter] = useState("All priorities")
  const [reportPreviewOpen, setReportPreviewOpen] = useState(false)
  const currentUserName = user?.name ?? ""
  const vehicleChecks = useVehicleChecks({
    enabled: isStaff || user?.role === "technician",
    onIssue: () => {
      showToast("Problem recorded — the admin has been notified")
      void crm.refreshNotifications()
    },
    onError: showToast,
  })

  // Scroll to the top when someone signs in or out. The page itself comes from the address,
  // so a reload stays where you were; signing out returns to "/".
  useEffect(() => {
    window.scrollTo(0, 0)
    setNewJobOpen(false)
  }, [user?.id])

  // Activity tab: the job's audit history from the server.
  const refreshActivity = useCallback(
    (jobId: string) => {
      if (!isStaff) return
      crm.loadJobActivity(jobId).then(setJobActivity, () => setJobActivity([]))
    },
    [isStaff], // eslint-disable-line react-hooks/exhaustive-deps
  )
  useEffect(() => {
    if (selectedJob) refreshActivity(selectedJob.id)
    else setJobActivity([])
  }, [selectedJob?.id, refreshActivity]) // eslint-disable-line react-hooks/exhaustive-deps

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

  const finalStage = pipelineStages[pipelineStages.length - 1]
  const metrics = useMemo(() => {
    const openEstimates = estimates.filter((estimate) =>
      ["Sent to Client/Insurance", "Pending Payment", "Partially Paid"].includes(
        estimate.status,
      ),
    )
    const unsigned = documents.filter((document) =>
      ["Sent", "Viewed"].includes(document.status),
    )
    return {
      active: jobs.filter((job) => job.stage !== finalStage).length,
      stages: pipelineStages.length,
      estimates: openEstimates.reduce(
        (sum, estimate) => sum + Math.max(estimate.amount - estimate.paid, 0),
        0,
      ),
      awaitingApproval: openEstimates.filter(
        (estimate) => estimate.status === "Sent to Client/Insurance",
      ).length,
      paid: jobs.reduce((sum, job) => sum + job.paid, 0),
      jobCount: jobs.length,
      signatures: unsigned.length,
      viewed: unsigned.filter((document) => document.status === "Viewed").length,
      subOutstanding: jobs.reduce((sum, job) => sum + job.subOutstanding, 0),
      openTiers: subcontractors.reduce(
        (sum, sub) => sum + sub.tiers.filter((tier) => !tier.paid).length,
        0,
      ),
    }
  }, [jobs, documents, estimates, subcontractors, pipelineStages, finalStage])

  const moveJob = async (id: string, stage: Stage) => {
    if (await crm.moveJob(id, stage)) {
      showToast(`Job ${id} moved to ${stage}`)
      if (selectedJob?.id === id) refreshActivity(id)
    }
  }

  const addJob = async (job: Job) => {
    if (await crm.createJob(job)) {
      setNewJobOpen(false)
      setActiveNav("Dashboard")
      showToast(`New job created in ${job.stage}`)
    }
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

  /** Real .xlsx of the given jobs (the filtered list, or the rows ticked in the table). */
  const exportJobs = async (list: Job[], label: string) => {
    const columns: ExcelColumn[] = [
      { header: "Job Number", width: 12 },
      { header: "Client", width: 22 },
      { header: "Property Address", width: 34 },
      { header: "Claim Number", width: 16 },
      { header: "Insurance Carrier", width: 18 },
      { header: "Job Type", width: 10 },
      { header: "Priority", width: 10 },
      { header: "Current Stage", width: 24 },
      { header: "Estimate", width: 13, format: "$#,##0.00" },
      { header: "Paid", width: 13, format: "$#,##0.00" },
      { header: "Payment Status", width: 14 },
      { header: "Subcontractor", width: 20 },
      { header: "Subcontractor Remaining", width: 14, format: "$#,##0.00" },
      { header: "Project Manager", width: 18 },
      { header: "Technicians", width: 24 },
      { header: "Scheduled Date", width: 14, format: "mmm d, yyyy" },
    ]
    const rows = list.map((job) => {
      const scheduled = dayFromDisplay(job.scheduled)
      return [
        job.id,
        job.client,
        job.address,
        job.claim,
        job.carrier,
        job.type,
        job.priority,
        job.stage,
        job.estimate,
        job.paid,
        job.paid >= job.estimate && job.estimate > 0 ? "Paid" : job.paid > 0 ? "Partial" : "Pending",
        job.subcontractor,
        job.subOutstanding,
        job.manager,
        job.technicians,
        scheduled ? isoToDate(scheduled) : null,
      ]
    })
    try {
      await downloadExcel(`golden-touch-jobs-${today()}.xlsx`, columns, rows)
      showToast(`${list.length} ${label} exported to Excel`)
    } catch {
      showToast("Could not create the Excel file. Please try again.")
    }
  }
  const exportFilteredJobs = () => void exportJobs(filteredJobs, "filtered jobs")

  const portalToast = toast && (
    <div className="toast">
      <span>
        <Check size={16} />
      </span>
      {toast}
    </div>
  )

  if (publicPage?.kind === "sign") return <PublicSignScreen token={publicPage.token} />
  if (publicPage?.kind === "reset") {
    return (
      <ResetPasswordScreen
        token={publicPage.token}
        onDone={() => window.location.replace("/")}
      />
    )
  }

  if (booting) return <AppShellSkeleton />

  if (!user) return <LoginScreen onLogin={login} />

  if (crm.loadError && !jobs.length) {
    return (
      <div className="app-status">
        <div>
          <strong>Could not load your data</strong>
          <p>{crm.loadError}</p>
          <button className="button primary" onClick={() => void crm.reload()}>
            Try again
          </button>{" "}
          <button className="button secondary" onClick={signOut}>
            Sign out
          </button>
        </div>
      </div>
    )
  }

  // Portals show a skeleton of their layout until the first load finishes.
  if (!isStaff && !crm.ready) return <PortalSkeleton />

  if (user.role === "technician") {
    return (
      <>
        <TechnicianPortal
          user={{
            name: user.name,
            initials: user.initials,
            email: user.email,
            phone: user.phone ?? "",
          }}
          jobs={jobs}
          events={events}
          photos={photos}
          resources={jobResources}
          vehicleChecks={vehicleChecks}
          clients={jobs.map(clientFromJob)}
          dryLogs={dryLogs}
          onAudit={() => undefined}
          onSaveResource={async (record, action) => {
            if (await crm.saveResource(record, action)) showToast(action)
          }}
          onSwitchRole={signOut}
          onChangePassword={async (current, next) => {
            const ok = await crm.changePassword(current, next)
            if (ok) showToast("Password changed. Other devices were signed out.")
            return ok
          }}
          onSavePhone={async (phone) => {
            const ok = await crm.updateMyPhone(phone)
            if (ok) showToast("Phone number saved")
            return ok
          }}
          notifications={notifications}
          onReadNotifications={crm.readNotifications}
          onProgress={async (id, note) => {
            if (await crm.addProgress(id, note)) {
              showToast(`Progress note added to ${id}`)
            }
          }}
          onPhoto={async (jobId, category) => {
            const files = await pickFiles({ capture: true })
            if (!files.length) return
            if (
              await crm.uploadPhotos(
                jobId,
                category,
                "Mobile field upload from technician portal.",
                files,
              )
            ) {
              showToast(
                `${files.length} photo${files.length === 1 ? "" : "s"} added to ${jobId}`,
              )
            }
          }}
          notify={showToast}
        />
        {portalToast}
      </>
    )
  }

  if (user.role === "subcontractor") {
    if (!crm.currentSubcontractor) {
      return <div className="app-status">Loading your workspace…</div>
    }
    return (
      <>
        <SubcontractorPortal
          subcontractor={crm.currentSubcontractor}
          jobs={jobs}
          events={events}
          photos={photos}
          sheet={subcontractorSheet}
          onProgress={async (id, note) => {
            const ok = await crm.addProgress(id, note)
            if (ok) showToast(`Progress update added to ${id}`)
            return ok
          }}
          onSwitchRole={signOut}
          onChangePassword={async (current, next) => {
            const ok = await crm.changePassword(current, next)
            if (ok) showToast("Password changed. Other devices were signed out.")
            return ok
          }}
          notifications={notifications}
          onReadNotifications={crm.readNotifications}
          notify={showToast}
          onUploadPhotos={async (jobId) => {
            const files = await pickFiles({ capture: true })
            if (!files.length) return
            if (
              await crm.uploadPhotos(
                jobId,
                "Work-in-Progress / Equipment Placement",
                "Progress photo from subcontractor portal.",
                files,
              )
            ) {
              showToast(`${files.length} progress photo${files.length === 1 ? "" : "s"} added to ${jobId}`)
            }
          }}
        />
        {portalToast}
      </>
    )
  }

  if (user.role === "client") {
    if (!crm.currentClient) {
      return <div className="app-status">Loading your workspace…</div>
    }
    return (
      <>
        <ClientPortal
          client={crm.currentClient}
          jobs={jobs}
          stages={pipelineStages}
          contact={crm.companyContact}
          documents={documents}
          onSwitchRole={signOut}
          onChangePassword={async (current, next) => {
            const ok = await crm.changePassword(current, next)
            if (ok) showToast("Password changed. Other devices were signed out.")
            return ok
          }}
          onSavePhone={async (phone) => {
            const ok = await crm.updateMyPhone(phone)
            if (ok) showToast("Phone number saved")
            return ok
          }}
          notifications={notifications}
          onReadNotifications={crm.readNotifications}
          onSign={async (id, status, signatureImage) => {
            if (status === "Viewed") {
              await crm.viewDocument(id)
            } else if (status === "Signed & Completed") {
              if (await crm.signDocument(id, signatureImage)) {
                showToast("Document signed and linked to your project")
              }
            }
          }}
        />
        {portalToast}
      </>
    )
  }

  return (
    <div className="app-shell">
      <Sidebar
        role={role}
        userName={user.name}
        userInitials={user.initials}
        active={activeNav}
        open={sidebarOpen}
        onRole={signOut}
        awaitingSignature={
          documents.filter((document) => ["Sent", "Viewed"].includes(document.status)).length
        }
        connectionProblem={Boolean(crm.loadError)}
        onClose={() => setSidebarOpen(false)}
        onSelect={(label) => {
          setActiveNav(label)
          setSidebarOpen(false)
        }}
      />
      <div className="workspace">
        <Header
          role={role}
          userName={user.name}
          userInitials={user.initials}
          notifications={isAdmin ? notifications : []}
          onReadNotifications={crm.readNotifications}
          onRole={signOut}
          onSettings={
            allNavItems.some((item) => item.label === "Settings" && canSeeNavItem(item, role))
              ? () => setActiveNav("Settings")
              : undefined
          }
          query={query}
          onQuery={setQuery}
          onMenu={() => setSidebarOpen(true)}
          onNew={() => setNewJobOpen(true)}
          onExport={(kind) =>
            kind === "Excel" ? exportFilteredJobs() : setReportPreviewOpen(true)
          }
        />
        <main className="main">
          {!crm.ready ? (
            <PageSkeleton page={activeNav} />
          ) : activeNav === "Dashboard" ? (
            selectedJob ? (
              <JobDetailsPage
                job={selectedJob}
                stages={pipelineStages}
                customFields={customFields}
                activities={jobActivity}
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
                    onAudit={() => refreshActivity(selectedJob.id)}
                    notify={showToast}
                  />
                }
                onBack={() => setSelectedJob(null)}
                onActivity={() => refreshActivity(selectedJob.id)}
                people={people}
                client={clients.find((client) => client.name === selectedJob.client)}
                onOpenModule={(module) => {
                  setQuery(selectedJob.id)
                  setActiveNav(module)
                }}
                onMove={(stage) => void moveJob(selectedJob.id, stage)}
                onSave={async (updated) => {
                  const saved = await crm.saveJob(updated, selectedJob)
                  if (saved) {
                    setSelectedJob(saved)
                    showToast("Job details saved")
                    refreshActivity(saved.id)
                  }
                }}
                onSaveResource={async (record, action) => {
                  if (await crm.saveResource(record, action)) {
                    showToast(action)
                    refreshActivity(record.jobId)
                  }
                }}
                onUploadReceipts={async (files) => {
                  if (await crm.uploadReceipts(selectedJob.id, files)) {
                    showToast(
                      `${files.length} receipt${files.length === 1 ? "" : "s"} uploaded — review the lines`,
                    )
                    refreshActivity(selectedJob.id)
                  }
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
                        {filteredJobs.length} of {plural(jobs.length, "job")} shown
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
                      onExportSelected={(list) => void exportJobs(list, "selected jobs")}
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
              finalStage={finalStage}
              customFields={customFields}
              onSave={async (client, isNew) => {
                if (await crm.saveClient(client, isNew)) {
                  showToast(
                    isNew ? "Client record created" : "Client details saved",
                  )
                }
              }}
            />
          ) : activeNav === "Estimates & Billing" ? (
            <EstimatesModule
              estimates={estimates}
              jobs={jobs}
              clients={clients}
              query={query}
              onSave={async (estimate, isNew) => {
                if (await crm.saveEstimate(estimate, isNew)) {
                  showToast(isNew ? "Estimate draft created" : "Estimate updated")
                }
              }}
              emailEnabled={crm.emailEnabled}
              customFields={customFields}
              onSend={async (id, mail) => {
                const result = await crm.sendEstimate(id, mail)
                if (result === "sent") showToast(`Estimate ${id} emailed to ${mail.recipient}`)
                else if (result === "failed")
                  showToast(`Estimate ${id} marked as sent, but the email could not be delivered. Try sending again.`)
                else if (result) showToast(`Estimate ${id} marked as sent (email is not set up)`)
                return result !== null
              }}
            />
          ) : activeNav === "Subcontractors" ? (
            <SubcontractorsModule
              subcontractors={subcontractors}
              jobs={jobs}
              query={query}
              onSave={async (updated) => {
                if (await crm.saveSubcontractor(updated)) {
                  showToast("Payment tiers and dashboard balance updated")
                }
              }}
            />
          ) : activeNav === "Subcontractor Spreadsheet" && isAdmin ? (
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
                onUpload={(subcontractor, files) =>
                  subcontractorSheet.uploadReceipts(subcontractor, files)
                }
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
                canManageLists={isAdmin}
                canDeleteRows={isAdmin}
                notify={showToast}
              />
            </>
          ) : activeNav === "Property Photos" ? (
            <PhotosModule
              photos={photos}
              jobs={jobs}
              query={query}
              onAdd={async (photo, files) => {
                if (
                  await crm.uploadPhotos(
                    photo.jobId,
                    photo.category,
                    photo.caption,
                    files,
                  )
                ) {
                  showToast("Photo added to the connected job gallery")
                }
              }}
              onDelete={async (id) => {
                if (await crm.deletePhoto(id)) showToast("Photo deleted")
              }}
              notify={showToast}
            />
          ) : activeNav === "Document Vault & E-Sign" ? (
            <DocumentsModule
              documents={documents}
              templates={crm.templates}
              canEditTemplates={isAdmin}
              onSaveTemplate={async (template) => {
                const saved = await crm.saveTemplate(template)
                if (saved) showToast(template.id ? "Template saved" : "Template created")
                return saved
              }}
              jobs={jobs}
              clients={clients}
              query={query}
              onSave={async (document) => {
                const saved = await crm.generateDocument(document)
                if (saved) showToast(`${saved.id} generated and linked to the client and job`)
                return saved
              }}
              onStatus={async (id, status) => {
                const { ok, email } = await crm.setDocumentStatus(id, status)
                if (ok) {
                  showToast(
                    status !== "Sent"
                      ? `Document marked as ${status}`
                      : email === "sent"
                        ? "Signing link emailed to the client"
                        : email === "failed"
                          ? "Signing link created, but the email could not be delivered. Try sending again."
                          : "Signing link created (email is not set up)",
                  )
                }
                return ok
              }}
              notify={showToast}
            />
          ) : activeNav === "Work Calendar" ? (
            <WorkCalendarModule
              events={events}
              people={people}
              jobs={jobs}
              clients={clients}
              query={query}
              onSave={async (event, isNew) => {
                if (await crm.saveEvent(event, isNew)) {
                  showToast(
                    isNew
                      ? "Calendar event created and job schedule updated"
                      : "Calendar event and job schedule updated",
                  )
                }
              }}
              onNotify={async (eventId) => {
                if (await crm.notifyEvent(eventId)) {
                  showToast("Assigned technicians notified in the app")
                }
              }}
              notify={showToast}
            />
          ) : activeNav === "Settings" && isAdmin ? (
            <SettingsModule
              stages={pipelineStages}
              jobs={jobs}
              customFields={customFields}
              auditEntries={auditEntries}
              onStages={async (nextStages) => {
                if (await crm.saveStages(nextStages)) {
                  showToast("Pipeline stages saved")
                }
              }}
              onCustomFields={async (fields) => {
                if (await crm.saveCustomFields(fields)) {
                  showToast("Custom fields saved")
                }
              }}
              onPaymentConfig={async (percentages) => {
                if (await crm.applyPaymentDefaults(percentages)) {
                  showToast("Default payment tier configuration applied")
                }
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
          clients={clients}
          people={people}
          defaultManager={people.managers.includes(currentUserName) ? currentUserName : ""}
          customFields={customFields}
          nextId="the new job"
          onClose={() => setNewJobOpen(false)}
          onSave={(job) => void addJob(job)}
        />
      )}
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
      {crm.loading && <div className="sync-indicator">Syncing…</div>}
    </div>
  )
}

export default App
