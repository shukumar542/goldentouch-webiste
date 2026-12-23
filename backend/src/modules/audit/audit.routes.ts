import { Router } from "express"
import { z } from "zod"
import type { Prisma } from "../../generated/prisma/client.js"
import { authorize } from "../../middleware/authorize.js"
import { prisma } from "../../lib/prisma.js"
import { formatJobNumber } from "../../utils/format.js"
import { pageMeta, paginationSchema, toSkipTake } from "../../utils/pagination.js"

/** Full audit history — admin only (Settings → Audit). Job activity is under /jobs/:id/activity. */
export const auditRouter = Router()
auditRouter.use(authorize("admin"))

const query = paginationSchema.extend({
  limit: z.coerce.number().int().min(1).max(500).default(100),
  userId: z.string().uuid().optional(),
  category: z.string().trim().optional(),
  recordType: z.string().trim().optional(),
  recordId: z.string().trim().optional(),
  from: z.string().date().optional(),
  to: z.string().date().optional(),
})

auditRouter.get("/", async (req, res) => {
  const q = query.parse(req.query)
  const where: Prisma.AuditLogWhereInput = {
    userId: q.userId,
    category: q.category,
    recordType: q.recordType,
    recordId: q.recordId,
    createdAt: {
      ...(q.from && { gte: new Date(q.from) }),
      // inclusive: everything before the next day
      ...(q.to && { lt: new Date(new Date(q.to).getTime() + 24 * 60 * 60 * 1000) }),
    },
  }
  const [rows, total] = await Promise.all([
    prisma.auditLog.findMany({ where, include: { user: { select: { id: true, name: true } } }, orderBy: { createdAt: "desc" }, ...toSkipTake(q) }),
    prisma.auditLog.count({ where }),
  ])
  // Readable record label: job number for job records.
  const jobIds = [...new Set(rows.filter((r) => r.recordType === "Job").map((r) => r.recordId))]
  const jobs = await prisma.job.findMany({ where: { id: { in: jobIds } }, select: { id: true, number: true } })
  const numbers = new Map(jobs.map((j) => [j.id, formatJobNumber(j.number)]))
  res.json({
    data: rows.map((r) => ({ ...r, recordLabel: r.recordType === "Job" ? (numbers.get(r.recordId) ?? r.recordId) : r.recordType })),
    meta: pageMeta(q, total),
  })
})
