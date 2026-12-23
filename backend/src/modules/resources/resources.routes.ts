import { Router } from "express"
import { z } from "zod"
import type { Prisma } from "../../generated/prisma/client.js"
import { currentUser } from "../../middleware/authenticate.js"
import { authorize, STAFF } from "../../middleware/authorize.js"
import { prisma } from "../../lib/prisma.js"
import { deleteFile, saveFile, signedUrl, upload } from "../../lib/storage.js"
import type { AuthUser } from "../../types/express.js"
import { badRequest, forbidden, notFound } from "../../utils/AppError.js"
import { formatJobNumber, isoDate, money, parseJobNumber } from "../../utils/format.js"
import { recordAudit } from "../audit/audit.service.js"
import { jobScope } from "../jobs/jobs.scope.js"

/** Equipment, materials and vehicles on a job (admin, office, own-job technicians); receipts are admin-only. */
export const resourcesRouter = Router()
resourcesRouter.use(authorize(...STAFF, "technician"))

export const MATERIAL_CATEGORIES = ["Mitigation", "Rebuild", "Tools", "Contents", "Cleaning", "Other"] as const

const include = (withReceipts: boolean) =>
  ({
    equipment: { orderBy: { position: "asc" } },
    materials: { orderBy: { position: "asc" } },
    vehicles: { orderBy: { position: "asc" } },
    receipts: withReceipts ? { include: { lines: { orderBy: { position: "asc" } } }, orderBy: { createdAt: "asc" } } : false,
  }) satisfies Prisma.JobInclude

type JobWithResources = Prisma.JobGetPayload<{ include: { equipment: true; materials: true; vehicles: true } }> & {
  receipts?: Prisma.JobReceiptGetPayload<{ include: { lines: true } }>[]
}

function toDto(job: JobWithResources) {
  return {
    jobId: job.id,
    jobNumber: formatJobNumber(job.number),
    equipment: job.equipment.map((e) => ({ id: e.id, name: e.name, quantity: e.quantity, daysUsed: e.daysUsed, dailyCost: money(e.dailyCost) })),
    materials: job.materials.map((m) => ({
      id: m.id,
      category: m.category,
      subCategory: m.subCategory,
      quantity: money(m.quantity),
      unit: m.unit,
      unitCost: money(m.unitCost),
    })),
    vehicles: job.vehicles.map((v) => ({ id: v.id, name: v.name, daysUsed: v.daysUsed ?? undefined, dailyCost: v.dailyCost == null ? undefined : money(v.dailyCost) })),
    ...(job.receipts && {
      receipts: job.receipts.map((r) => ({
        id: r.id,
        fileName: r.fileName,
        fileType: r.fileType,
        previewUrl: signedUrl(r.storageKey),
        store: r.store,
        date: isoDate(r.date),
        status: r.status,
        lines: r.lines.map((l) => ({
          id: l.id,
          item: l.item,
          store: l.store,
          quantity: money(l.quantity),
          unitPrice: money(l.unitPrice),
          paidAmount: money(l.paidAmount),
          pendingAmount: money(l.pendingAmount),
        })),
      })),
    }),
  }
}

async function loadJob(user: AuthUser, value: string) {
  const number = parseJobNumber(value)
  const job = await prisma.job.findFirst({
    where: { AND: [number !== null ? { number } : { id: value }, jobScope(user)] },
    include: include(user.role === "admin"),
  })
  if (!job) throw notFound("Job")
  return job as unknown as JobWithResources
}

const nonNeg = z.coerce.number().min(0).max(9_999_999_999.99)
const saveSchema = z.object({
  equipment: z
    .array(z.object({ name: z.string().trim().min(1).max(120), quantity: z.coerce.number().int().min(0), daysUsed: z.coerce.number().int().min(0), dailyCost: nonNeg }))
    .max(200),
  materials: z
    .array(
      z.object({
        category: z.enum(MATERIAL_CATEGORIES),
        subCategory: z.string().trim().min(1).max(120),
        quantity: nonNeg,
        unit: z.string().trim().max(20).default(""),
        unitCost: nonNeg,
      }),
    )
    .max(200),
  vehicles: z.array(z.object({ name: z.string().trim().min(1).max(120), daysUsed: z.coerce.number().int().min(0).nullish(), dailyCost: nonNeg.nullish() })).max(50),
  /** Admin only: review edits to existing receipts (new ones come from the upload endpoint). Omitted receipts are deleted. */
  receipts: z
    .array(
      z.object({
        id: z.string().uuid(),
        store: z.string().trim().max(120).default(""),
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullish(),
        status: z.enum(["Processing", "Ready for review", "Saved"]),
        lines: z
          .array(
            z.object({
              item: z.string().trim().min(1).max(200),
              store: z.string().trim().max(120).default(""),
              quantity: nonNeg,
              unitPrice: nonNeg,
              paidAmount: nonNeg.default(0),
              pendingAmount: nonNeg.default(0),
            }),
          )
          .max(200),
      }),
    )
    .optional(),
  /** Shown in the job's activity, e.g. "Equipment updated". */
  action: z.string().trim().max(200).optional(),
})

