/**
 * Maps backend responses to the frontend's existing types (src/types), so the
 * screens stay unchanged. Human-readable codes (GTR-1048, CL-2401, SUB-101,
 * EST-25-184, DOC-310) are used as ids in the UI; the backend accepts them in URLs.
 */
import type { DemoRole } from "@/types/auth"
import type { CalendarEvent } from "@/types/calendar"
import type { Client } from "@/types/client"
import type { DocumentStatus, DocumentTemplate, VaultDocument } from "@/types/document"
import type { DryLog, DryLogContent } from "@/types/dryLog"
import type { Estimate, EstimateStatus } from "@/types/estimate"
import type { Job } from "@/types/job"
import type { AppNotification } from "@/types/notification"
import type { ServiceType } from "@/types/payments"
import type { PhotoCategory, PropertyPhoto } from "@/types/photo"
import type { JobResourceRecord, MaterialItem } from "@/types/resources"
import type { AuditEntry, CustomFieldDefinition } from "@/types/settings"
import type { Subcontractor } from "@/types/subcontractor"
import type { SubcontractorPurchase, SubcontractorReceipt } from "@/types/subcontractorSheet"
import type * as Api from "./types"
import { fileUrl } from "@/api/client"

// ─── Roles ───────────────────────────────────────────────────

const ROLE_NAMES: Record<Api.ApiRole, DemoRole> = {
  admin: "Admin / Management",
  office_staff: "Office Staff / Project Manager",
  technician: "Technician / Field Team",
  subcontractor: "Subcontractor",
  client: "Client / Property Owner",
}
export const toRole = (role: Api.ApiRole) => ROLE_NAMES[role]

// ─── Dates ───────────────────────────────────────────────────

/** "2025-06-18" → "Jun 18, 2025" (date-only values, no timezone shift). */
export function displayDate(iso: string | null | undefined) {
  if (!iso) return ""
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number)
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })
}

/** "Jun 18, 2025" / "2025-06-18" → "2025-06-18" (or null). */
export function isoFromDisplay(value: string | null | undefined) {
  if (!value) return null
  if (/^\d{4}-\d{2}-\d{2}/.test(value)) return value.slice(0, 10)
  const time = Date.parse(`${value} UTC`)
  return Number.isNaN(time) ? null : new Date(time).toISOString().slice(0, 10)
}

