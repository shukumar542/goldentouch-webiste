import { Router } from "express"
import { z } from "zod"
import type { Prisma } from "../../generated/prisma/client.js"
import { currentUser } from "../../middleware/authenticate.js"
import { authorize, STAFF } from "../../middleware/authorize.js"
import { prisma, type Db } from "../../lib/prisma.js"
import type { AuthUser } from "../../types/express.js"
import { notFound, unprocessable } from "../../utils/AppError.js"
import { formatJobNumber, parseJobNumber } from "../../utils/format.js"
import { recordAudit } from "../audit/audit.service.js"
import { notifyUsers } from "../notifications/notifications.service.js"

export const eventsRouter = Router()

export const EVENT_TYPES = ["Inspection", "Restoration", "Follow-up", "Other"] as const

const include = {
  job: { select: { id: true, number: true, propertyAddress: true, client: { select: { id: true, name: true } } } },
  manager: { select: { id: true, name: true } },
  technicians: { include: { user: { select: { id: true, name: true } } } },
  subcontractors: { include: { subcontractor: { select: { id: true, code: true, name: true } } } },
} satisfies Prisma.CalendarEventInclude
type EventWithRelations = Prisma.CalendarEventGetPayload<{ include: typeof include }>

const toDto = (e: EventWithRelations) => ({
  id: e.id,
  title: e.title,
  jobId: e.job.id,
  jobNumber: formatJobNumber(e.job.number),
  client: e.job.client,
  address: e.job.propertyAddress,
  scope: e.scope,
  notes: e.notes,
  startsAt: e.startsAt,
  endsAt: e.endsAt,
  type: e.type,
  adjuster: e.adjuster,
  manager: e.manager,
  technicians: e.technicians.map((t) => t.user),
  subcontractors: e.subcontractors.map((s) => s.subcontractor),
  notificationSentAt: e.notificationSentAt,
  updatedAt: e.updatedAt,
})

/** Which events a user sees: staff all; technicians/subcontractors only events they are assigned to. */
function eventScope(user: AuthUser): Prisma.CalendarEventWhereInput {
  if (user.role === "technician") return { technicians: { some: { userId: user.id } } }
  if (user.role === "subcontractor") return { subcontractors: { some: { subcontractorId: user.subcontractorId ?? "00000000-0000-0000-0000-000000000000" } } }
  if (user.role === "client") return { id: { in: [] } }
  return {}
}

const schema = z.object({
  title: z.string().trim().min(1).max(200),
  job: z.string().min(1).max(64),
  scope: z.string().trim().max(5000).default(""),
  notes: z.string().trim().max(5000).default(""),
  startsAt: z.coerce.date(),
  endsAt: z.coerce.date(),
  type: z.enum(EVENT_TYPES).default("Other"),
  adjuster: z.string().trim().max(120).default(""),
  managerId: z.string().uuid().nullish(),
  technicianIds: z.array(z.string().uuid()).max(20).default([]),
  subcontractorIds: z.array(z.string().uuid()).max(20).default([]),
  /** Create in-app notifications for the assigned technicians. */
  notify: z.boolean().default(false),
})

async function resolveJob(db: Db, value: string) {
  const number = parseJobNumber(value)
  const job = await db.job.findFirst({ where: number !== null ? { number } : { id: value } })
  if (!job) throw unprocessable("Job not found")
  return job
}

