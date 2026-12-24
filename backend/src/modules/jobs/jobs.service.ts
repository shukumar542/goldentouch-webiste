import type { z } from "zod"
import type { Prisma } from "../../generated/prisma/client.js"
import { prisma, type Db } from "../../lib/prisma.js"
import type { AuthUser } from "../../types/express.js"
import { conflict, notFound, unprocessable } from "../../utils/AppError.js"
import { formatJobNumber, isoDate, money, parseJobNumber } from "../../utils/format.js"
import { pageMeta, toSkipTake } from "../../utils/pagination.js"
import { diff, recordAudit } from "../audit/audit.service.js"
import { notifyUsers } from "../notifications/notifications.service.js"
import { jobScope } from "./jobs.scope.js"
import { jobInclude, toJobDto, type JobWithRelations } from "./jobs.serializer.js"
import type { createJobSchema, listJobsQuery, updateJobSchema } from "./jobs.schemas.js"

type CreateJobInput = z.infer<typeof createJobSchema>
type UpdateJobInput = z.infer<typeof updateJobSchema>

const IN_PROGRESS_STAGE = "In Progress"

/** In-app notice for technicians who were just put on a job (not the person doing it). */
async function notifyAssigned(db: Db, user: AuthUser, userIds: string[], job: { id: string; number: number; propertyAddress: string | null }) {
  await notifyUsers(
    db,
    userIds.filter((id) => id !== user.id),
    {
      title: "New job assignment",
      message: `${formatJobNumber(job.number)}${job.propertyAddress ? ` · ${job.propertyAddress}` : ""}`,
      type: "assignment",
      recordType: "Job",
      recordId: job.id,
    },
  )
}

/** `:id` may be the uuid or the job number ("GTR-1048"). */
function idWhere(idOrNumber: string): Prisma.JobWhereInput {
  const number = parseJobNumber(idOrNumber)
  if (number !== null) return { number }
  return /^[0-9a-f-]{36}$/i.test(idOrNumber) ? { id: idOrNumber } : { id: { in: [] } }
}

/** Loads a job the user is allowed to see, or throws 404. */
async function findScopedJob(user: AuthUser, idOrNumber: string, db: Db = prisma) {
  const job = await db.job.findFirst({ where: { AND: [idWhere(idOrNumber), jobScope(user)] }, include: jobInclude })
  if (!job) throw notFound("Job")
  return job
}

/** Compact, human-readable state used for audit before/after. */
function snapshot(job: JobWithRelations) {
  return {
    client: job.client.name,
    address: job.propertyAddress,
    claimNumber: job.claimNumber,
    carrier: job.carrier,
    type: job.type,
    priority: job.priority,
    stage: job.stage.name,
    estimate: money(job.estimateAmount),
    paid: money(job.paidAmount),
    scheduledDate: isoDate(job.scheduledDate),
    manager: job.manager?.name ?? null,
    technicians: job.technicians.map((t) => t.user.name).sort(),
    subcontractors: job.subcontractors.map((s) => `${s.subcontractor.name} (${s.status}, ${money(s.outstanding)})`).sort(),
    description: job.description,
    customFields: job.customFields,
  }
}

// ─── Validation of linked records ────────────────────────────

async function checkManager(db: Db, managerId: string | null | undefined) {
  if (!managerId) return
  const manager = await db.user.findFirst({ where: { id: managerId, status: "active", role: { in: ["admin", "office_staff"] } } })
  if (!manager) throw unprocessable("Manager must be an active admin or office staff user")
}

async function checkTechnicians(db: Db, ids: string[] | undefined) {
  if (!ids?.length) return []
  const unique = [...new Set(ids)]
  const found = await db.user.count({ where: { id: { in: unique }, status: "active", role: "technician" } })
  if (found !== unique.length) throw unprocessable("Every technicianId must be an active technician")
  return unique
}

async function checkSubcontractors(db: Db, links: UpdateJobInput["subcontractors"]) {
  if (!links?.length) return []
  const unique = [...new Map(links.map((link) => [link.subcontractorId, link])).values()]
  const found = await db.subcontractor.count({ where: { id: { in: unique.map((l) => l.subcontractorId) } } })
  if (found !== unique.length) throw unprocessable("One or more subcontractors were not found")
  return unique
}

async function resolveStage(db: Db, stageId: string | undefined) {
  const stage = stageId
    ? await db.pipelineStage.findUnique({ where: { id: stageId } })
    : await db.pipelineStage.findFirst({ orderBy: { position: "asc" } })
  if (!stage) throw unprocessable(stageId ? "Stage not found" : "No pipeline stages exist yet")
  return stage
}

// ─── Queries ─────────────────────────────────────────────────

