import { useCallback, useEffect, useRef, useState } from "react"
import { api, errorMessage, tokenStore } from "@/api/client"
import * as A from "@/api/adapters"
import { uploadEach } from "@/lib/uploadFiles"
import type * as Api from "@/api/types"
import type { CalendarEvent } from "@/types/calendar"
import type { Client } from "@/types/client"
import type { DocumentStatus, DocumentTemplate, VaultDocument } from "@/types/document"
import type { Estimate } from "@/types/estimate"
import type { Job, Stage } from "@/types/job"
import type { AppNotification } from "@/types/notification"
import type { PhotoCategory, PropertyPhoto } from "@/types/photo"
import type { JobResourceRecord } from "@/types/resources"
import type { AuditEntry, CustomFieldDefinition } from "@/types/settings"
import type { Subcontractor } from "@/types/subcontractor"

type DirectoryUser = { id: string; name: string; role: Api.ApiRole }
type EmailMeta = { emailSent?: boolean; emailConfigured?: boolean }
/** What happened to an email the server was asked to send. */
export type EmailResult = "sent" | "failed" | "not-configured"
const emailResult = (meta: EmailMeta | undefined): EmailResult =>
  meta?.emailSent ? "sent" : meta?.emailConfigured ? "failed" : "not-configured"
const UUID = /^[0-9a-f-]{36}$/i
const none = (value: string | undefined) => !value || value === "Unassigned"

/** "J. Foster" or "Jamie Foster" → the matching person. */
function matchPerson<T extends { name: string }>(people: T[], name: string) {
  const wanted = name.trim().toLowerCase()
  const short = /^(\w)\.\s*(.+)$/.exec(wanted)
  return people.find((p) => {
    const full = p.name.toLowerCase()
    if (full === wanted) return true
    if (!short) return false
    const [first, ...rest] = full.split(/\s+/)
    return first?.[0] === short[1] && rest.join(" ") === short[2]
  })
}

/**
 * All server data for the signed-in user, adapted to the frontend types, plus
 * every write action. Each action calls the API, refreshes what it changed and
 * resolves to true on success (errors are reported through `notify`).
 */
