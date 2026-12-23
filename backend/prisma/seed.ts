/**
 * Demo seed: the same clients, jobs and subcontractors the frontend shows today
 * (snapshot in prisma/seed-data/demo.json), plus one login per role.
 * Safe to run more than once — records are upserted by email / code / job number.
 *
 *   npm run db:seed
 */
import { readFileSync } from "node:fs"
import { PrismaPg } from "@prisma/adapter-pg"
import bcrypt from "bcryptjs"
import { PrismaClient, type JobType, type Priority, type Role } from "../src/generated/prisma/client.js"

type DemoData = {
  stages: string[]
  clients: {
    id: string
    name: string
    phone: string
    alternatePhone: string
    email: string
    address: string
    billingAddress: string
    carrier: string
    policy: string
    claim: string
    deductible: number
    coverage: number
    adjuster: string
    adjusterPhone: string
    adjusterEmail: string
    notes: string
  }[]
  subcontractors: {
    id: string
    name: string
    trade: string
    phone: string
    email: string
    status: string
    contractTotal: number
    tiers: { label: string; percent: number; paid: boolean; date: string; notes: string }[]
  }[]
  jobs: {
    id: string
    client: string
    address: string
    claim: string
    carrier: string
    type: JobType
    priority: Priority
    stage: string
    estimate: number
    paid: number
    subcontractor: string
    subStatus: string
    subOutstanding: number
    days: number
    scheduled: string
    manager: string
    technicians: string
    description: string
    customFields?: Record<string, string>
  }[]
  estimates: { id: string; jobId: string; date: string; scope: string; amount: number; paid: number; recipient: string; status: string }[]
  photos: { jobId: string; category: string; url: string; caption: string; author: string }[]
  documentTemplates: { name: string }[]
  templateContent: Record<string, string>
  documents: { id: string; name: string; jobId: string; template: string; created: string; sent: string; recipient: string; status: string; content: string }[]
  events: {
    title: string
    jobId: string
    scope: string
    date: number
    start: string
    end: string
    manager: string
    technicians: string
    subcontractors: string
    adjuster: string
    notes: string
    type: string
    notification: string
  }[]
  resources: {
    jobId: string
    equipment: { name: string; quantity: number; daysUsed: number; dailyCost: number }[]
    materials: { category: string; subCategory: string; quantity: number; unit: string; unitCost: number }[]
    vehicles: { name: string; daysUsed?: number; dailyCost?: number }[]
    receipts: {
      fileName: string
      store: string
      date: string
      status: string
      fileType?: string
      lines: { item: string; store: string; quantity: number; unitPrice: number; paidAmount: number; pendingAmount: number }[]
    }[]
  }[]
  customFields: { label: string; type: string; required: boolean; recordType: string }[]
  subcontractorReceipts: { id: string; subcontractorId: string; fileName: string; store: string; purchaseDate: string }[]
  subcontractorPurchases: { receiptId: string; subcontractorId: string; item: string; quantity: number; unitPrice: number; jobId: string }[]
  vehicles: string[]
  checkPeople: string[]
  checkItems: { id: string; label: string; frequency: string }[]
  vehicleChecks: { date: string; vehicle: string; checkedBy: string; results: Record<string, string>; lastServiceDate: string; notes: string }[]
  dryLogs: { jobId: string; content: unknown; updatedAt: string; updatedBy: string; versions: { savedAt: string; savedBy: string; note: string; content: unknown }[] }[]
}

const url = process.env.DATABASE_URL
if (!url) throw new Error("DATABASE_URL is not set (copy .env.example to .env)")
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) })
const data = JSON.parse(readFileSync(new URL("./seed-data/demo.json", import.meta.url), "utf8")) as DemoData

const PASSWORD = process.env.SEED_PASSWORD || "Password123!"
const DAY_MS = 24 * 60 * 60 * 1000

