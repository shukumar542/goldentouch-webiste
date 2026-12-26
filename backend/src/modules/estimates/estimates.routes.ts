import { Router } from "express"
import { z } from "zod"
import type { Prisma } from "../../generated/prisma/client.js"
import { env } from "../../config/env.js"
import { currentUser } from "../../middleware/authenticate.js"
import { authorize, STAFF } from "../../middleware/authorize.js"
import { sendMail } from "../../lib/mailer.js"
import { prisma, type Db } from "../../lib/prisma.js"
import { notFound, unprocessable } from "../../utils/AppError.js"
import { formatJobNumber, isoDate, money, parseJobNumber } from "../../utils/format.js"
import { idOrCode } from "../../utils/lookup.js"
import { recordAudit } from "../audit/audit.service.js"
import { SERVICE_TYPES } from "../payments/payments.constants.js"

export const estimatesRouter = Router()
estimatesRouter.use(authorize(...STAFF))

export const ESTIMATE_STATUSES = ["Draft", "Sent to Client/Insurance", "Pending Payment", "Partially Paid", "Paid in Full"] as const

const include = {
  job: { select: { id: true, number: true, client: { select: { id: true, name: true } } } },
  lineItems: { orderBy: { position: "asc" } },
} satisfies Prisma.EstimateInclude
type EstimateWithRelations = Prisma.EstimateGetPayload<{ include: typeof include }>

const toDto = (e: EstimateWithRelations) => ({
  id: e.id,
  code: e.code,
  jobId: e.job.id,
  jobNumber: formatJobNumber(e.job.number),
  client: e.job.client,
  date: isoDate(e.date),
  scope: e.scope,
  amount: money(e.amount),
  paid: money(e.paid),
  recipient: e.recipient,
  status: e.status,
  serviceType: e.serviceType,
  sentAt: e.sentAt,
  customFields: (e.customFields ?? {}) as Record<string, string>,
  lineItems: e.lineItems.map((line) => ({
    id: line.id,
    description: line.description,
    quantity: money(line.quantity),
    unit: line.unit,
    unitPrice: money(line.unitPrice),
    total: Math.round(money(line.quantity) * money(line.unitPrice) * 100) / 100,
  })),
  createdAt: e.createdAt,
  updatedAt: e.updatedAt,
})

const money$ = z.coerce.number().min(0).max(9_999_999_999.99)
const lineSchema = z.object({
  description: z.string().trim().min(1).max(500),
  quantity: z.coerce.number().min(0).max(1_000_000),
  unit: z.string().trim().max(20).default(""),
  unitPrice: money$,
})
const updateSchema = z
  .object({
    /** uuid or job number (GTR-1048) */
    job: z.string().min(1).max(64),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    scope: z.string().trim().max(10_000),
    amount: money$,
    paid: money$,
    recipient: z.string().trim().max(200),
    status: z.enum(ESTIMATE_STATUSES),
    /** Service the estimate covers; feeds the job payment tracker. */
    serviceType: z.enum(SERVICE_TYPES).nullable(),
    /** Values for Settings → Custom fields (Estimate), keyed by field id. */
    customFields: z.record(z.string(), z.string().max(2000)),
    /** Replaces all line items; when given, `amount` becomes their sum. */
    lineItems: z.array(lineSchema).max(200),
  })
  .partial()
const createSchema = updateSchema.required({ job: true })

async function resolveJob(db: Db, value: string) {
  const number = parseJobNumber(value)
  const job = await db.job.findFirst({ where: number !== null ? { number } : { id: value } })
  if (!job) throw unprocessable("Job not found")
  return job
}

async function findEstimate(value: string) {
  const estimate = await prisma.estimate.findFirst({ where: idOrCode(value), include })
  if (!estimate) throw notFound("Estimate")
  return estimate
}

/** The job card shows the latest estimate's amount and collected payment. */
async function syncJobTotals(db: Db, jobId: string, amount: number, paid: number) {
  await db.job.update({ where: { id: jobId }, data: { estimateAmount: amount, paidAmount: paid } })
}

const lineTotal = (lines: z.infer<typeof lineSchema>[]) =>
  Math.round(lines.reduce((sum, l) => sum + l.quantity * l.unitPrice, 0) * 100) / 100

estimatesRouter.get("/", async (req, res) => {
  const { status, job, q } = z
    .object({ status: z.enum(ESTIMATE_STATUSES).optional(), job: z.string().optional(), q: z.string().trim().optional() })
    .parse(req.query)
  const number = job ? parseJobNumber(job) : null
  const rows = await prisma.estimate.findMany({
    where: {
      status,
      ...(job && (number !== null ? { job: { number } } : { jobId: job })),
      ...(q && {
        OR: [
          { code: { contains: q, mode: "insensitive" } },
          { scope: { contains: q, mode: "insensitive" } },
          { job: { client: { name: { contains: q, mode: "insensitive" } } } },
        ],
      }),
    },
    include,
    orderBy: { createdAt: "desc" },
  })
  res.json({ data: rows.map(toDto) })
})

estimatesRouter.get("/:id", async (req, res) => {
  res.json({ data: toDto(await findEstimate(String(req.params.id))) })
})