async function save(user: AuthUser, input: z.infer<typeof schema>, existing?: EventWithRelations) {
  if (input.endsAt <= input.startsAt) throw unprocessable("End time must be after start time")
  return prisma.$transaction(async (tx) => {
    const job = await resolveJob(tx, input.job)
    const technicians = await tx.user.findMany({ where: { id: { in: input.technicianIds }, role: "technician" }, select: { id: true } })
    if (technicians.length !== new Set(input.technicianIds).size) throw unprocessable("Every technicianId must be a technician")
    const data = {
      title: input.title,
      jobId: job.id,
      scope: input.scope,
      notes: input.notes,
      startsAt: input.startsAt,
      endsAt: input.endsAt,
      type: input.type,
      adjuster: input.adjuster,
      managerId: input.managerId ?? null,
      ...(input.notify && { notificationSentAt: new Date() }),
    }
    const links = {
      technicians: { create: [...new Set(input.technicianIds)].map((userId) => ({ userId })) },
      subcontractors: { create: [...new Set(input.subcontractorIds)].map((subcontractorId) => ({ subcontractorId })) },
    }
    let event: EventWithRelations
    if (existing) {
      await tx.eventTechnician.deleteMany({ where: { eventId: existing.id } })
      await tx.eventSubcontractor.deleteMany({ where: { eventId: existing.id } })
      event = await tx.calendarEvent.update({ where: { id: existing.id }, data: { ...data, ...links }, include })
    } else {
      event = await tx.calendarEvent.create({ data: { ...data, ...links }, include })
    }
    // The job's scheduled date follows its calendar event.
    await tx.job.update({ where: { id: job.id }, data: { scheduledDate: new Date(input.startsAt.toISOString().slice(0, 10)) } })
    if (input.notify) {
      await notifyUsers(tx, input.technicianIds, {
        title: existing ? "Schedule changed" : "New job assignment",
        message: `${event.title} · ${formatJobNumber(job.number)} · ${input.startsAt.toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" })}`,
        type: "schedule",
        recordType: "CalendarEvent",
        recordId: event.id,
      })
    }
    await recordAudit(tx, {
      userId: user.id,
      action: existing ? "Schedule changed" : "Calendar event created",
      category: "Schedule",
      recordType: "Job",
      recordId: job.id,
      after: { event: event.title, startsAt: input.startsAt.toISOString() },
    })
    return event
  })
}

eventsRouter.get("/", async (req, res) => {
  const user = currentUser(req)
  const { from, to } = z.object({ from: z.coerce.date().optional(), to: z.coerce.date().optional() }).parse(req.query)
  const rows = await prisma.calendarEvent.findMany({
    where: { AND: [eventScope(user), from ? { endsAt: { gte: from } } : {}, to ? { startsAt: { lte: to } } : {}] },
    include,
    orderBy: { startsAt: "asc" },
  })
  res.json({ data: rows.map(toDto) })
})

eventsRouter.post("/", authorize(...STAFF), async (req, res) => {
  res.status(201).json({ data: toDto(await save(currentUser(req), schema.parse(req.body))) })
})

eventsRouter.patch("/:id", authorize(...STAFF), async (req, res) => {
  const existing = await prisma.calendarEvent.findUnique({ where: { id: z.string().uuid().parse(req.params.id) }, include })
  if (!existing) throw notFound("Event")
  res.json({ data: toDto(await save(currentUser(req), schema.parse(req.body), existing)) })
})

/** "Notify team": in-app notifications for the assigned technicians (email/SMS not connected yet). */
eventsRouter.post("/:id/notify", authorize(...STAFF), async (req, res) => {
  const existing = await prisma.calendarEvent.findUnique({ where: { id: z.string().uuid().parse(req.params.id) }, include })
  if (!existing) throw notFound("Event")
  const event = await prisma.$transaction(async (tx) => {
    await notifyUsers(
      tx,
      existing.technicians.map((t) => t.user.id),
      {
        title: "Schedule reminder",
        message: `${existing.title} · ${formatJobNumber(existing.job.number)} · ${existing.startsAt.toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" })}`,
        type: "schedule",
        recordType: "CalendarEvent",
        recordId: existing.id,
      },
    )
    await recordAudit(tx, { userId: currentUser(req).id, action: "Schedule notification sent", category: "Schedule", recordType: "Job", recordId: existing.job.id })
    return tx.calendarEvent.update({ where: { id: existing.id }, data: { notificationSentAt: new Date() }, include })
  })
  res.json({ data: toDto(event), meta: { notified: existing.technicians.length } })
})

eventsRouter.delete("/:id", authorize(...STAFF), async (req, res) => {
  const existing = await prisma.calendarEvent.findUnique({ where: { id: z.string().uuid().parse(req.params.id) } })
  if (!existing) throw notFound("Event")
  await prisma.$transaction([
    prisma.calendarEvent.delete({ where: { id: existing.id } }),
    prisma.auditLog.create({
      data: { userId: currentUser(req).id, action: "Calendar event deleted", category: "Schedule", recordType: "Job", recordId: existing.jobId, after: { event: existing.title } },
    }),
  ])
  res.status(204).end()
})