/** Logins. `clientCode` / `subCode` link client and subcontractor accounts to their records. */
const USERS: { name: string; email: string; role: Role; alias?: string; clientCode?: string; subCode?: string }[] = [
  { name: "Marcus Reed", email: "admin@goldentouch.example.com", role: "admin" },
  { name: "Elena Torres", email: "office@goldentouch.example.com", role: "office_staff" },
  { name: "Jamie Foster", email: "technician@goldentouch.example.com", role: "technician", alias: "J. Foster" },
  { name: "Darius Cole", email: "darius.cole@goldentouch.example.com", role: "technician", alias: "D. Cole" },
  // The frontend only knows these two by initial.
  { name: "A. Grant", email: "a.grant@goldentouch.example.com", role: "technician", alias: "A. Grant" },
  { name: "K. Price", email: "k.price@goldentouch.example.com", role: "technician", alias: "K. Price" },
  { name: "Peak Roofing", email: "partner@goldentouch.example.com", role: "subcontractor", subCode: "SUB-101" },
  { name: "Sarah Mitchell", email: "client@goldentouch.example.com", role: "client", clientCode: "CL-2401" },
]

/** "Jun 18, 2025" → Date (UTC midnight) */
const parseDate = (value: string) => {
  const time = Date.parse(`${value} UTC`)
  return Number.isNaN(time) ? null : new Date(time)
}

/** Moves a demo date written around June 18, 2025 to the same distance from today. */
const nearToday = (date: Date | null) => {
  if (!date) return null
  const now = new Date()
  const shift = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(2025, 5, 18)
  return new Date(date.getTime() + shift)
}

