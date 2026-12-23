import { Router } from "express"
import { z } from "zod"
import type { Prisma } from "../../generated/prisma/client.js"
import { currentUser } from "../../middleware/authenticate.js"
import { authorize, STAFF } from "../../middleware/authorize.js"
import { prisma, type Db } from "../../lib/prisma.js"
import { badRequest, notFound } from "../../utils/AppError.js"
import { formatJobNumber, isoDate, money, nextCode } from "../../utils/format.js"
import { idOrCode } from "../../utils/lookup.js"
import { diff, recordAudit } from "../audit/audit.service.js"

export const subcontractorsRouter = Router()

const subInclude = {
  tiers: { orderBy: { position: "asc" } },
  jobs: { include: { job: { select: { id: true, number: true, client: { select: { name: true } } } } }, orderBy: { createdAt: "asc" } },
} satisfies Prisma.SubcontractorInclude
type SubWithRelations = Prisma.SubcontractorGetPayload<{ include: typeof subInclude }>

/**
 * Tier amounts: each rounds to cents; the last tier takes what is left so the
 * total always matches (same as frontend/src/lib/subcontractorPayments.ts).
 */
export function tierAmounts(contractTotal: number, percents: number[]) {
  const amounts = percents.map((percent) => Math.round(contractTotal * percent) / 100)
  if (amounts.length) amounts[amounts.length - 1] = Math.round((contractTotal - amounts.slice(0, -1).reduce((a, b) => a + b, 0)) * 100) / 100
  return amounts
}

function paymentSummary(sub: { contractTotal: Prisma.Decimal; tiers: { percent: Prisma.Decimal; paid: boolean }[] }) {
  const total = money(sub.contractTotal)
  const amounts = tierAmounts(total, sub.tiers.map((t) => money(t.percent)))
  const paid = Math.round(amounts.reduce((sum, amount, i) => sum + (sub.tiers[i]!.paid ? amount : 0), 0) * 100) / 100
  return { contractTotal: total, paid, outstanding: Math.max(0, Math.round((total - paid) * 100) / 100), amounts }
}

export function toSubcontractorDto(sub: SubWithRelations) {
  const summary = paymentSummary(sub)
  return {
    id: sub.id,
    code: sub.code,
    name: sub.name,
    trade: sub.trade,
    phone: sub.phone,
    email: sub.email,
    status: sub.status,
    contractTotal: summary.contractTotal,
    paid: summary.paid,
    outstanding: summary.outstanding,
    tiers: sub.tiers.map((tier, i) => ({
      id: tier.id,
      label: tier.label,
      percent: money(tier.percent),
      amount: summary.amounts[i] ?? 0,
      paid: tier.paid,
      paidDate: isoDate(tier.paidDate),
      notes: tier.notes,
    })),
    jobs: sub.jobs.map((link) => ({
      id: link.job.id,
      jobNumber: formatJobNumber(link.job.number),
      client: link.job.client.name,
      status: link.status,
      outstanding: money(link.outstanding),
    })),
    createdAt: sub.createdAt,
    updatedAt: sub.updatedAt,
  }
}

/**
 * Spreads the remaining balance over the subcontractor's jobs and sets each
 * job's status (same rule the frontend used for the dashboard balance).
 */
export async function syncJobBalances(db: Db, subcontractorId: string) {
  const sub = await db.subcontractor.findUniqueOrThrow({ where: { id: subcontractorId }, include: subInclude })
  if (!sub.jobs.length) return
  const { paid, outstanding } = paymentSummary(sub)
  const status = outstanding === 0 ? "Paid in full" : paid > 0 ? "Partially paid" : "Outstanding"
  await db.jobSubcontractor.updateMany({
    where: { subcontractorId },
    data: { outstanding: Math.round(outstanding / sub.jobs.length), status },
  })
}

async function findSub(value: string) {
  const sub = await prisma.subcontractor.findFirst({ where: idOrCode(value), include: subInclude })
  if (!sub) throw notFound("Subcontractor")
  return sub
}

const idParam = z.object({ id: z.string().min(1).max(64) })
const fields = z
  .object({
    name: z.string().trim().min(1).max(120),
    trade: z.string().trim().max(120),
    phone: z.string().trim().max(40),
    email: z.union([z.string().trim().toLowerCase().email(), z.literal("")]),
    status: z.enum(["Active", "Inactive"]),
  })
  .partial()
const createSchema = fields.required({ name: true })
const tierSchema = z.object({
  label: z.string().trim().min(1).max(40),
  percent: z.coerce.number().min(0).max(100),
  paid: z.boolean().default(false),
  paidDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullish(),
  notes: z.string().trim().max(500).default(""),
})
const scheduleSchema = z.object({
  contractTotal: z.coerce.number().min(0).max(9_999_999_999.99),
  tiers: z.array(tierSchema).min(1).max(10),
})

