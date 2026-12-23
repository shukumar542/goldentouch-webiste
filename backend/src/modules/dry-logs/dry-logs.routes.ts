import { Router } from "express"
import { z } from "zod"
import type { Prisma } from "../../generated/prisma/client.js"
import { env } from "../../config/env.js"
import { currentUser } from "../../middleware/authenticate.js"
import { authorize, STAFF } from "../../middleware/authorize.js"
import { sendMail } from "../../lib/mailer.js"
import { prisma } from "../../lib/prisma.js"
import type { AuthUser } from "../../types/express.js"
import { badRequest, conflict, notFound } from "../../utils/AppError.js"
import { formatJobNumber, parseJobNumber } from "../../utils/format.js"
import { recordAudit } from "../audit/audit.service.js"
import { jobScope } from "../jobs/jobs.scope.js"

/**
 * One dry log per job (admin, office, technicians on their own jobs).
 * The nested content (info → levels → rooms → readings) is stored as JSONB,
 * exactly the shape of frontend/src/types/dryLog.ts → DryLogContent.
 */
export const dryLogsRouter = Router()
dryLogsRouter.use(authorize(...STAFF, "technician"))

const MAX_VERSIONS = 30
const include = {
  job: { select: { id: true, number: true } },
  versions: { orderBy: { savedAt: "desc" }, take: MAX_VERSIONS },
} satisfies Prisma.DryLogInclude
type DryLogWithVersions = Prisma.DryLogGetPayload<{ include: typeof include }>

const toDto = (log: DryLogWithVersions) => ({
  id: log.id,
  jobId: formatJobNumber(log.job.number),
  jobUuid: log.job.id,
  content: log.content,
  updatedAt: log.updatedAt,
  updatedBy: log.updatedByName,
  versions: log.versions.map((v) => ({ id: v.id, savedAt: v.savedAt, savedBy: v.savedByName, note: v.note, content: v.content })),
})

/** Loose structural check — the editor owns the exact shape. */
const contentSchema = z
  .object({ info: z.record(z.string(), z.unknown()), levels: z.array(z.unknown()).max(50) })
  .passthrough()
  .refine((value) => JSON.stringify(value).length < 2_000_000, "Dry log is too large")

async function scopedJob(user: AuthUser, value: string) {
  const number = parseJobNumber(value)
  const job = await prisma.job.findFirst({ where: { AND: [number !== null ? { number } : { id: value }, jobScope(user)] } })
  if (!job) throw notFound("Job")
  return job
}

async function findLog(user: AuthUser, jobValue: string) {
  const job = await scopedJob(user, jobValue)
  const log = await prisma.dryLog.findUnique({ where: { jobId: job.id }, include })
  if (!log) throw notFound("Dry log")
  return log
}

const sameContent = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

async function trimVersions(dryLogId: string) {
  const old = await prisma.dryLogVersion.findMany({ where: { dryLogId }, orderBy: { savedAt: "desc" }, skip: MAX_VERSIONS, select: { id: true } })
  if (old.length) await prisma.dryLogVersion.deleteMany({ where: { id: { in: old.map((v) => v.id) } } })
}

/** Every dry log the user can open. */
dryLogsRouter.get("/", async (req, res) => {
  const logs = await prisma.dryLog.findMany({ where: { job: jobScope(currentUser(req)) }, include, orderBy: { updatedAt: "desc" } })
  res.json({ data: logs.map(toDto) })
})

dryLogsRouter.get("/:job", async (req, res) => {
  res.json({ data: toDto(await findLog(currentUser(req), String(req.params.job))) })
})

/** Start a log; the editor sends its prefilled content (copied from the job and client). */
dryLogsRouter.post("/:job", async (req, res) => {
  const user = currentUser(req)
  const job = await scopedJob(user, String(req.params.job))
  const { content } = z.object({ content: contentSchema }).parse(req.body)
  if (await prisma.dryLog.findUnique({ where: { jobId: job.id } })) throw conflict("This job already has a dry log")
  const log = await prisma.dryLog.create({
    data: { jobId: job.id, content: content as Prisma.InputJsonValue, updatedByName: user.name },
    include,
  })
  await recordAudit(prisma, { userId: user.id, action: "Dry log started", category: "Dry log", recordType: "Job", recordId: job.id })
  res.status(201).json({ data: toDto(log) })
})

