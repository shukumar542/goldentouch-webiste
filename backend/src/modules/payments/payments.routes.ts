import { createHash } from "node:crypto"
import { Router } from "express"
import { z } from "zod"
import type { Prisma } from "../../generated/prisma/client.js"
import { currentUser } from "../../middleware/authenticate.js"
import { authorize, STAFF } from "../../middleware/authorize.js"
import { prisma, type Db } from "../../lib/prisma.js"
import { deleteFile, saveFile, signedUrl, upload } from "../../lib/storage.js"
import { AppError, notFound } from "../../utils/AppError.js"
import { formatJobNumber, isoDate, money, parseJobNumber } from "../../utils/format.js"
import { isUuid } from "../../utils/lookup.js"
import { recordAudit } from "../audit/audit.service.js"
import { SERVICE_TYPES, type ServiceType } from "./payments.constants.js"

/**
 * Job payment tracker (admin and office): cheques received per service, the amount to be paid
 * from the job's estimates for that service, and the remaining balance. Rebuild payments are
 * numbered installments (Payment 1, 2, …). Cheque amounts are read in the browser (OCR) and
 * reviewed by the user before they are sent here.
 */
export const paymentsRouter = Router()
paymentsRouter.use(authorize(...STAFF))

const round = (value: number) => Math.round(value * 100) / 100

async function findJob(db: Db, value: string) {
  const number = parseJobNumber(value)
  if (number === null && !isUuid(value)) throw notFound("Job")
  const job = await db.job.findFirst({ where: number !== null ? { number } : { id: value }, select: { id: true, number: true } })
  if (!job) throw notFound("Job")
  return job
}

type PaymentRow = Prisma.JobPaymentGetPayload<object>

const paymentDto = (p: PaymentRow) => ({
  id: p.id,
  serviceType: p.serviceType as ServiceType,
  installment: p.installment,
  amount: money(p.amount),
  chequeNumber: p.chequeNumber,
  chequeDate: isoDate(p.chequeDate),
  payer: p.payer,
  notes: p.notes,
  fileName: p.fileName,
  fileType: p.fileType,
  fileUrl: signedUrl(p.storageKey),
  createdAt: p.createdAt,
})

/** The whole tracker for one job: one row per service plus every payment. */
async function ledger(db: Db, job: { id: string; number: number }) {
  const [payments, services, estimates] = await Promise.all([
    db.jobPayment.findMany({ where: { jobId: job.id }, orderBy: [{ createdAt: "asc" }] }),
    db.jobPaymentService.findMany({ where: { jobId: job.id } }),
    db.estimate.findMany({ where: { jobId: job.id, serviceType: { not: null } }, select: { code: true, amount: true, serviceType: true } }),
  ])
  const rows = SERVICE_TYPES.map((service) => {
    const own = payments.filter((p) => p.serviceType === service)
    const saved = services.find((s) => s.serviceType === service)
    const linked = estimates.filter((e) => e.serviceType === service)
    // Every estimate for the service counts (original + supplements).
    const estimateTotal = round(linked.reduce((sum, e) => sum + money(e.amount), 0))
    const manual = saved?.amountDue == null ? null : money(saved.amountDue)
    const amountDue = manual ?? (linked.length ? estimateTotal : null)
    const received = round(own.reduce((sum, p) => sum + money(p.amount), 0))
    return {
      serviceType: service,
      amountDue,
      amountSource: manual !== null ? ("manual" as const) : linked.length ? ("estimate" as const) : ("none" as const),
      estimateTotal: linked.length ? estimateTotal : null,
      estimates: linked.map((e) => e.code),
      received,
      remaining: amountDue === null ? null : round(amountDue - received),
      notes: saved?.notes ?? "",
      paymentCount: own.length,
    }
  })
  const due = rows.reduce((sum, r) => sum + (r.amountDue ?? 0), 0)
  const received = rows.reduce((sum, r) => sum + r.received, 0)
  return {
    jobId: job.id,
    jobNumber: formatJobNumber(job.number),
    services: rows,
    payments: payments.map(paymentDto),
    totals: { amountDue: round(due), received: round(received), remaining: round(due - received) },
  }
}

const dateField = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a YYYY-MM-DD date")
  .nullable()
  .or(z.literal("").transform(() => null))