/** "Just now", "2 hours ago", "Jun 12, 2025". */
export function relativeTime(iso: string) {
  const diff = Date.now() - new Date(iso).getTime()
  const minutes = Math.round(diff / 60000)
  if (minutes < 1) return "Just now"
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`
  const days = Math.round(hours / 24)
  if (days < 7) return `${days} day${days === 1 ? "" : "s"} ago`
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
}

const dateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }).replace(", ", " ").replace(/, (\d)/, " at $1")

/** Calendar times are business wall-clock times stored as UTC. */
const clock = (iso: string) => new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "UTC" })

// ─── Records ─────────────────────────────────────────────────

export function toJob(job: Api.ApiJob): Job {
  const sub = job.subcontractors[0]
  return {
    id: job.jobNumber,
    client: job.client.name,
    phone: job.client.phone,
    address: job.address,
    claim: job.claimNumber,
    carrier: job.carrier,
    type: job.type,
    priority: job.priority,
    stage: job.stage.name,
    estimate: job.estimate ?? 0,
    paid: job.paid ?? 0,
    subcontractor: sub?.name ?? "Unassigned",
    subStatus: sub?.status || (sub ? "Assignment pending" : "Not assigned"),
    subOutstanding: sub?.outstanding ?? 0,
    days: job.daysInStage,
    scheduled: job.scheduledDate ? displayDate(job.scheduledDate) : "Not scheduled",
    manager: job.manager?.name ?? "Unassigned",
    technicians: job.technicians.map((t) => t.name).join(", ") || "Unassigned",
    description: job.description,
    updated: relativeTime(job.updatedAt),
    updatedAt: job.updatedAt,
    customFields: job.customFields,
  }
}

export function toClient(client: Api.ApiClient): Client {
  return {
    id: client.code,
    name: client.name,
    phone: client.phone,
    alternatePhone: client.alternatePhone,
    email: client.email,
    address: client.address,
    billingAddress: client.billingAddress,
    carrier: client.carrier,
    policy: client.policyNumber,
    claim: client.claimNumber,
    deductible: client.deductible,
    coverage: client.coverage,
    adjuster: client.adjusterName,
    adjusterPhone: client.adjusterPhone,
    adjusterEmail: client.adjusterEmail,
    notes: client.notes,
    lastActivity: relativeTime(client.updatedAt),
    updatedAt: client.updatedAt,
    customFields: client.customFields ?? {},
  }
}

/** Client → API body (create / update). */
export const fromClient = (client: Client) => ({
  name: client.name,
  phone: client.phone,
  alternatePhone: client.alternatePhone,
  email: client.email,
  address: client.address,
  billingAddress: client.billingAddress,
  carrier: client.carrier,
  policyNumber: client.policy,
  claimNumber: client.claim,
  deductible: client.deductible || 0,
  coverage: client.coverage || 0,
  adjusterName: client.adjuster,
  adjusterPhone: client.adjusterPhone,
  adjusterEmail: client.adjusterEmail,
  notes: client.notes,
  customFields: client.customFields ?? {},
})

/** A minimal Client built from a job (technicians cannot read client records). */
export const clientFromJob = (job: Job): Client => ({
  id: "",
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
  notes: "",
  lastActivity: "",
})

export const toEstimate = (e: Api.ApiEstimate): Estimate => ({
  id: e.code,
  jobId: e.jobNumber,
  client: e.client.name,
  date: displayDate(e.date),
  scope: e.scope,
  amount: e.amount,
  paid: e.paid,
  recipient: e.recipient,
  status: e.status as EstimateStatus,
  serviceType: (e.serviceType ?? null) as ServiceType | null,
  updated: relativeTime(e.updatedAt),
  lineItems: (e.lineItems ?? []).map(({ description, quantity, unit, unitPrice }) => ({ description, quantity, unit, unitPrice })),
  customFields: e.customFields ?? {},
})

export const fromEstimate = (e: Estimate) => ({
  job: e.jobId,
  date: isoFromDisplay(e.date) ?? new Date().toISOString().slice(0, 10),
  scope: e.scope,
  amount: e.amount,
  paid: e.paid,
  recipient: e.recipient,
  status: e.status,
  serviceType: e.serviceType ?? null,
  customFields: e.customFields ?? {},
  // When items are sent the server sets the amount to their total.
  ...(e.lineItems?.length && {
    lineItems: e.lineItems
      .filter((item) => item.description.trim())
      .map((item) => ({ ...item, description: item.description.trim(), unit: item.unit.trim() })),
  }),
})

export const toSubcontractor = (s: Api.ApiSubcontractor): Subcontractor => ({
  id: s.code,
  name: s.name,
  trade: s.trade,
  phone: s.phone,
  email: s.email,
  status: s.status,
  contractTotal: s.contractTotal,
  jobIds: s.jobs.map((j) => j.jobNumber),
  tiers: s.tiers.map((t) => ({ label: t.label, percent: t.percent, paid: t.paid, date: displayDate(t.paidDate), notes: t.notes })),
})

export const toPhoto = (p: Api.ApiPhoto): PropertyPhoto => ({
  id: p.id,
  jobId: p.jobNumber,
  client: p.client,
  category: p.category as PhotoCategory,
  url: fileUrl(p.url) ?? "",
  caption: p.caption,
  uploaded: relativeTime(p.createdAt),
  author: p.author,
})

export const toDocument = (d: Api.ApiDocument): VaultDocument => ({
  id: d.code,
  name: d.name,
  client: d.client.name,
  jobId: d.jobNumber,
  template: d.template,
  created: displayDate(d.createdAt),
  sent: d.sentAt ? displayDate(d.sentAt) : "",
  recipient: d.recipient,
  status: d.status as DocumentStatus,
  content: d.content,
  updated: relativeTime(d.updatedAt),
})

export const toTemplate = (t: Api.ApiDocumentTemplate): DocumentTemplate => ({
  id: t.id,
  name: t.name,
  body: t.body,
  fields: t.fields,
  updated: displayDate(t.updatedAt),
})

export const toEvent = (e: Api.ApiEvent): CalendarEvent => ({
  id: e.id,
  title: e.title,
  jobId: e.jobNumber,
  client: e.client.name,
  address: e.address,
  scope: e.scope,
  date: e.startsAt.slice(0, 10),
  start: clock(e.startsAt),
  end: clock(e.endsAt),
  manager: e.manager?.name ?? "",
  technicians: e.technicians.map((t) => t.name).join(", "),
  subcontractors: e.subcontractors.map((s) => s.name).join(", "),
  adjuster: e.adjuster,
  notes: e.notes,
  type: e.type,
  notification: e.notificationSentAt ? "Sent in app" : "Not sent",
})

/** "2026-12-23" + "9:00 AM" → ISO (wall-clock stored as UTC). */
export function eventIso(day: string, time: string) {
  const [, h = "9", m = "0", ampm = "AM"] = /(\d+):(\d+)\s*(AM|PM)/i.exec(time) ?? []
  let hours = Number(h) % 12
  if (ampm.toUpperCase() === "PM") hours += 12
  const [year, month, date] = day.split("-").map(Number)
  return new Date(Date.UTC(year, month - 1, date, hours, Number(m))).toISOString()
}

export const toResource = (r: Api.ApiResource): JobResourceRecord => ({
  jobId: r.jobNumber,
  equipment: r.equipment,
  materials: r.materials.map((m) => ({ ...m, category: m.category as MaterialItem["category"] })),
  vehicles: r.vehicles,
  receipts: (r.receipts ?? []).map((receipt) => ({
    id: receipt.id,
    fileName: receipt.fileName,
    store: receipt.store,
    date: displayDate(receipt.date),
    status: receipt.status as "Processing" | "Ready for review" | "Saved",
    previewUrl: fileUrl(receipt.previewUrl),
    fileType: receipt.fileType ?? undefined,
    lines: receipt.lines,
  })),
})

export const fromResource = (record: JobResourceRecord, includeReceipts: boolean, action: string) => ({
  equipment: record.equipment.map(({ name, quantity, daysUsed, dailyCost }) => ({ name, quantity, daysUsed, dailyCost })),
  materials: record.materials.map(({ category, subCategory, quantity, unit, unitCost }) => ({ category, subCategory, quantity, unit, unitCost })),
  vehicles: record.vehicles.map(({ name, daysUsed, dailyCost }) => ({ name, daysUsed: daysUsed ?? null, dailyCost: dailyCost ?? null })),
  ...(includeReceipts && {
    receipts: record.receipts
      .filter((r) => /^[0-9a-f-]{36}$/i.test(r.id))
      .map((r) => ({
        id: r.id,
        store: r.store,
        date: isoFromDisplay(r.date),
        status: r.status,
        lines: r.lines.map(({ item, store, quantity, unitPrice, paidAmount, pendingAmount }) => ({ item: item || "Item", store, quantity, unitPrice, paidAmount, pendingAmount })),
      })),
  }),
  action,
})

export const toAudit = (log: Api.ApiAuditLog): AuditEntry => ({
  id: log.id,
  action: log.action,
  user: log.user?.name ?? "System",
  timestamp: dateTime(log.createdAt),
  record: log.recordLabel ?? "",
  type: log.category,
})

export const toNotification = (n: Api.ApiNotification): AppNotification => ({
  id: n.id,
  title: n.title,
  message: n.message,
  time: relativeTime(n.createdAt),
  read: n.read,
})

export const toCustomField = (f: Api.ApiCustomField): CustomFieldDefinition => ({
  id: f.id,
  label: f.label,
  type: f.type as CustomFieldDefinition["type"],
  required: f.required,
  recordType: f.recordType as CustomFieldDefinition["recordType"],
})

export const toSheet = (sheet: Api.ApiSheet): { receipts: SubcontractorReceipt[]; purchases: SubcontractorPurchase[] } => {
  const codeByReceipt = new Map(sheet.receipts.map((r) => [r.id, r.subcontractorCode]))
  return {
    receipts: sheet.receipts.map((r) => ({
      id: r.id,
      subcontractorId: r.subcontractorCode,
      fileName: r.fileName,
      store: r.store,
      purchaseDate: r.purchaseDate,
      status: r.status,
      previewUrl: fileUrl(r.previewUrl),
    })),
    purchases: sheet.purchases.map((p) => ({
      id: p.id,
      receiptId: p.receiptId,
      subcontractorId: codeByReceipt.get(p.receiptId) ?? "",
      item: p.item,
      quantity: p.quantity,
      unitPrice: p.unitPrice,
      jobId: p.jobNumber,
    })),
  }
}

export const toDryLog = (log: Api.ApiDryLog): DryLog => ({
  jobId: log.jobId,
  content: log.content as DryLogContent,
  updatedAt: log.updatedAt,
  updatedBy: log.updatedBy,
  versions: log.versions.map((v) => ({ ...v, content: v.content as DryLogContent })),
})