/** Auto-save (the editor debounces). Not audited per keystroke. */
dryLogsRouter.put("/:job", async (req, res) => {
  const user = currentUser(req)
  const existing = await findLog(user, String(req.params.job))
  const { content } = z.object({ content: contentSchema }).parse(req.body)
  const log = await prisma.dryLog.update({
    where: { id: existing.id },
    data: { content: content as Prisma.InputJsonValue, updatedByName: user.name },
    include,
  })
  res.json({ data: toDto(log) })
})

/** Snapshot the current content unless it equals the latest snapshot. */
dryLogsRouter.post("/:job/versions", async (req, res) => {
  const user = currentUser(req)
  const log = await findLog(user, String(req.params.job))
  const { note } = z.object({ note: z.string().trim().max(200).default("") }).parse(req.body ?? {})
  const latest = log.versions[0]
  if (latest && sameContent(latest.content, log.content)) {
    res.json({ data: toDto(log), meta: { saved: false } })
    return
  }
  await prisma.dryLogVersion.create({
    data: { dryLogId: log.id, savedById: user.id, savedByName: user.name, note, content: log.content as Prisma.InputJsonValue },
  })
  await trimVersions(log.id)
  await recordAudit(prisma, { userId: user.id, action: `Dry log version saved${note ? `: ${note}` : ""}`, category: "Dry log", recordType: "Job", recordId: log.job.id })
  res.status(201).json({ data: toDto(await findLog(user, log.job.id)), meta: { saved: true } })
})

/** Restore a snapshot; the current state is kept as a version first. */
dryLogsRouter.post("/:job/versions/:versionId/restore", async (req, res) => {
  const user = currentUser(req)
  const log = await findLog(user, String(req.params.job))
  const version = await prisma.dryLogVersion.findFirst({ where: { id: z.string().uuid().parse(req.params.versionId), dryLogId: log.id } })
  if (!version) throw notFound("Version")
  await prisma.$transaction(async (tx) => {
    const latest = log.versions[0]
    if (!latest || !sameContent(latest.content, log.content)) {
      await tx.dryLogVersion.create({
        data: { dryLogId: log.id, savedById: user.id, savedByName: user.name, note: "Before restore", content: log.content as Prisma.InputJsonValue },
      })
    }
    await tx.dryLog.update({ where: { id: log.id }, data: { content: version.content as Prisma.InputJsonValue, updatedByName: user.name } })
    await recordAudit(tx, { userId: user.id, action: "Dry log version restored", category: "Dry log", recordType: "Job", recordId: log.job.id })
  })
  await trimVersions(log.id)
  res.json({ data: toDto(await findLog(user, log.job.id)) })
})

/**
 * Emails the dry log report. The PDF is built in the browser and sent here as base64,
 * so the attachment is exactly what the user previewed.
 */
dryLogsRouter.post("/:job/email", async (req, res) => {
  const user = currentUser(req)
  const log = await findLog(user, String(req.params.job))
  const input = z
    .object({
      to: z.string().trim().email("Enter a valid email address").max(200),
      subject: z.string().trim().min(1).max(200),
      message: z.string().max(10_000).default(""),
      fileName: z.string().trim().min(1).max(150).regex(/\.pdf$/i, "The attachment must be a PDF"),
      // ~2 MB PDF as base64
      pdfBase64: z.string().min(100).max(2_800_000),
    })
    .parse(req.body)
  const pdf = Buffer.from(input.pdfBase64, "base64")
  if (pdf.subarray(0, 5).toString() !== "%PDF-") throw badRequest("The attachment is not a PDF")
  const emailSent = await sendMail({
    to: input.to,
    subject: input.subject,
    text: input.message,
    attachments: [{ filename: input.fileName.replace(/[\\/:*?"<>|]+/g, "-"), content: pdf, contentType: "application/pdf" }],
  })
  if (emailSent) {
    await recordAudit(prisma, {
      userId: user.id,
      action: "Dry log report emailed",
      category: "Dry log",
      recordType: "Job",
      recordId: log.job.id,
      after: { to: input.to },
    })
  }
  res.json({ data: { sent: emailSent }, meta: { emailSent, emailConfigured: env.mailEnabled } })
})
