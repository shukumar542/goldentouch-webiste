import { z } from "zod"
import { paginationSchema } from "../../utils/pagination.js"

const money = z.coerce.number().min(0).max(9_999_999_999.99)
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD")
const jobType = z.enum(["Water", "Fire", "Mold", "Storm"])
const priority = z.enum(["Low", "Normal", "High", "Urgent"])
const bool = z.enum(["true", "false"]).transform((v) => v === "true")

export const listJobsQuery = paginationSchema.extend({
  q: z.string().trim().optional(),
  stageId: z.string().uuid().optional(),
  type: jobType.optional(),
  priority: priority.optional(),
  carrier: z.string().trim().optional(),
  payment: z.enum(["paid", "partial", "pending"]).optional(),
  clientId: z.string().uuid().optional(),
  managerId: z.string().uuid().optional(),
  technicianId: z.string().uuid().optional(),
  subcontractorId: z.string().uuid().optional(),
  /** true = not in the final stage */
  active: bool.optional(),
  from: isoDate.optional(),
  to: isoDate.optional(),
  sort: z
    .enum(["number", "-number", "scheduledDate", "-scheduledDate", "updatedAt", "-updatedAt", "createdAt", "-createdAt"])
    .default("-number"),
})

const subcontractorLink = z.object({
  subcontractorId: z.string().uuid(),
  status: z.string().trim().max(80).default(""),
  outstanding: money.default(0),
})

export const updateJobSchema = z
  .object({
    clientId: z.string().uuid(),
    address: z.string().trim().max(200),
    claimNumber: z.string().trim().max(80),
    carrier: z.string().trim().max(120),
    type: jobType,
    priority,
    stageId: z.string().uuid(),
    estimate: money,
    paid: money,
    scheduledDate: isoDate.nullable(),
    managerId: z.string().uuid().nullable(),
    /** Replaces the whole list. */
    technicianIds: z.array(z.string().uuid()).max(20),
    /** Replaces the whole list. */
    subcontractors: z.array(subcontractorLink).max(20),
    description: z.string().trim().max(10_000),
    customFields: z.record(z.string(), z.string().max(2000)),
  })
  .partial()

export const createJobSchema = updateJobSchema.required({ clientId: true, type: true })

export const stageChangeSchema = z.object({ stageId: z.string().uuid() })
export const progressSchema = z.object({ note: z.string().trim().min(1, "Write a short update").max(5000) })