/** All resource records the user can see (for the job list). */
resourcesRouter.get("/", async (req, res) => {
  const user = currentUser(req)
  const jobs = await prisma.job.findMany({ where: jobScope(user), include: include(user.role === "admin"), orderBy: { number: "desc" } })
  res.json({ data: (jobs as unknown as JobWithResources[]).map(toDto) })
})

resourcesRouter.get("/:job", async (req, res) => {
  res.json({ data: toDto(await loadJob(currentUser(req), String(req.params.job))) })
})

resourcesRouter.put("/:job", async (req, res) => {
  const user = currentUser(req)
  const job = await loadJob(user, String(req.params.job))
  const input = saveSchema.parse(req.body)
  if (input.receipts && user.role !== "admin") throw forbidden("Only admins can edit receipts")

  await prisma.$transaction(async (tx) => {
    await tx.jobEquipment.deleteMany({ where: { jobId: job.id } })
    await tx.jobMaterial.deleteMany({ where: { jobId: job.id } })
    await tx.jobVehicle.deleteMany({ where: { jobId: job.id } })
    await tx.jobEquipment.createMany({ data: input.equipment.map((e, position) => ({ ...e, jobId: job.id, position })) })
    await tx.jobMaterial.createMany({ data: input.materials.map((m, position) => ({ ...m, jobId: job.id, position })) })
    await tx.jobVehicle.createMany({
      data: input.vehicles.map((v, position) => ({ name: v.name, daysUsed: v.daysUsed ?? null, dailyCost: v.dailyCost ?? null, jobId: job.id, position })),
    })

    if (input.receipts) {
      const keep = input.receipts.map((r) => r.id)
      const removed = (job.receipts ?? []).filter((r) => !keep.includes(r.id))
      await tx.jobReceipt.deleteMany({ where: { id: { in: removed.map((r) => r.id) } } })
      await Promise.all(removed.map((r) => deleteFile(r.storageKey)))
      for (const receipt of input.receipts) {
        if (!job.receipts?.some((r) => r.id === receipt.id)) continue
        await tx.jobReceiptLine.deleteMany({ where: { receiptId: receipt.id } })
        await tx.jobReceipt.update({
          where: { id: receipt.id },
          data: {
            store: receipt.store,
            date: receipt.date ? new Date(receipt.date) : null,
            status: receipt.status,
            lines: { create: receipt.lines.map((line, position) => ({ ...line, position })) },
          },
        })
      }
    }
    await recordAudit(tx, { userId: user.id, action: input.action || "Job resources updated", category: "Resources", recordType: "Job", recordId: job.id })
  })
  res.json({ data: toDto(await loadJob(user, job.id)) })
})

/** Admin uploads receipt images/PDFs; each becomes a receipt with one line to review (no OCR yet). */
resourcesRouter.post("/:job/receipts", authorize("admin"), upload.array("files", 20), async (req, res) => {
  const user = currentUser(req)
  const job = await loadJob(user, String(req.params.job))
  const files = (req.files as Express.Multer.File[] | undefined) ?? []
  if (!files.length) throw badRequest("Choose at least one receipt file")
  const keys = await Promise.all(files.map((file) => saveFile("receipts", file)))
  await prisma.$transaction(async (tx) => {
    for (const [i, file] of files.entries()) {
      await tx.jobReceipt.create({
        data: {
          jobId: job.id,
          fileName: file.originalname,
          fileType: file.mimetype,
          storageKey: keys[i]!,
          store: "Receipt scan",
          date: new Date(),
          status: "Ready for review",
          uploadedById: user.id,
          lines: { create: [{ item: "Review extracted item", store: "Receipt scan", quantity: 1, unitPrice: 0, position: 0 }] },
        },
      })
    }
    await recordAudit(tx, {
      userId: user.id,
      action: `${files.length} receipt image${files.length === 1 ? "" : "s"} uploaded`,
      category: "Resources",
      recordType: "Job",
      recordId: job.id,
    })
  })
  res.status(201).json({ data: toDto(await loadJob(user, job.id)) })
})