async function main() {
  // Pipeline stages, in order; the last one is the final "Completed / Paid" stage.
  const stageIds = new Map<string, string>()
  for (const [index, name] of data.stages.entries()) {
    const isFinal = index === data.stages.length - 1
    const stage = await prisma.pipelineStage.upsert({
      where: { name },
      update: { position: index + 1, isFinal },
      create: { name, position: index + 1, isFinal },
    })
    stageIds.set(name, stage.id)
  }

  const clientIds = new Map<string, string>() // by name
  const clientIdsByCode = new Map<string, string>()
  for (const c of data.clients) {
    const fields = {
      name: c.name,
      phone: c.phone,
      alternatePhone: c.alternatePhone,
      email: c.email,
      address: c.address,
      billingAddress: c.billingAddress,
      carrier: c.carrier,
      policyNumber: c.policy,
      claimNumber: c.claim,
      deductible: c.deductible,
      coverage: c.coverage,
      adjusterName: c.adjuster,
      adjusterPhone: c.adjusterPhone,
      adjusterEmail: c.adjusterEmail,
      notes: c.notes,
    }
    const client = await prisma.client.upsert({ where: { code: c.id }, update: fields, create: { code: c.id, ...fields } })
    clientIds.set(c.name, client.id)
    clientIdsByCode.set(c.id, client.id)
  }

  const subIds = new Map<string, string>() // by name
  const subIdsByCode = new Map<string, string>()
  for (const s of data.subcontractors) {
    const fields = {
      name: s.name,
      trade: s.trade,
      phone: s.phone,
      email: s.email,
      status: s.status === "Inactive" ? "Inactive" : "Active",
      contractTotal: s.contractTotal,
    } as const
    const sub = await prisma.subcontractor.upsert({ where: { code: s.id }, update: fields, create: { code: s.id, ...fields } })
    subIds.set(s.name, sub.id)
    subIdsByCode.set(s.id, sub.id)
    await prisma.paymentTier.deleteMany({ where: { subcontractorId: sub.id } })
    await prisma.paymentTier.createMany({
      data: s.tiers.map((t, position) => ({
        subcontractorId: sub.id,
        label: t.label,
        percent: t.percent,
        paid: t.paid,
        paidDate: t.date ? parseDate(t.date) : null,
        notes: t.notes,
        position,
      })),
    })
  }

  const passwordHash = await bcrypt.hash(PASSWORD, 12)
  const userIds = new Map<string, string>() // by name and alias
  for (const u of USERS) {
    const links = {
      clientId: u.clientCode ? clientIdsByCode.get(u.clientCode) : null,
      subcontractorId: u.subCode ? subIdsByCode.get(u.subCode) : null,
    }
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: { name: u.name, role: u.role, status: "active", ...links },
      create: { name: u.name, email: u.email, role: u.role, passwordHash, ...links },
    })
    userIds.set(u.name, user.id)
    if (u.alias) userIds.set(u.alias, user.id)
  }

  for (const j of data.jobs) {
    const number = Number(j.id.replace(/\D/g, ""))
    const clientId = clientIds.get(j.client)
    const stageId = stageIds.get(j.stage)
    if (!clientId || !stageId) throw new Error(`Job ${j.id}: unknown client "${j.client}" or stage "${j.stage}"`)

    const fields = {
      clientId,
      propertyAddress: j.address,
      claimNumber: j.claim,
      carrier: j.carrier,
      type: j.type,
      priority: j.priority,
      stageId,
      stageChangedAt: new Date(Date.now() - j.days * DAY_MS),
      estimateAmount: j.estimate,
      paidAmount: j.paid,
      scheduledDate: nearToday(parseDate(j.scheduled)),
      managerId: userIds.get(j.manager) ?? null,
      description: j.description,
      customFields: j.customFields ?? {},
      completedAt: j.stage === data.stages.at(-1) ? new Date() : null,
    }
    const job = await prisma.job.upsert({ where: { number }, update: fields, create: { number, ...fields } })

    // "J. Foster, D. Cole" → technician links
    const technicianIds = j.technicians
      .split(",")
      .map((name) => userIds.get(name.trim()))
      .filter((id): id is string => Boolean(id))
    await prisma.jobTechnician.deleteMany({ where: { jobId: job.id } })
    await prisma.jobTechnician.createMany({ data: technicianIds.map((userId) => ({ jobId: job.id, userId })) })

    await prisma.jobSubcontractor.deleteMany({ where: { jobId: job.id } })
    const subId = subIds.get(j.subcontractor)
    if (subId) {
      await prisma.jobSubcontractor.create({
        data: { jobId: job.id, subcontractorId: subId, status: j.subStatus, outstanding: j.subOutstanding },
      })
    }
  }

  await seedModules({ clientIds, subIds, subIdsByCode, userIds })

  // New jobs continue after the highest seeded number.
  await prisma.$executeRaw`SELECT setval(pg_get_serial_sequence('jobs', 'number'), (SELECT MAX(number) FROM jobs))`

  console.log(
    `Seeded ${data.stages.length} stages, ${data.clients.length} clients, ${data.subcontractors.length} subcontractors, ` +
      `${data.jobs.length} jobs and ${USERS.length} users (password: ${PASSWORD}).`,
  )
}

type Maps = { clientIds: Map<string, string>; subIds: Map<string, string>; subIdsByCode: Map<string, string>; userIds: Map<string, string> }

/** "GTR-1048" → job uuid */
async function jobIdMap() {
  const jobs = await prisma.job.findMany({ select: { id: true, number: true } })
  return new Map(jobs.map((j) => [`GTR-${j.number}`, j.id]))
}

/**
 * Demo events are written as days of June 2025 around "today" = June 18.
 * They are placed the same number of days away from the day the seed runs,
 * so the calendar opens on a week with work in it.
 * Calendar times are wall-clock times stored as UTC.
 */
const DEMO_TODAY = 18
function eventTime(day: number, time: string) {
  const [, h, m, ampm] = /(\d+):(\d+)\s*(AM|PM)/i.exec(time) ?? []
  let hours = Number(h) % 12
  if (ampm?.toUpperCase() === "PM") hours += 12
  const now = new Date()
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate() + day - DEMO_TODAY, hours, Number(m)))
}

const names = (list: string) => list.split(",").map((n) => n.trim()).filter((n) => n && n !== "Unassigned")

