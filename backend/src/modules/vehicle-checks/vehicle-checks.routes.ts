import { Router } from "express"
import { z } from "zod"
import type { Prisma } from "../../generated/prisma/client.js"
import { currentUser } from "../../middleware/authenticate.js"
import { authorize, STAFF } from "../../middleware/authorize.js"
import { prisma, type Db } from "../../lib/prisma.js"
import { conflict, notFound } from "../../utils/AppError.js"
import { isoDate } from "../../utils/format.js"
import { recordAudit } from "../audit/audit.service.js"
import { notifyAdmins } from "../notifications/notifications.service.js"

/** Vehicle check spreadsheet — admin, office staff and technicians. Lists and row deletion are admin-only. */
export const vehicleChecksRouter = Router()
vehicleChecksRouter.use(authorize(...STAFF, "technician"))

const FREQUENCIES = ["Daily", "Weekly", "Monthly"] as const
const isoDay = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
const checkInclude = { vehicle: true, checkedBy: true, results: true } satisfies Prisma.VehicleCheckInclude
type CheckWithRelations = Prisma.VehicleCheckGetPayload<{ include: typeof checkInclude }>

const toEntry = (c: CheckWithRelations) => ({
  id: c.id,
  date: isoDate(c.date),
  vehicle: c.vehicle?.name ?? "",
  checkedBy: c.checkedBy?.name ?? "",
  results: Object.fromEntries(c.results.map((r) => [r.itemId, r.result])),
  lastServiceDate: isoDate(c.lastServiceDate) ?? "",
  notes: c.notes,
})

async function findCheck(id: string) {
  const check = await prisma.vehicleCheck.findUnique({ where: { id: z.string().uuid().parse(id) }, include: checkInclude })
  if (!check) throw notFound("Vehicle check")
  return check
}

/** Names in the sheet map to list rows; unknown names are rejected. */
async function idByName(db: Db, kind: "vehicle" | "person", name: string | undefined) {
  if (name === undefined) return undefined
  if (!name) return null
  const row = kind === "vehicle" ? await db.vehicle.findUnique({ where: { name } }) : await db.checkPerson.findUnique({ where: { name } })
  if (!row) throw notFound(kind === "vehicle" ? "Vehicle" : "Person")
  return row.id
}

/** Everything the sheet needs in one call. */
vehicleChecksRouter.get("/", async (_req, res) => {
  const [vehicles, people, items, checks] = await Promise.all([
    prisma.vehicle.findMany({ where: { active: true }, orderBy: { createdAt: "asc" } }),
    prisma.checkPerson.findMany({ where: { active: true }, orderBy: { createdAt: "asc" } }),
    prisma.vehicleCheckItem.findMany({ where: { active: true }, orderBy: { position: "asc" } }),
    prisma.vehicleCheck.findMany({ include: checkInclude, orderBy: [{ date: "desc" }, { createdAt: "desc" }], take: 1000 }),
  ])
  res.json({
    data: {
      vehicles: vehicles.map((v) => v.name),
      people: people.map((p) => p.name),
      items: items.map((i) => ({ id: i.id, label: i.label, frequency: i.frequency })),
      entries: checks.map(toEntry),
    },
  })
})

vehicleChecksRouter.post("/", async (req, res) => {
  const input = z.object({ date: isoDay.optional(), vehicle: z.string().optional(), checkedBy: z.string().optional() }).parse(req.body ?? {})
  const check = await prisma.vehicleCheck.create({
    data: {
      date: new Date(input.date ?? new Date().toISOString().slice(0, 10)),
      vehicleId: (await idByName(prisma, "vehicle", input.vehicle)) ?? null,
      checkedById: (await idByName(prisma, "person", input.checkedBy)) ?? null,
      createdById: currentUser(req).id,
    },
    include: checkInclude,
  })
  res.status(201).json({ data: toEntry(check) })
})