export async function listJobs(user: AuthUser, query: z.infer<typeof listJobsQuery>) {
  const filters: Prisma.JobWhereInput[] = [jobScope(user)]

  if (query.q) {
    const number = parseJobNumber(query.q)
    filters.push({
      OR: [
        ...(number !== null ? [{ number }] : []),
        { client: { name: { contains: query.q, mode: "insensitive" } } },
        { propertyAddress: { contains: query.q, mode: "insensitive" } },
        { claimNumber: { contains: query.q, mode: "insensitive" } },
        { carrier: { contains: query.q, mode: "insensitive" } },
      ],
    })
  }
  if (query.stageId) filters.push({ stageId: query.stageId })
  if (query.type) filters.push({ type: query.type })
  if (query.priority) filters.push({ priority: query.priority })
  if (query.carrier) filters.push({ carrier: { equals: query.carrier, mode: "insensitive" } })
  if (query.clientId) filters.push({ clientId: query.clientId })
  if (query.managerId) filters.push({ managerId: query.managerId })
  if (query.technicianId) filters.push({ technicians: { some: { userId: query.technicianId } } })
  if (query.subcontractorId) filters.push({ subcontractors: { some: { subcontractorId: query.subcontractorId } } })
  if (query.active !== undefined) filters.push({ stage: { isFinal: !query.active } })
  if (query.from) filters.push({ scheduledDate: { gte: new Date(query.from) } })
  if (query.to) filters.push({ scheduledDate: { lte: new Date(query.to) } })
  if (query.payment) {
    const estimate = prisma.job.fields.estimateAmount
    filters.push(
      query.payment === "paid"
        ? { paidAmount: { gte: estimate } }
        : query.payment === "partial"
          ? { paidAmount: { gt: 0, lt: estimate } }
          : { paidAmount: { lte: 0, lt: estimate } },
    )
  }

  const where: Prisma.JobWhereInput = { AND: filters }
  const field = query.sort.replace("-", "") as "number" | "scheduledDate" | "updatedAt" | "createdAt"
  const [rows, total] = await Promise.all([
    prisma.job.findMany({
      where,
      include: jobInclude,
      orderBy: [{ [field]: query.sort.startsWith("-") ? "desc" : "asc" }, { number: "desc" }],
      ...toSkipTake(query),
    }),
    prisma.job.count({ where }),
  ])
  return { data: rows.map((job) => toJobDto(job, user)), meta: pageMeta(query, total) }
}

export async function getJob(user: AuthUser, idOrNumber: string) {
  return toJobDto(await findScopedJob(user, idOrNumber), user)
}

export async function getJobActivity(user: AuthUser, idOrNumber: string) {
  const job = await findScopedJob(user, idOrNumber)
  const logs = await prisma.auditLog.findMany({
    where: { recordType: "Job", recordId: job.id },
    include: { user: { select: { id: true, name: true } } },
    orderBy: { createdAt: "desc" },
    take: 200,
  })
  return logs.map((log) => ({
    id: log.id,
    action: log.action,
    category: log.category,
    user: log.user,
    before: log.before,
    after: log.after,
    createdAt: log.createdAt,
  }))
}

// ─── Writes ──────────────────────────────────────────────────

export async function createJob(user: AuthUser, input: CreateJobInput) {
  return prisma.$transaction(async (tx) => {
    const client = await tx.client.findUnique({ where: { id: input.clientId } })
    if (!client) throw unprocessable("Client not found")
    const stage = await resolveStage(tx, input.stageId)
    await checkManager(tx, input.managerId)
    const technicianIds = await checkTechnicians(tx, input.technicianIds)
    const subcontractors = await checkSubcontractors(tx, input.subcontractors)

    const created = await tx.job.create({
      data: {
        clientId: client.id,
        // Property details default to the client's, but can differ per job.
        propertyAddress: input.address ?? client.address,
        claimNumber: input.claimNumber ?? client.claimNumber,
        carrier: input.carrier ?? client.carrier,
        type: input.type,
        priority: input.priority,
        stageId: stage.id,
        estimateAmount: input.estimate,
        paidAmount: input.paid,
        scheduledDate: input.scheduledDate ? new Date(input.scheduledDate) : null,
        managerId: input.managerId ?? null,
        description: input.description,
        customFields: input.customFields,
        completedAt: stage.isFinal ? new Date() : null,
        createdById: user.id,
        technicians: { create: technicianIds.map((userId) => ({ userId })) },
        subcontractors: { create: subcontractors },
      },
      include: jobInclude,
    })
    await recordAudit(tx, {
      userId: user.id,
      action: "Job created",
      category: "Job",
      recordType: "Job",
      recordId: created.id,
      after: { jobNumber: formatJobNumber(created.number), ...snapshot(created) },
    })
    await notifyAssigned(tx, user, technicianIds, created)
    return toJobDto(created, user)
  })
}

