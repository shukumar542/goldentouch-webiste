import { Router } from "express"
import { z } from "zod"
import { currentUser } from "../../middleware/authenticate.js"
import { authorize, STAFF } from "../../middleware/authorize.js"
import { prisma } from "../../lib/prisma.js"
import { badRequest } from "../../utils/AppError.js"
import { recordAudit } from "../audit/audit.service.js"
import { syncJobBalances } from "../subcontractors/subcontractors.routes.js"

export const settingsRouter = Router()

const SYSTEM_DEFAULTS = {
  companyName: "Golden Touch Restoration Specialist",
  primaryEmail: "",
  phone: "",
  currency: "USD",
  dateFormat: "MMM D, YYYY",
}
const DEFAULT_TIERS = [33.3, 33.3, 33.4]

async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const row = await prisma.setting.findUnique({ where: { key } })
  return (row?.value as T | undefined) ?? fallback
}

// ─── Custom fields (read: staff · change: admin) ─────────────

const fieldSchema = z.object({
  id: z.string().uuid().optional(),
  label: z.string().trim().min(1).max(80),
  type: z.enum(["Text", "Number", "Date", "Dropdown"]),
  required: z.boolean().default(false),
  recordType: z.enum(["Job", "Client", "Estimate"]),
  options: z.array(z.string().trim().min(1).max(80)).max(50).default([]),
})

settingsRouter.get("/custom-fields", authorize(...STAFF), async (_req, res) => {
  const rows = await prisma.customFieldDefinition.findMany({ orderBy: { position: "asc" } })
  res.json({ data: rows.map(({ position: _p, createdAt: _c, updatedAt: _u, ...field }) => field) })
})

/** Replace the whole list (the settings screen edits it as one list). */
settingsRouter.put("/custom-fields", authorize("admin"), async (req, res) => {
  const fields = z.array(fieldSchema).max(100).parse(req.body)
  const rows = await prisma.$transaction(async (tx) => {
    const keep = fields.flatMap((f) => (f.id ? [f.id] : []))
    await tx.customFieldDefinition.deleteMany({ where: { id: { notIn: keep } } })
    for (const [position, { id, ...field }] of fields.entries()) {
      if (id && (await tx.customFieldDefinition.findUnique({ where: { id } }))) {
        await tx.customFieldDefinition.update({ where: { id }, data: { ...field, position } })
      } else {
        await tx.customFieldDefinition.create({ data: { ...field, position } })
      }
    }
    await recordAudit(tx, { userId: currentUser(req).id, action: "Custom fields updated", category: "Settings", recordType: "Settings", recordId: "custom-fields" })
    return tx.customFieldDefinition.findMany({ orderBy: { position: "asc" } })
  })
  res.json({ data: rows.map(({ position: _p, createdAt: _c, updatedAt: _u, ...field }) => field) })
})

// ─── Company profile (admin) ─────────────────────────────────

const systemSchema = z.object({
  companyName: z.string().trim().min(1).max(120),
  primaryEmail: z.union([z.string().trim().email(), z.literal("")]),
  phone: z.string().trim().max(40).default(""),
  currency: z.string().trim().min(3).max(3),
  dateFormat: z.string().trim().min(1).max(30),
})

/** Company name, email and phone for everyone signed in (the client portal's Contact page). */
settingsRouter.get("/contact", async (_req, res) => {
  const system = { ...SYSTEM_DEFAULTS, ...(await getSetting<Partial<typeof SYSTEM_DEFAULTS>>("system", {})) }
  res.json({ data: { companyName: system.companyName, email: system.primaryEmail, phone: system.phone } })
})

settingsRouter.get("/system", authorize("admin"), async (_req, res) => {
  res.json({ data: { ...SYSTEM_DEFAULTS, ...(await getSetting("system", {})) } })
})

settingsRouter.put("/system", authorize("admin"), async (req, res) => {
  const value = systemSchema.parse(req.body)
  await prisma.setting.upsert({ where: { key: "system" }, update: { value }, create: { key: "system", value } })
  await recordAudit(prisma, { userId: currentUser(req).id, action: "Company settings updated", category: "Settings", recordType: "Settings", recordId: "system", after: value })
  res.json({ data: value })
})

// ─── Default payment tiers (admin) ───────────────────────────

settingsRouter.get("/payment-defaults", authorize(...STAFF), async (_req, res) => {
  res.json({ data: { percentages: await getSetting("payment_tier_defaults", DEFAULT_TIERS) } })
})

/** Saves the default split and applies it to every subcontractor's tiers (same as the settings screen). */
settingsRouter.put("/payment-defaults", authorize("admin"), async (req, res) => {
  const { percentages, applyToAll } = z
    .object({ percentages: z.array(z.coerce.number().min(0).max(100)).length(3), applyToAll: z.boolean().default(true) })
    .parse(req.body)
  const sum = Math.round(percentages.reduce((a, b) => a + b, 0) * 100) / 100
  if (sum !== 100) throw badRequest(`Percentages must add up to 100 (currently ${sum})`)
  await prisma.$transaction(async (tx) => {
    await tx.setting.upsert({ where: { key: "payment_tier_defaults" }, update: { value: percentages }, create: { key: "payment_tier_defaults", value: percentages } })
    if (applyToAll) {
      const tiers = await tx.paymentTier.findMany({ orderBy: { position: "asc" } })
      for (const tier of tiers) {
        if (percentages[tier.position] !== undefined) await tx.paymentTier.update({ where: { id: tier.id }, data: { percent: percentages[tier.position] } })
      }
      const subs = await tx.subcontractor.findMany({ select: { id: true } })
      for (const sub of subs) await syncJobBalances(tx, sub.id)
    }
    await recordAudit(tx, { userId: currentUser(req).id, action: "Default payment tiers updated", category: "Settings", recordType: "Settings", recordId: "payment-defaults", after: { percentages } })
  })
  res.json({ data: { percentages } })
})
