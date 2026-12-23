import type { Prisma } from "../../generated/prisma/client.js"
import { isStaff } from "../../middleware/authorize.js"
import type { AuthUser } from "../../types/express.js"
import { formatJobNumber, isoDate, money } from "../../utils/format.js"

export const jobInclude = {
  client: { select: { id: true, code: true, name: true, phone: true, email: true } },
  stage: true,
  manager: { select: { id: true, name: true } },
  technicians: { include: { user: { select: { id: true, name: true } } }, orderBy: { createdAt: "asc" } },
  subcontractors: { include: { subcontractor: { select: { id: true, code: true, name: true } } }, orderBy: { createdAt: "asc" } },
} satisfies Prisma.JobInclude

export type JobWithRelations = Prisma.JobGetPayload<{ include: typeof jobInclude }>

const DAY_MS = 24 * 60 * 60 * 1000

/** Same rule as the frontend: paid ≥ estimate → Paid, paid > 0 → Partial, else Pending. */
export function paymentStatus(estimate: number, paid: number) {
  if (paid >= estimate) return "Paid" as const
  if (paid > 0) return "Partial" as const
  return "Pending" as const
}

/**
 * Field-level hiding (docs/03-permissions.md):
 * - money (estimate, paid, subcontractor outstanding) → admin and office staff only
 * - a subcontractor sees only its own row in `subcontractors`
 */
export function toJobDto(job: JobWithRelations, viewer: AuthUser) {
  const finance = isStaff(viewer.role)
  const estimate = money(job.estimateAmount)
  const paid = money(job.paidAmount)
  const subs =
    viewer.role === "subcontractor" ? job.subcontractors.filter((s) => s.subcontractorId === viewer.subcontractorId) : job.subcontractors

  return {
    id: job.id,
    jobNumber: formatJobNumber(job.number),
    client: job.client,
    address: job.propertyAddress,
    claimNumber: job.claimNumber,
    carrier: job.carrier,
    type: job.type,
    priority: job.priority,
    stage: { id: job.stage.id, name: job.stage.name, isFinal: job.stage.isFinal },
    daysInStage: Math.max(0, Math.floor((Date.now() - job.stageChangedAt.getTime()) / DAY_MS)),
    scheduledDate: isoDate(job.scheduledDate),
    manager: job.manager,
    technicians: job.technicians.map((t) => t.user),
    subcontractors: subs.map((s) => ({
      id: s.subcontractor.id,
      code: s.subcontractor.code,
      name: s.subcontractor.name,
      status: s.status,
      ...(finance && { outstanding: money(s.outstanding) }),
    })),
    description: job.description,
    customFields: job.customFields,
    ...(finance && { estimate, paid, paymentStatus: paymentStatus(estimate, paid) }),
    completedAt: job.completedAt,
    createdAt: job.createdAt,
    updatedAt: job.updatedAt,
  }
}