export function useCrmData(user: Api.ApiUser | null, notify: (message: string) => void) {
  const role = user?.role
  const staff = role === "admin" || role === "office_staff"

  const [loading, setLoading] = useState(false)
  /** True once the first load for this user has finished (until then screens show skeletons). */
  const [ready, setReady] = useState(false)
  const [loadError, setLoadError] = useState("")
  const [jobs, setJobs] = useState<Job[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [estimates, setEstimates] = useState<Estimate[]>([])
  const [subcontractors, setSubcontractors] = useState<Subcontractor[]>([])
  const [photos, setPhotos] = useState<PropertyPhoto[]>([])
  const [documents, setDocuments] = useState<VaultDocument[]>([])
  const [templates, setTemplates] = useState<DocumentTemplate[]>([])
  const [directory, setDirectory] = useState<DirectoryUser[]>([])
  const [emailEnabled, setEmailEnabled] = useState(false)
  const [companyContact, setCompanyContact] = useState<{ companyName: string; email: string; phone: string } | null>(null)
  const [events, setEvents] = useState<CalendarEvent[]>([])
  const [jobResources, setJobResources] = useState<JobResourceRecord[]>([])
  const [pipelineStages, setPipelineStages] = useState<string[]>([])
  const [customFields, setCustomFields] = useState<CustomFieldDefinition[]>([])
  const [auditEntries, setAuditEntries] = useState<AuditEntry[]>([])
  const [notifications, setNotifications] = useState<AppNotification[]>([])
  const [currentClient, setCurrentClient] = useState<Client | null>(null)
  const [currentSubcontractor, setCurrentSubcontractor] = useState<Subcontractor | null>(null)

  // Raw records for id lookups (the UI works with names and codes).
  const raw = useRef({
    clients: [] as Api.ApiClient[],
    stages: [] as Api.ApiStage[],
    subs: [] as Api.ApiSubcontractor[],
    events: [] as Api.ApiEvent[],
    directory: [] as DirectoryUser[],
  })

  // ─── Loaders ───────────────────────────────────────────────

  const load = {
    jobs: async () => setJobs((await api.all<Api.ApiJob>(staff ? "/jobs" : "/me/jobs")).map(A.toJob)),
    clients: async () => {
      raw.current.clients = await api.all<Api.ApiClient>("/clients")
      setClients(raw.current.clients.map(A.toClient))
    },
    estimates: async () => setEstimates((await api.get<Api.ApiEstimate[]>("/estimates")).map(A.toEstimate)),
    subs: async () => {
      raw.current.subs = await api.get<Api.ApiSubcontractor[]>("/subcontractors")
      setSubcontractors(raw.current.subs.map(A.toSubcontractor))
    },
    photos: async () => setPhotos((await api.get<Api.ApiPhoto[]>("/photos")).map(A.toPhoto)),
    documents: async () => setDocuments((await api.get<Api.ApiDocument[]>("/documents")).map(A.toDocument)),
    templates: async () =>
      setTemplates((await api.get<Api.ApiDocumentTemplate[]>("/document-templates")).map(A.toTemplate)),
    events: async () => {
      raw.current.events = await api.get<Api.ApiEvent[]>("/events")
      setEvents(raw.current.events.map(A.toEvent))
    },
    resources: async () => setJobResources((await api.get<Api.ApiResource[]>("/job-resources")).map(A.toResource)),
    stages: async () => {
      raw.current.stages = await api.get<Api.ApiStage[]>("/pipeline-stages")
      setPipelineStages(raw.current.stages.map((s) => s.name))
    },
    customFields: async () => setCustomFields((await api.get<Api.ApiCustomField[]>("/settings/custom-fields")).map(A.toCustomField)),
    directory: async () => {
      raw.current.directory = await api.get<DirectoryUser[]>("/users/directory")
      setDirectory(raw.current.directory)
    },
    audit: async () => {
      if (role === "admin") setAuditEntries((await api.get<Api.ApiAuditLog[]>("/audit-logs?limit=200")).map(A.toAudit))
    },
    status: async () => setEmailEnabled((await api.get<{ email: boolean }>("/status")).email),
    notifications: async () => setNotifications((await api.get<Api.ApiNotification[]>("/me/notifications")).map(A.toNotification)),
  }

  const reload = useCallback(async () => {
    if (!user) return
    setLoading(true)
    setLoadError("")
    try {
      const common = [load.jobs(), load.stages(), load.notifications(), load.status().catch(() => undefined)]
      if (staff) {
        await Promise.all([
          ...common,
          load.clients(),
          load.estimates(),
          load.subs(),
          load.photos(),
          load.documents(),
          load.templates(),
          load.events(),
          load.resources(),
          load.customFields(),
          load.directory(),
          load.audit(),
        ])
      } else if (role === "technician") {
        await Promise.all([...common, load.events(), load.photos(), load.resources()])
      } else if (role === "subcontractor") {
        const [me] = await Promise.all([api.get<Api.ApiSubcontractor>("/subcontractors/me"), ...common, load.events(), load.photos()])
        setCurrentSubcontractor(A.toSubcontractor(me))
      } else if (role === "client") {
        const [me] = await Promise.all([
          api.get<Api.ApiClient>(`/clients/${user.client?.id}`),
          ...common,
          load.documents(),
          api.get<{ companyName: string; email: string; phone: string }>("/settings/contact").then(setCompanyContact).catch(() => undefined),
        ])
        setCurrentClient(A.toClient(me))
      }
    } catch (error) {
      setLoadError(errorMessage(error))
    } finally {
      setLoading(false)
      setReady(true)
    }
  }, [user?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    setReady(false)
    void reload()
  }, [reload])

  /** Runs a write, refreshes the given loaders (and the audit list), reports errors. */
  const run = async (work: () => Promise<unknown>, refresh: (keyof typeof load)[] = []) => {
    try {
      await work()
      await Promise.all([...refresh, "audit" as const].map((key) => load[key]().catch(() => undefined)))
      return true
    } catch (error) {
      notify(errorMessage(error))
      return false
    }
  }

  // ─── Lookups (names → ids) ─────────────────────────────────

  const stageId = (name: Stage) => {
    const stage = raw.current.stages.find((s) => s.name === name)
    if (!stage) throw new Error(`Unknown stage "${name}"`)
    return stage.id
  }
  const personId = (name: string, roles: Api.ApiRole[]) => {
    if (none(name)) return null
    const person = matchPerson(raw.current.directory.filter((u) => roles.includes(u.role)), name)
    if (!person) throw new Error(`"${name}" is not a ${roles.includes("technician") ? "technician" : "manager"} in the system`)
    return person.id
  }
  const technicianIds = (list: string) =>
    list
      .split(",")
      .map((n) => n.trim())
      .filter((n) => !none(n))
      .map((n) => personId(n, ["technician"])!)
  const subId = (name: string) => {
    if (none(name)) return null
    const sub = raw.current.subs.find((s) => s.name.toLowerCase() === name.trim().toLowerCase() || s.code === name)
    if (!sub) throw new Error(`Subcontractor "${name}" not found`)
    return sub.id
  }
  const subIds = (list: string) => list.split(",").map((n) => subId(n)).filter((id): id is string => Boolean(id))
  const clientUuid = (code: string) => raw.current.clients.find((c) => c.code === code)?.id ?? code

  /** Finds a client by name, or creates one from the job's details. */
  const ensureClient = async (job: Job) => {
    const existing = raw.current.clients.find((c) => c.name.toLowerCase() === job.client.trim().toLowerCase())
    if (existing) return existing.id
    const created = await api.post<Api.ApiClient>("/clients", {
      name: job.client.trim(),
      phone: job.phone,
      address: job.address,
      billingAddress: job.address,
      carrier: job.carrier,
      claimNumber: job.claim === "Claim not entered" ? "" : job.claim,
      notes: "Created with new job.",
    })
    raw.current.clients.push(created)
    return created.id
  }

  // ─── Actions ───────────────────────────────────────────────

  const actions = {
    reload,

    moveJob: (id: string, stage: Stage) => run(() => api.patch(`/jobs/${id}/stage`, { stageId: stageId(stage) }), ["jobs"]),

    createJob: (job: Job) =>
      run(async () => {
        const clientId = await ensureClient(job)
        await api.post("/jobs", {
          clientId,
          address: job.address,
          claimNumber: job.claim === "Claim not entered" ? "" : job.claim,
          carrier: job.carrier,
          type: job.type,
          priority: job.priority,
          stageId: stageId(job.stage),
          estimate: job.estimate,
          scheduledDate: A.isoFromDisplay(job.scheduled),
          managerId: personId(job.manager, ["admin", "office_staff"]),
          technicianIds: technicianIds(job.technicians),
          subcontractors: none(job.subcontractor) ? [] : [{ subcontractorId: subId(job.subcontractor), status: job.subStatus }],
          description: job.description,
          customFields: job.customFields ?? {},
        })
      }, ["jobs", "clients", "resources"]),

    /** Saves edited details; returns the server's copy of the job. Stage moves go through moveJob. */
    saveJob: async (updated: Job, previous: Job) => {
      let saved = null as Job | null
      const ok = await run(async () => {
        const body: Record<string, unknown> = {
          type: updated.type,
          priority: updated.priority,
          address: updated.address,
          claimNumber: updated.claim,
          carrier: updated.carrier,
          description: updated.description,
          customFields: updated.customFields ?? {},
          scheduledDate: A.isoFromDisplay(updated.scheduled),
        }
        if (updated.client !== previous.client) body.clientId = await ensureClient(updated)
        if (updated.manager !== previous.manager) body.managerId = personId(updated.manager, ["admin", "office_staff"])
        if (updated.technicians !== previous.technicians) body.technicianIds = technicianIds(updated.technicians)
        if (updated.subcontractor !== previous.subcontractor) {
          body.subcontractors = none(updated.subcontractor) ? [] : [{ subcontractorId: subId(updated.subcontractor), status: "Assignment pending" }]
        }
        saved = A.toJob(await api.patch<Api.ApiJob>(`/jobs/${updated.id}`, body))
      }, ["jobs", "clients"])
      return ok ? saved : null
    },

    loadJobActivity: async (jobId: string) => {
      const logs = await api.get<(Api.ApiAuditLog & { recordLabel?: string })[]>(`/jobs/${jobId}/activity`)
      return logs.map((log) => A.toAudit({ ...log, recordLabel: jobId }))
    },

    saveResource: (record: JobResourceRecord, action: string) =>
      run(async () => {
        const saved = A.toResource(await api.put<Api.ApiResource>(`/job-resources/${record.jobId}`, A.fromResource(record, role === "admin", action)))
        setJobResources((current) => [...current.filter((r) => r.jobId !== saved.jobId), saved])
      }),

    uploadReceipts: (jobId: string, files: File[]) =>
      run(async () => {
        const results = await uploadEach(files, (file) => {
          const form = new FormData()
          form.append("files", file)
          return api.upload<Api.ApiResource>(`/job-resources/${jobId}/receipts`, form)
        })
        const latest = results[results.length - 1]
        if (latest) {
          const saved = A.toResource(latest)
          setJobResources((current) => [...current.filter((r) => r.jobId !== saved.jobId), saved])
        }
      }),

    saveClient: (client: Client, isNew: boolean) =>
      run(
        () => (isNew ? api.post("/clients", A.fromClient(client)) : api.patch(`/clients/${client.id}`, A.fromClient(client))),
        ["clients", "jobs", "estimates"],
      ),

    saveEstimate: (estimate: Estimate, isNew: boolean) =>
      run(
        () => (isNew ? api.post("/estimates", A.fromEstimate(estimate)) : api.patch(`/estimates/${estimate.id}`, A.fromEstimate(estimate))),
        ["estimates", "jobs"],
      ),

    /** Resolves to what happened to the email, or null when the request failed. */
    sendEstimate: async (id: string, mail: { recipient: string; subject: string; message: string }) => {
      let result = null as EmailResult | null
      const ok = await run(async () => {
        const response = await api.postFull<Api.ApiEstimate, EmailMeta>(`/estimates/${id}/send`, mail)
        result = emailResult(response.meta)
      }, ["estimates"])
      return ok ? result : null
    },

    saveSubcontractor: (updated: Subcontractor) =>
      run(async () => {
        await api.patch(`/subcontractors/${updated.id}`, {
          name: updated.name,
          trade: updated.trade,
          phone: updated.phone,
          email: updated.email,
          status: updated.status === "Inactive" ? "Inactive" : "Active",
        })
        await api.put(`/subcontractors/${updated.id}/payment-schedule`, {
          contractTotal: updated.contractTotal,
          tiers: updated.tiers.map((t) => ({ label: t.label, percent: t.percent, paid: t.paid, paidDate: A.isoFromDisplay(t.date), notes: t.notes })),
        })
      }, ["subs", "jobs"]),

    uploadPhotos: (jobId: string, category: PhotoCategory, caption: string, files: File[]) =>
      run(async () => {
        await uploadEach(files, (file) => {
          const form = new FormData()
          form.append("job", jobId)
          form.append("category", category)
          form.append("caption", caption)
          form.append("files", file)
          return api.upload("/photos", form)
        })
      }, ["photos"]),

    deletePhoto: (id: string) => run(() => api.del(`/photos/${id}`), ["photos"]),

    /** Resolves to the saved document (with its real code), or null on error. */
    generateDocument: async (doc: VaultDocument) => {
      let created = null as VaultDocument | null
      const ok = await run(async () => {
        const saved = await api.post<Api.ApiDocument>("/documents", { template: doc.template, job: doc.jobId, name: doc.name, recipient: doc.recipient, content: doc.content })
        created = A.toDocument(saved)
      }, ["documents"])
      return ok ? created : null
    },

    /** "Sent" emails a new signing link (also for a document already sent). */
    setDocumentStatus: async (id: string, status: DocumentStatus) => {
      let result = null as EmailResult | null
      const ok = await run(async () => {
        const doc = documents.find((d) => d.id === id)
        if (status === "Sent") {
          const body = doc && /\S+@\S+\.\S+/.test(doc.recipient) ? { recipient: doc.recipient } : {}
          result = emailResult((await api.postFull<Api.ApiDocument, EmailMeta>(`/documents/${id}/send`, body)).meta)
        } else {
          await api.patch(`/documents/${id}/status`, { status })
        }
      }, ["documents"])
      return { ok, email: result }
    },

    /** Creates the template when it has no id yet, otherwise edits it. */
    saveTemplate: (template: Pick<DocumentTemplate, "id" | "name" | "body">) =>
      run(async () => {
        const body = { name: template.name, body: template.body }
        if (template.id) await api.patch(`/document-templates/${template.id}`, body)
        else await api.post("/document-templates", body)
      }, ["templates"]),

    /** Saves the signed-in user's phone (a client's is on their client record). */
    updateMyPhone: (phone: string) =>
      run(async () => {
        if (role === "client" && user?.client?.id) {
          setCurrentClient(A.toClient(await api.patch<Api.ApiClient>(`/clients/${user.client.id}`, { phone })))
        } else {
          await api.patch("/auth/me", { phone: phone || null })
        }
      }),

    /** Changes the password; other devices are signed out and this one keeps working with a new token. */
    changePassword: (currentPassword: string, newPassword: string) =>
      run(async () => {
        const { token } = await api.post<{ token: string }>("/auth/change-password", { currentPassword, newPassword })
        tokenStore.replace(token)
      }),

    viewDocument: (id: string) => run(() => api.post(`/documents/${id}/view`), ["documents"]),

    signDocument: (id: string, signatureImage: string | null | undefined) =>
      run(() => api.post(`/documents/${id}/sign`, { signerName: user?.name ?? "Client", signatureImage: signatureImage ?? null }), ["documents"]),

    saveEvent: (event: CalendarEvent, isNew: boolean) =>
      run(async () => {
        const existing = raw.current.events.find((e) => e.id === event.id)
        const startsAt = A.eventIso(event.date, event.start)
        let endsAt = A.eventIso(event.date, event.end)
        if (endsAt <= startsAt) endsAt = new Date(new Date(startsAt).getTime() + 60 * 60 * 1000).toISOString()
        const body = {
          title: event.title,
          job: event.jobId,
          scope: event.scope,
          notes: event.notes,
          startsAt,
          endsAt,
          type: event.type,
          adjuster: event.adjuster,
          managerId: personId(event.manager, ["admin", "office_staff"]),
          technicianIds: technicianIds(event.technicians),
          subcontractorIds: subIds(event.subcontractors),
          notify: event.notification === "Sent in app",
        }
        if (isNew || !existing) await api.post("/events", body)
        else await api.patch(`/events/${event.id}`, body)
      }, ["events", "jobs"]),

    notifyEvent: (id: string) => run(() => api.post(`/events/${id}/notify`), ["events"]),

    saveStages: (names: string[]) => run(() => api.put("/pipeline-stages", { names }), ["stages", "jobs"]),

    saveCustomFields: (fields: CustomFieldDefinition[]) =>
      run(
        () =>
          api.put(
            "/settings/custom-fields",
            fields.map((f) => ({ ...(UUID.test(f.id) && { id: f.id }), label: f.label, type: f.type, required: f.required, recordType: f.recordType })),
          ),
        ["customFields"],
      ),

    applyPaymentDefaults: (percentages: number[]) => run(() => api.put("/settings/payment-defaults", { percentages }), ["subs", "jobs"]),

    readNotifications: () => {
      setNotifications((current) => current.map((n) => ({ ...n, read: true })))
      api.post("/me/notifications/read").catch(() => undefined)
    },

    addProgress: (id: string, note: string) => run(() => api.post(`/jobs/${id}/progress`, { note }), ["jobs"]),

    refreshNotifications: () => load.notifications().catch(() => undefined),
  }

  return {
    loading,
    ready,
    loadError,
    jobs,
    clients,
    estimates,
    subcontractors,
    photos,
    documents,
    templates,
    directory,
    emailEnabled,
    companyContact,
    events,
    jobResources,
    pipelineStages,
    customFields,
    auditEntries,
    notifications,
    currentClient,
    currentSubcontractor,
    clientUuid,
    ...actions,
  }
}

export type CrmData = ReturnType<typeof useCrmData>

/** Opens the system file picker (camera on phones) and resolves with the chosen files. */
export function pickFiles({ accept = "image/*", multiple = true, capture = false } = {}) {
  return new Promise<File[]>((resolve) => {
    const input = document.createElement("input")
    input.type = "file"
    input.accept = accept
    input.multiple = multiple
    if (capture) input.setAttribute("capture", "environment")
    input.onchange = () => resolve(Array.from(input.files ?? []))
    input.click()
  })
}