vehicleChecksRouter.patch("/:id", async (req, res) => {
  const existing = await findCheck(String(req.params.id))
  const input = z
    .object({ date: isoDay, vehicle: z.string(), checkedBy: z.string(), lastServiceDate: z.union([isoDay, z.literal("")]), notes: z.string().max(2000) })
    .partial()
    .parse(req.body)
  const check = await prisma.vehicleCheck.update({
    where: { id: existing.id },
    data: {
      date: input.date ? new Date(input.date) : undefined,
      vehicleId: await idByName(prisma, "vehicle", input.vehicle),
      checkedById: await idByName(prisma, "person", input.checkedBy),
      lastServiceDate: input.lastServiceDate === undefined ? undefined : input.lastServiceDate ? new Date(input.lastServiceDate) : null,
      notes: input.notes,
    },
    include: checkInclude,
  })
  res.json({ data: toEntry(check) })
})

/** Set one cell: "ok", "issue" or null (not checked). A new "issue" notifies every admin. */
vehicleChecksRouter.put("/:id/results/:itemId", async (req, res) => {
  const user = currentUser(req)
  const check = await findCheck(String(req.params.id))
  const item = await prisma.vehicleCheckItem.findUnique({ where: { id: z.string().uuid().parse(req.params.itemId) } })
  if (!item) throw notFound("Check item")
  const { result } = z.object({ result: z.enum(["ok", "issue"]).nullable() }).parse(req.body)
  const previous = check.results.find((r) => r.itemId === item.id)?.result

  const updated = await prisma.$transaction(async (tx) => {
    if (result) {
      await tx.vehicleCheckResult.upsert({
        where: { checkId_itemId: { checkId: check.id, itemId: item.id } },
        update: { result },
        create: { checkId: check.id, itemId: item.id, result },
      })
    } else {
      await tx.vehicleCheckResult.deleteMany({ where: { checkId: check.id, itemId: item.id } })
    }
    if (result === "issue" && previous !== "issue") {
      const vehicle = check.vehicle?.name || "A vehicle"
      await notifyAdmins(tx, {
        title: `${vehicle} needs attention`,
        message: `${item.label} marked as a problem${check.checkedBy ? ` by ${check.checkedBy.name}` : ""} on ${isoDate(check.date)}.`,
        type: "vehicle_issue",
        recordType: "VehicleCheck",
        recordId: check.id,
      })
      await recordAudit(tx, {
        userId: user.id,
        action: `Vehicle check problem: ${item.label}`,
        category: "Vehicle check",
        recordType: "VehicleCheck",
        recordId: check.id,
        after: { vehicle, item: item.label },
      })
    }
    return tx.vehicleCheck.findUniqueOrThrow({ where: { id: check.id }, include: checkInclude })
  })
  res.json({ data: toEntry(updated), meta: { adminsNotified: result === "issue" && previous !== "issue" } })
})

vehicleChecksRouter.delete("/:id", authorize("admin"), async (req, res) => {
  const check = await findCheck(String(req.params.id))
  await prisma.vehicleCheck.delete({ where: { id: check.id } })
  await recordAudit(prisma, { userId: currentUser(req).id, action: "Vehicle check row deleted", category: "Vehicle check", recordType: "VehicleCheck", recordId: check.id })
  res.status(204).end()
})

// Lists — admin only
const nameSchema = z.object({ name: z.string().trim().min(1).max(80) })

vehicleChecksRouter.post("/vehicles", authorize("admin"), async (req, res) => {
  const { name } = nameSchema.parse(req.body)
  if (await prisma.vehicle.findFirst({ where: { name: { equals: name, mode: "insensitive" } } })) throw conflict(`${name} is already in the list`)
  await prisma.vehicle.create({ data: { name } })
  res.status(201).json({ data: { name } })
})

vehicleChecksRouter.post("/people", authorize("admin"), async (req, res) => {
  const { name } = nameSchema.parse(req.body)
  if (await prisma.checkPerson.findFirst({ where: { name: { equals: name, mode: "insensitive" } } })) throw conflict(`${name} is already in the list`)
  await prisma.checkPerson.create({ data: { name } })
  res.status(201).json({ data: { name } })
})

vehicleChecksRouter.post("/items", authorize("admin"), async (req, res) => {
  const { label, frequency } = z.object({ label: z.string().trim().min(1).max(120), frequency: z.enum(FREQUENCIES) }).parse(req.body)
  const last = await prisma.vehicleCheckItem.findFirst({ orderBy: { position: "desc" } })
  const item = await prisma.vehicleCheckItem.create({ data: { label, frequency, position: (last?.position ?? 0) + 1 } })
  res.status(201).json({ data: { id: item.id, label: item.label, frequency: item.frequency } })
})