const paymentFields = z.object({
  serviceType: z.enum(SERVICE_TYPES),
  amount: z.coerce.number().positive("Enter the cheque amount").max(9_999_999_999.99),
  installment: z.coerce.number().int().min(1).max(20).nullable().optional(),
  chequeNumber: z.string().trim().max(40).default(""),
  chequeDate: dateField.optional(),
  payer: z.string().trim().max(200).default(""),
  notes: z.string().trim().max(2000).default(""),
})

/** Rebuild cheques go into a numbered installment column; other services have none. */
async function installmentFor(db: Db, jobId: string, service: ServiceType, given: number | null | undefined) {
  if (service !== "Rebuild") return null
  if (given) return given
  const last = await db.jobPayment.aggregate({ where: { jobId, serviceType: "Rebuild" }, _max: { installment: true } })
  return (last._max.installment ?? 0) + 1
}

/** Payments that look like the same cheque: the same file, or the same cheque number and amount. */
async function findDuplicates(db: Db, input: { fileHash: string | null; chequeNumber: string; amount: number }, exceptId?: string) {
  const or: Prisma.JobPaymentWhereInput[] = []
  if (input.fileHash) or.push({ fileHash: input.fileHash })
  if (input.chequeNumber) or.push({ chequeNumber: input.chequeNumber, amount: input.amount })
  if (!or.length) return []
  const rows = await db.jobPayment.findMany({
    where: { OR: or, ...(exceptId && { id: { not: exceptId } }) },
    include: { job: { select: { number: true } } },
    take: 5,
  })
  return rows.map((r) => ({
    id: r.id,
    jobNumber: formatJobNumber(r.job.number),
    serviceType: r.serviceType,
    amount: money(r.amount),
    chequeNumber: r.chequeNumber,
    recordedAt: r.createdAt,
    sameFile: Boolean(input.fileHash && r.fileHash === input.fileHash),
  }))
}

const duplicateError = (duplicates: Awaited<ReturnType<typeof findDuplicates>>) => {
  const first = duplicates[0]!
  return new AppError(
    409,
    "DUPLICATE_CHEQUE",
    `This cheque looks like one already recorded on ${first.jobNumber} (${first.serviceType}, $${first.amount.toLocaleString("en-US", { minimumFractionDigits: 2 })}).`,
    duplicates,
  )
}

paymentsRouter.get("/:job", async (req, res) => {
  const job = await findJob(prisma, String(req.params.job))
  res.json({ data: await ledger(prisma, job) })
})

/**
 * Records a cheque: multipart with an optional `file` (the scanned cheque) and the reviewed fields.
 * A cheque that looks already recorded is refused with 409 DUPLICATE_CHEQUE unless allowDuplicate=true.
 */
paymentsRouter.post("/:job/payments", upload.single("file"), async (req, res) => {
  const job = await findJob(prisma, String(req.params.job))
  const input = paymentFields.extend({ allowDuplicate: z.enum(["true", "false"]).optional() }).parse(req.body ?? {})
  const file = req.file
  const fileHash = file ? createHash("sha256").update(file.buffer).digest("hex") : null
  if (input.allowDuplicate !== "true") {
    const duplicates = await findDuplicates(prisma, { fileHash, chequeNumber: input.chequeNumber, amount: input.amount })
    if (duplicates.length) throw duplicateError(duplicates)
  }
  const storageKey = file ? await saveFile("cheques", file) : null
  const user = currentUser(req)
  try {
    const data = await prisma.$transaction(async (tx) => {
      const installment = await installmentFor(tx, job.id, input.serviceType, input.installment)
      const created = await tx.jobPayment.create({
        data: {
          jobId: job.id,
          serviceType: input.serviceType,
          installment,
          amount: input.amount,
          chequeNumber: input.chequeNumber,
          chequeDate: input.chequeDate ? new Date(input.chequeDate) : null,
          payer: input.payer,
          notes: input.notes,
          fileName: file?.originalname ?? null,
          fileType: file?.mimetype ?? null,
          storageKey,
          fileHash,
          createdById: user.id,
        },
      })
      await recordAudit(tx, {
        userId: user.id,
        action: `Payment recorded: ${input.serviceType}${installment ? ` (Payment ${installment})` : ""}`,
        category: "Payment",
        recordType: "Job",
        recordId: job.id,
        after: { paymentId: created.id, serviceType: input.serviceType, amount: input.amount, chequeNumber: input.chequeNumber, installment },
      })
      return ledger(tx, job)
    })
    res.status(201).json({ data })
  } catch (error) {
    await deleteFile(storageKey)
    throw error
  }
})