/** A subcontractor login sees only its own company and payments. */
subcontractorsRouter.get("/me", authorize("subcontractor"), async (req, res) => {
  const user = currentUser(req)
  if (!user.subcontractorId) throw notFound("Subcontractor")
  res.json({ data: toSubcontractorDto(await findSub(user.subcontractorId)) })
})

subcontractorsRouter.use(authorize(...STAFF))

subcontractorsRouter.get("/", async (req, res) => {
  const { q, status } = z
    .object({ q: z.string().trim().optional(), status: z.enum(["Active", "Inactive"]).optional() })
    .parse(req.query)
  const rows = await prisma.subcontractor.findMany({
    where: { status, ...(q && { OR: [{ name: { contains: q, mode: "insensitive" } }, { trade: { contains: q, mode: "insensitive" } }] }) },
    include: subInclude,
    orderBy: { code: "asc" },
  })
  res.json({ data: rows.map(toSubcontractorDto) })
})

subcontractorsRouter.get("/:id", async (req, res) => {
  res.json({ data: toSubcontractorDto(await findSub(idParam.parse(req.params).id)) })
})

subcontractorsRouter.post("/", async (req, res) => {
  const input = createSchema.parse(req.body)
  const actorId = currentUser(req).id
  const sub = await prisma.$transaction(async (tx) => {
    const codes = await tx.subcontractor.findMany({ select: { code: true } })
    const defaults = await tx.setting.findUnique({ where: { key: "payment_tier_defaults" } })
    const percents = (defaults?.value as number[] | undefined) ?? [33.3, 33.3, 33.4]
    const created = await tx.subcontractor.create({
      data: {
        ...input,
        code: nextCode("SUB-", codes.map((c) => c.code), 101),
        tiers: { create: ["Upfront", "Progress", "Completion"].map((label, i) => ({ label, percent: percents[i] ?? 0, position: i })) },
      },
      include: subInclude,
    })
    await recordAudit(tx, {
      userId: actorId,
      action: "Subcontractor created",
      category: "Subcontractor",
      recordType: "Subcontractor",
      recordId: created.id,
      after: { code: created.code, name: created.name },
    })
    return created
  })
  res.status(201).json({ data: toSubcontractorDto(sub) })
})

subcontractorsRouter.patch("/:id", async (req, res) => {
  const existing = await findSub(idParam.parse(req.params).id)
  const input = fields.parse(req.body)
  const sub = await prisma.$transaction(async (tx) => {
    const updated = await tx.subcontractor.update({ where: { id: existing.id }, data: input, include: subInclude })
    const pick = (s: SubWithRelations) => ({ name: s.name, trade: s.trade, phone: s.phone, email: s.email, status: s.status })
    const changes = diff(pick(existing), pick(updated))
    if (changes.changed.length) {
      await recordAudit(tx, {
        userId: currentUser(req).id,
        action: "Subcontractor updated",
        category: "Subcontractor",
        recordType: "Subcontractor",
        recordId: existing.id,
        before: changes.before,
        after: changes.after,
      })
    }
    return updated
  })
  res.json({ data: toSubcontractorDto(sub) })
})

/** Contract total + tiers. Percentages must add up to 100. Updates the jobs' balances. */
subcontractorsRouter.put("/:id/payment-schedule", async (req, res) => {
  const existing = await findSub(idParam.parse(req.params).id)
  const input = scheduleSchema.parse(req.body)
  const sum = Math.round(input.tiers.reduce((total, tier) => total + tier.percent, 0) * 100) / 100
  if (sum !== 100) throw badRequest(`Tier percentages must add up to 100 (currently ${sum})`)

  const sub = await prisma.$transaction(async (tx) => {
    await tx.paymentTier.deleteMany({ where: { subcontractorId: existing.id } })
    await tx.paymentTier.createMany({
      data: input.tiers.map((tier, position) => ({
        subcontractorId: existing.id,
        label: tier.label,
        percent: tier.percent,
        paid: tier.paid,
        paidDate: tier.paid && tier.paidDate ? new Date(tier.paidDate) : tier.paid ? new Date() : null,
        notes: tier.notes,
        position,
      })),
    })
    await tx.subcontractor.update({ where: { id: existing.id }, data: { contractTotal: input.contractTotal } })
    await syncJobBalances(tx, existing.id)
    const before = paymentSummary(existing)
    const updated = await tx.subcontractor.findUniqueOrThrow({ where: { id: existing.id }, include: subInclude })
    const after = paymentSummary(updated)
    await recordAudit(tx, {
      userId: currentUser(req).id,
      action: "Subcontractor payment schedule updated",
      category: "Payment",
      recordType: "Subcontractor",
      recordId: existing.id,
      before: { contractTotal: before.contractTotal, paid: before.paid },
      after: { contractTotal: after.contractTotal, paid: after.paid },
    })
    return updated
  })
  res.json({ data: toSubcontractorDto(sub) })
})