/** Everything beyond the core records. Each block runs only while its table is empty. */
async function seedModules({ subIds, subIdsByCode, userIds }: Maps) {
  const jobs = await jobIdMap()
  const job = (id: string) => {
    const found = jobs.get(id)
    if (!found) throw new Error(`Unknown job ${id}`)
    return found
  }

  if ((await prisma.estimate.count()) === 0) {
    for (const e of data.estimates) {
      await prisma.estimate.create({
        data: { code: e.id, jobId: job(e.jobId), date: parseDate(e.date) ?? new Date(), scope: e.scope, amount: e.amount, paid: e.paid, recipient: e.recipient, status: e.status },
      })
    }
  }

  if ((await prisma.photo.count()) === 0) {
    for (const [i, p] of data.photos.entries()) {
      await prisma.photo.create({
        data: {
          jobId: job(p.jobId),
          category: p.category,
          externalUrl: p.url,
          caption: p.caption,
          uploadedById: userIds.get(p.author) ?? null,
          createdAt: new Date(Date.now() - (i + 1) * 3 * 60 * 60 * 1000),
        },
      })
    }
  }

  for (const t of data.documentTemplates) {
    const body = data.templateContent[t.name] ?? ""
    await prisma.documentTemplate.upsert({ where: { name: t.name }, update: { body }, create: { name: t.name, body } })
  }
  if ((await prisma.document.count()) === 0) {
    const templates = new Map((await prisma.documentTemplate.findMany()).map((t) => [t.name, t.id]))
    const rank = ["Draft", "Sent", "Viewed", "Signed", "Signed & Completed"]
    for (const d of data.documents) {
      const created = parseDate(d.created) ?? new Date()
      const sent = d.sent ? (parseDate(d.sent) ?? created) : null
      const r = rank.indexOf(d.status)
      await prisma.document.create({
        data: {
          code: d.id,
          name: d.name,
          jobId: job(d.jobId),
          templateId: templates.get(d.template) ?? null,
          templateName: d.template,
          content: d.content,
          recipient: d.recipient,
          status: d.status,
          sentAt: r >= 1 ? sent : null,
          viewedAt: r >= 2 ? sent : null,
          signedAt: r >= 3 ? sent : null,
          createdAt: created,
        },
      })
    }
  }

  if ((await prisma.calendarEvent.count()) === 0) {
    for (const e of data.events) {
      await prisma.calendarEvent.create({
        data: {
          title: e.title,
          jobId: job(e.jobId),
          scope: e.scope,
          notes: e.notes,
          startsAt: eventTime(e.date, e.start),
          endsAt: eventTime(e.date, e.end),
          type: e.type,
          adjuster: e.adjuster,
          managerId: userIds.get(e.manager) ?? null,
          notificationSentAt: e.notification === "Simulated sent" ? eventTime(e.date, e.start) : null,
          technicians: { create: names(e.technicians).flatMap((n) => (userIds.get(n) ? [{ userId: userIds.get(n)! }] : [])) },
          subcontractors: { create: names(e.subcontractors).flatMap((n) => (subIds.get(n) ? [{ subcontractorId: subIds.get(n)! }] : [])) },
        },
      })
    }
  }

  if ((await prisma.jobEquipment.count()) + (await prisma.jobMaterial.count()) + (await prisma.jobReceipt.count()) === 0) {
    for (const r of data.resources) {
      const jobId = job(r.jobId)
      await prisma.jobEquipment.createMany({ data: r.equipment.map((e, position) => ({ jobId, position, name: e.name, quantity: e.quantity, daysUsed: e.daysUsed, dailyCost: e.dailyCost })) })
      await prisma.jobMaterial.createMany({
        data: r.materials.map((m, position) => ({ jobId, position, category: m.category, subCategory: m.subCategory, quantity: m.quantity, unit: m.unit, unitCost: m.unitCost })),
      })
      await prisma.jobVehicle.createMany({ data: r.vehicles.map((v, position) => ({ jobId, position, name: v.name, daysUsed: v.daysUsed ?? null, dailyCost: v.dailyCost ?? null })) })
      for (const receipt of r.receipts) {
        await prisma.jobReceipt.create({
          data: {
            jobId,
            fileName: receipt.fileName,
            fileType: receipt.fileType ?? null,
            store: receipt.store,
            date: parseDate(receipt.date),
            status: receipt.status,
            lines: { create: receipt.lines.map(({ item, store, quantity, unitPrice, paidAmount, pendingAmount }, position) => ({ item, store, quantity, unitPrice, paidAmount, pendingAmount, position })) },
          },
        })
      }
    }
  }

  if ((await prisma.customFieldDefinition.count()) === 0) {
    await prisma.customFieldDefinition.createMany({
      data: data.customFields.map((f, position) => ({ label: f.label, type: f.type, required: f.required, recordType: f.recordType, position })),
    })
  }
  await prisma.setting.upsert({ where: { key: "payment_tier_defaults" }, update: {}, create: { key: "payment_tier_defaults", value: [33.3, 33.3, 33.4] } })

  if ((await prisma.subcontractorReceipt.count()) === 0) {
    for (const r of data.subcontractorReceipts) {
      const subcontractorId = subIdsByCode.get(r.subcontractorId)
      if (!subcontractorId) continue
      const lines = data.subcontractorPurchases.filter((p) => p.receiptId === r.id)
      await prisma.subcontractorReceipt.create({
        data: {
          subcontractorId,
          fileName: r.fileName,
          store: r.store,
          purchaseDate: new Date(r.purchaseDate),
          status: "Read",
          purchases: {
            create: lines.map((p, position) => ({
              subcontractorId,
              item: p.item,
              quantity: p.quantity,
              unitPrice: p.unitPrice,
              jobId: p.jobId ? (jobs.get(p.jobId) ?? null) : null,
              position,
            })),
          },
        },
      })
    }
  }

  for (const name of data.vehicles) await prisma.vehicle.upsert({ where: { name }, update: {}, create: { name } })
  for (const name of data.checkPeople) await prisma.checkPerson.upsert({ where: { name }, update: {}, create: { name } })
  if ((await prisma.vehicleCheckItem.count()) === 0) {
    for (const [position, item] of data.checkItems.entries()) {
      await prisma.vehicleCheckItem.create({ data: { label: item.label, frequency: item.frequency, position } })
    }
  }
  if ((await prisma.vehicleCheck.count()) === 0) {
    const items = await prisma.vehicleCheckItem.findMany()
    const itemId = new Map(data.checkItems.map((seedItem) => [seedItem.id, items.find((i) => i.label === seedItem.label)?.id]))
    const vehicles = new Map((await prisma.vehicle.findMany()).map((v) => [v.name, v.id]))
    const people = new Map((await prisma.checkPerson.findMany()).map((p) => [p.name, p.id]))
    for (const c of [...data.vehicleChecks].reverse()) {
      await prisma.vehicleCheck.create({
        data: {
          date: new Date(c.date),
          vehicleId: vehicles.get(c.vehicle) ?? null,
          checkedById: people.get(c.checkedBy) ?? null,
          lastServiceDate: c.lastServiceDate ? new Date(c.lastServiceDate) : null,
          notes: c.notes,
          results: {
            create: Object.entries(c.results).flatMap(([key, result]) => (itemId.get(key) ? [{ itemId: itemId.get(key)!, result }] : [])),
          },
        },
      })
    }
  }

  if ((await prisma.dryLog.count()) === 0) {
    for (const log of data.dryLogs) {
      await prisma.dryLog.create({
        data: {
          jobId: job(log.jobId),
          content: log.content as object,
          updatedByName: log.updatedBy,
          updatedAt: new Date(log.updatedAt),
          versions: {
            create: log.versions.map((v) => ({
              savedByName: v.savedBy,
              savedById: userIds.get(v.savedBy) ?? null,
              note: v.note,
              content: v.content as object,
              savedAt: new Date(v.savedAt),
            })),
          },
        },
      })
    }
  }
}

main()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