export async function updateJob(user: AuthUser, idOrNumber: string, input: UpdateJobInput) {
  return prisma.$transaction(async (tx) => {
    const existing = await findScopedJob(user, idOrNumber, tx)

    if (input.clientId && !(await tx.client.findUnique({ where: { id: input.clientId } }))) throw unprocessable("Client not found")
    const stage = input.stageId && input.stageId !== existing.stageId ? await resolveStage(tx, input.stageId) : null
    await checkManager(tx, input.managerId)
    const technicianIds = input.technicianIds && (await checkTechnicians(tx, input.technicianIds))
    const subcontractors = input.subcontractors && (await checkSubcontractors(tx, input.subcontractors))

    let addedTechnicians: string[] = []
    if (technicianIds) {
      const before = new Set((await tx.jobTechnician.findMany({ where: { jobId: existing.id }, select: { userId: true } })).map((t) => t.userId))
      addedTechnicians = technicianIds.filter((id) => !before.has(id))
      await tx.jobTechnician.deleteMany({ where: { jobId: existing.id } })
      await tx.jobTechnician.createMany({ data: technicianIds.map((userId) => ({ jobId: existing.id, userId })) })
    }
    if (subcontractors) {
      await tx.jobSubcontractor.deleteMany({ where: { jobId: existing.id } })
      await tx.jobSubcontractor.createMany({ data: subcontractors.map((link) => ({ ...link, jobId: existing.id })) })
    }

    const updated = await tx.job.update({
      where: { id: existing.id },
      data: {
        clientId: input.clientId,
        propertyAddress: input.address,
        claimNumber: input.claimNumber,
        carrier: input.carrier,
        type: input.type,
        priority: input.priority,
        estimateAmount: input.estimate,
        paidAmount: input.paid,
        scheduledDate: input.scheduledDate === undefined ? undefined : input.scheduledDate ? new Date(input.scheduledDate) : null,
        managerId: input.managerId,
        description: input.description,
        customFields: input.customFields,
        ...(stage && stageFields(stage.isFinal, existing.completedAt, stage.id)),
      },
      include: jobInclude,
    })

    const changes = diff(snapshot(existing), snapshot(updated))
    if (changes.changed.length) {
      await recordAudit(tx, {
        userId: user.id,
        action: "Job details updated",
        category: "Job",
        recordType: "Job",
        recordId: existing.id,
        before: changes.before,
        after: changes.after,
      })
    }
    await notifyAssigned(tx, user, addedTechnicians, updated)
    return toJobDto(updated, user)
  })
}

/** Stage columns to write when a job moves; completion time follows the final stage. */
function stageFields(isFinal: boolean, completedAt: Date | null, stageId: string) {
  return {
    stageId,
    stageChangedAt: new Date(),
    completedAt: isFinal ? (completedAt ?? new Date()) : null,
  }
}

async function moveToStage(tx: Db, user: AuthUser, job: JobWithRelations, stage: { id: string; name: string; isFinal: boolean }, action: string) {
  const updated = await tx.job.update({
    where: { id: job.id },
    data: stageFields(stage.isFinal, job.completedAt, stage.id),
    include: jobInclude,
  })
  await recordAudit(tx, {
    userId: user.id,
    action,
    category: "Job",
    recordType: "Job",
    recordId: job.id,
    before: { stage: job.stage.name },
    after: { stage: stage.name },
  })
  return updated
}

export async function changeStage(user: AuthUser, idOrNumber: string, stageId: string) {
  return prisma.$transaction(async (tx) => {
    const job = await findScopedJob(user, idOrNumber, tx)
    if (job.stageId === stageId) return toJobDto(job, user)
    const stage = await resolveStage(tx, stageId)
    return toJobDto(await moveToStage(tx, user, job, stage, "Job stage changed"), user)
  })
}

export async function completeJob(user: AuthUser, idOrNumber: string) {
  return prisma.$transaction(async (tx) => {
    const job = await findScopedJob(user, idOrNumber, tx)
    const finalStage = await tx.pipelineStage.findFirst({ where: { isFinal: true } })
    if (!finalStage) throw conflict("No final stage is configured (Settings → Pipeline)")
    if (job.stageId === finalStage.id) return toJobDto(job, user)
    return toJobDto(await moveToStage(tx, user, job, finalStage, "Job marked completed"), user)
  })
}

/**
 * Field update from a technician or subcontractor on their own job.
 * A technician's update moves the job to "In Progress" (unless it is already finished).
 */
export async function addProgress(user: AuthUser, idOrNumber: string, note: string) {
  return prisma.$transaction(async (tx) => {
    let job = await findScopedJob(user, idOrNumber, tx)
    if (user.role === "technician" && !job.stage.isFinal && job.stage.name !== IN_PROGRESS_STAGE) {
      const inProgress = await tx.pipelineStage.findUnique({ where: { name: IN_PROGRESS_STAGE } })
      if (inProgress) job = await moveToStage(tx, user, job, inProgress, "Job stage changed by field update")
    }
    await recordAudit(tx, {
      userId: user.id,
      action: user.role === "technician" ? "Technician progress update submitted" : "Subcontractor progress update submitted",
      category: "Field update",
      recordType: "Job",
      recordId: job.id,
      after: { note },
    })
    return toJobDto(job, user)
  })
}