paymentsRouter.patch("/:job/payments/:id", async (req, res) => {
  const job = await findJob(prisma, String(req.params.job))
  const id = String(req.params.id)
  const existing = isUuid(id) ? await prisma.jobPayment.findFirst({ where: { id, jobId: job.id } }) : null
  if (!existing) throw notFound("Payment")
  const input = paymentFields.partial().parse(req.body ?? {})
  const user = currentUser(req)
  const data = await prisma.$transaction(async (tx) => {
    const service = input.serviceType ?? (existing.serviceType as ServiceType)
    const installment =
      service !== "Rebuild"
        ? null
        : input.installment !== undefined && input.installment !== null
          ? input.installment
          : existing.serviceType === "Rebuild" && existing.installment
            ? existing.installment
            : await installmentFor(tx, job.id, "Rebuild", null)
    const updated = await tx.jobPayment.update({
      where: { id: existing.id },
      data: {
        serviceType: service,
        installment,
        amount: input.amount,
        chequeNumber: input.chequeNumber,
        chequeDate: input.chequeDate === undefined ? undefined : input.chequeDate ? new Date(input.chequeDate) : null,
        payer: input.payer,
        notes: input.notes,
      },
    })
    await recordAudit(tx, {
      userId: user.id,
      action: "Payment updated",
      category: "Payment",
      recordType: "Job",
      recordId: job.id,
      before: { paymentId: existing.id, serviceType: existing.serviceType, amount: money(existing.amount), installment: existing.installment },
      after: { paymentId: updated.id, serviceType: updated.serviceType, amount: money(updated.amount), installment: updated.installment },
    })
    return ledger(tx, job)
  })
  res.json({ data })
})

paymentsRouter.delete("/:job/payments/:id", async (req, res) => {
  const job = await findJob(prisma, String(req.params.job))
  const id = String(req.params.id)
  const existing = isUuid(id) ? await prisma.jobPayment.findFirst({ where: { id, jobId: job.id } }) : null
  if (!existing) throw notFound("Payment")
  const user = currentUser(req)
  const data = await prisma.$transaction(async (tx) => {
    await tx.jobPayment.delete({ where: { id: existing.id } })
    await recordAudit(tx, {
      userId: user.id,
      action: "Payment removed",
      category: "Payment",
      recordType: "Job",
      recordId: job.id,
      before: { paymentId: existing.id, serviceType: existing.serviceType, amount: money(existing.amount), chequeNumber: existing.chequeNumber },
    })
    return ledger(tx, job)
  })
  await deleteFile(existing.storageKey)
  res.json({ data })
})

/** Notes for a service, and an optional amount to be paid typed in by hand (null = use the estimates). */
paymentsRouter.put("/:job/services/:service", async (req, res) => {
  const job = await findJob(prisma, String(req.params.job))
  const service = z.enum(SERVICE_TYPES).parse(String(req.params.service))
  const input = z
    .object({
      notes: z.string().max(2000).optional(),
      amountDue: z.coerce.number().min(0).max(9_999_999_999.99).nullable().optional(),
    })
    .parse(req.body ?? {})
  const user = currentUser(req)
  const data = await prisma.$transaction(async (tx) => {
    const before = await tx.jobPaymentService.findUnique({ where: { jobId_serviceType: { jobId: job.id, serviceType: service } } })
    await tx.jobPaymentService.upsert({
      where: { jobId_serviceType: { jobId: job.id, serviceType: service } },
      create: { jobId: job.id, serviceType: service, notes: input.notes ?? "", amountDue: input.amountDue ?? null },
      update: { notes: input.notes, amountDue: input.amountDue },
    })
    await recordAudit(tx, {
      userId: user.id,
      action: input.amountDue !== undefined ? `Amount to be paid updated: ${service}` : `Payment notes updated: ${service}`,
      category: "Payment",
      recordType: "Job",
      recordId: job.id,
      before: { serviceType: service, notes: before?.notes ?? "", amountDue: before?.amountDue == null ? null : money(before.amountDue) },
      after: { serviceType: service, ...(input.notes !== undefined && { notes: input.notes }), ...(input.amountDue !== undefined && { amountDue: input.amountDue }) },
    })
    return ledger(tx, job)
  })
  res.json({ data })
})
