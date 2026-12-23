import { Router } from "express"
import { authorize, STAFF } from "../../middleware/authorize.js"
import { prisma } from "../../lib/prisma.js"
import { money } from "../../utils/format.js"

export const dashboardRouter = Router()
dashboardRouter.use(authorize(...STAFF))

/**
 * KPIs for the dashboard. Estimates, signatures and payments get their own
 * tables in later phases; for now everything is computed from jobs.
 */
dashboardRouter.get("/metrics", async (_req, res) => {
  const active = { stage: { isFinal: false } }
  const [activeJobs, totals, activeTotals, subOutstanding, stages, byType] = await Promise.all([
    prisma.job.count({ where: active }),
    prisma.job.aggregate({ _sum: { estimateAmount: true, paidAmount: true }, _count: true }),
    prisma.job.aggregate({ where: active, _sum: { estimateAmount: true, paidAmount: true } }),
    prisma.jobSubcontractor.aggregate({ _sum: { outstanding: true } }),
    prisma.pipelineStage.findMany({ orderBy: { position: "asc" }, include: { _count: { select: { jobs: true } } } }),
    prisma.job.groupBy({ by: ["type"], where: active, _count: true }),
  ])

  const activeEstimate = money(activeTotals._sum.estimateAmount)
  const activePaid = money(activeTotals._sum.paidAmount)
  res.json({
    data: {
      totalJobs: totals._count,
      activeJobs,
      totalEstimate: money(totals._sum.estimateAmount),
      totalPaid: money(totals._sum.paidAmount),
      activeOutstanding: Math.max(0, activeEstimate - activePaid),
      subcontractorOutstanding: money(subOutstanding._sum.outstanding),
      jobsByStage: stages.map((s) => ({ stageId: s.id, name: s.name, isFinal: s.isFinal, count: s._count.jobs })),
      activeJobsByType: byType.map((t) => ({ type: t.type, count: t._count })),
    },
  })
})