estimatesRouter.post("/", async (req, res) => {
  const input = createSchema.parse(req.body)
  const user = currentUser(req)
  const estimate = await prisma.$transaction(async (tx) => {
    const job = await resolveJob(tx, input.job)
    const year = String(new Date().getFullYear()).slice(-2)
    const codes = await tx.estimate.findMany({ where: { code: { startsWith: `EST-${year}-` } }, select: { code: true } })
    const next = Math.max(183, ...codes.map((c) => Number(c.code.split("-")[2]) || 0)) + 1
    const amount = input.lineItems?.length ? lineTotal(input.lineItems) : (input.amount ?? money(job.estimateAmount))
    const created = await tx.estimate.create({
      data: {
        code: `EST-${year}-${next}`,
        jobId: job.id,
        date: input.date ? new Date(input.date) : new Date(),
        scope: input.scope ?? job.description,
        amount,
        paid: input.paid ?? 0,
        recipient: input.recipient ?? "",
        status: input.status ?? "Draft",
        serviceType: input.serviceType ?? null,
        customFields: input.customFields ?? {},
        createdById: user.id,
        lineItems: { create: (input.lineItems ?? []).map((line, position) => ({ ...line, position })) },
      },
      include,
    })
    await syncJobTotals(tx, job.id, money(created.amount), money(created.paid))
    await recordAudit(tx, {
      userId: user.id,
      action: "Estimate draft created",
      category: "Estimate",
      recordType: "Job",
      recordId: job.id,
      after: { estimate: created.code, amount: money(created.amount) },
    })
    return created
  })
  res.status(201).json({ data: toDto(estimate) })
})

estimatesRouter.patch("/:id", async (req, res) => {
  const existing = await findEstimate(String(req.params.id))
  const input = updateSchema.parse(req.body)
  const user = currentUser(req)
  const estimate = await prisma.$transaction(async (tx) => {
    const job = input.job ? await resolveJob(tx, input.job) : null
    if (input.lineItems) {
      await tx.estimateLineItem.deleteMany({ where: { estimateId: existing.id } })
      await tx.estimateLineItem.createMany({ data: input.lineItems.map((line, position) => ({ ...line, position, estimateId: existing.id })) })
    }
    const updated = await tx.estimate.update({
      where: { id: existing.id },
      data: {
        jobId: job?.id,
        date: input.date ? new Date(input.date) : undefined,
        scope: input.scope,
        amount: input.lineItems?.length ? lineTotal(input.lineItems) : input.amount,
        paid: input.paid,
        recipient: input.recipient,
        status: input.status,
        serviceType: input.serviceType,
        customFields: input.customFields,
      },
      include,
    })
    await syncJobTotals(tx, updated.jobId, money(updated.amount), money(updated.paid))
    await recordAudit(tx, {
      userId: user.id,
      action: "Estimate updated",
      category: "Estimate",
      recordType: "Job",
      recordId: updated.jobId,
      before: { estimate: existing.code, amount: money(existing.amount), paid: money(existing.paid), status: existing.status, serviceType: existing.serviceType },
      after: { estimate: updated.code, amount: money(updated.amount), paid: money(updated.paid), status: updated.status, serviceType: updated.serviceType },
    })
    return updated
  })
  res.json({ data: toDto(estimate) })
})

const usd = (value: number) =>
  `$${value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

/** Plain-text estimate for the email body. */
function estimateText(e: ReturnType<typeof toDto>) {
  return [
    `Estimate ${e.code}`,
    `Client: ${e.client.name}`,
    `Job: ${e.jobNumber}`,
    `Date: ${e.date ?? ""}`,
    "",
    "Scope of work:",
    e.scope || "-",
    ...(e.lineItems.length
      ? ["", "Items:", ...e.lineItems.map((line) => `- ${line.description}: ${line.quantity} ${line.unit} x ${usd(line.unitPrice)} = ${usd(line.total)}`)]
      : []),
    "",
    `Total estimate: ${usd(e.amount)}`,
  ].join("\n")
}

/**
 * Emails the estimate and moves the status to "Sent to Client/Insurance".
 * meta.emailSent says whether the mail server accepted it (false when SMTP is not configured).
 */
estimatesRouter.post("/:id/send", async (req, res) => {
  const existing = await findEstimate(String(req.params.id))
  const input = z
    .object({
      recipient: z.string().trim().email("Enter a valid recipient email").max(200),
      subject: z.string().trim().max(200).default(""),
      message: z.string().max(10_000).default(""),
    })
    .parse(req.body ?? {})
  const user = currentUser(req)
  const estimate = await prisma.$transaction(async (tx) => {
    const updated = await tx.estimate.update({
      where: { id: existing.id },
      data: { status: "Sent to Client/Insurance", recipient: input.recipient, sentAt: new Date() },
      include,
    })
    await recordAudit(tx, {
      userId: user.id,
      action: "Estimate sent",
      category: "Estimate",
      recordType: "Job",
      recordId: updated.jobId,
      after: { estimate: updated.code, recipient: input.recipient },
    })
    return updated
  })
  const dto = toDto(estimate)
  const message = input.message.trim()
  const emailSent = await sendMail({
    to: input.recipient,
    subject: input.subject || `Estimate ${dto.code} from Golden Touch Restoration`,
    text: `${message ? `${message}\n\n` : ""}${estimateText(dto)}\n\nGolden Touch Restoration`,
  })
  res.json({ data: dto, meta: { emailSent, emailConfigured: env.mailEnabled } })
})
