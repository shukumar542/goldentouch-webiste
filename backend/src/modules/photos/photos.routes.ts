import { Router } from "express"
import { z } from "zod"
import type { Prisma } from "../../generated/prisma/client.js"
import { currentUser } from "../../middleware/authenticate.js"
import { authorize, STAFF } from "../../middleware/authorize.js"
import { prisma } from "../../lib/prisma.js"
import { deleteFile, saveFile, signedUrl, upload } from "../../lib/storage.js"
import type { AuthUser } from "../../types/express.js"
import { badRequest, notFound } from "../../utils/AppError.js"
import { formatJobNumber, parseJobNumber } from "../../utils/format.js"
import { recordAudit } from "../audit/audit.service.js"
import { jobScope } from "../jobs/jobs.scope.js"

export const photosRouter = Router()

export const PHOTO_CATEGORIES = [
  "Initial Damage / Pre-Mitigation",
  "Work-in-Progress / Equipment Placement",
  "Post-Restoration / Final Completion",
] as const

const include = {
  job: { select: { id: true, number: true, client: { select: { name: true } } } },
  uploadedBy: { select: { id: true, name: true } },
} satisfies Prisma.PhotoInclude
type PhotoWithRelations = Prisma.PhotoGetPayload<{ include: typeof include }>

const toDto = (p: PhotoWithRelations) => ({
  id: p.id,
  jobId: p.job.id,
  jobNumber: formatJobNumber(p.job.number),
  client: p.job.client.name,
  category: p.category,
  url: p.externalUrl ?? signedUrl(p.storageKey),
  caption: p.caption,
  author: p.uploadedBy?.name ?? "",
  createdAt: p.createdAt,
})

const canView = authorize(...STAFF, "technician", "subcontractor")

/** Photos of jobs the user may see. */
async function scopedJob(user: AuthUser, value: string) {
  const number = parseJobNumber(value)
  const job = await prisma.job.findFirst({ where: { AND: [number !== null ? { number } : { id: value }, jobScope(user)] } })
  if (!job) throw notFound("Job")
  return job
}

photosRouter.get("/", canView, async (req, res) => {
  const user = currentUser(req)
  const { job, category } = z.object({ job: z.string().optional(), category: z.enum(PHOTO_CATEGORIES).optional() }).parse(req.query)
  const jobId = job ? (await scopedJob(user, job)).id : undefined
  const rows = await prisma.photo.findMany({
    where: { jobId, category, job: jobScope(user) },
    include,
    orderBy: { createdAt: "desc" },
  })
  res.json({ data: rows.map(toDto) })
})

/** multipart/form-data: files[] (or file), job, category, caption */
photosRouter.post("/", canView, upload.array("files", 20), async (req, res) => {
  const user = currentUser(req)
  const files = (req.files as Express.Multer.File[] | undefined) ?? []
  if (!files.length) throw badRequest("Choose at least one photo")
  const input = z
    .object({ job: z.string().min(1), category: z.enum(PHOTO_CATEGORIES), caption: z.string().trim().max(1000).default("") })
    .parse(req.body)
  const job = await scopedJob(user, input.job)

  const keys = await Promise.all(files.map((file) => saveFile("photos", file)))
  const photos = await prisma.$transaction(async (tx) => {
    const created = await Promise.all(
      keys.map((storageKey) =>
        tx.photo.create({ data: { jobId: job.id, category: input.category, caption: input.caption, storageKey, uploadedById: user.id }, include }),
      ),
    )
    await recordAudit(tx, {
      userId: user.id,
      action: user.role === "technician" ? "Mobile field photo uploaded" : "Property photo uploaded",
      category: "Photo",
      recordType: "Job",
      recordId: job.id,
      after: { count: created.length, category: input.category },
    })
    return created
  })
  res.status(201).json({ data: photos.map(toDto) })
})

photosRouter.delete("/:id", authorize(...STAFF), async (req, res) => {
  const { id } = z.object({ id: z.string().uuid() }).parse(req.params)
  const photo = await prisma.photo.findUnique({ where: { id } })
  if (!photo) throw notFound("Photo")
  await prisma.$transaction([
    prisma.photo.delete({ where: { id } }),
    prisma.auditLog.create({
      data: { userId: currentUser(req).id, action: "Property photo deleted", category: "Photo", recordType: "Job", recordId: photo.jobId },
    }),
  ])
  await deleteFile(photo.storageKey)
  res.status(204).end()
})
