import { z } from "zod"
import { paginationSchema } from "../../utils/pagination.js"

const text = (max = 200) => z.string().trim().max(max)
const optionalEmail = z.union([z.string().trim().toLowerCase().email(), z.literal("")])
const money = z.coerce.number().min(0).max(9_999_999_999.99)

export const listClientsQuery = paginationSchema.extend({
  q: z.string().trim().optional(),
  sort: z.enum(["name", "-name", "createdAt", "-createdAt", "updatedAt", "-updatedAt"]).default("name"),
})

/** Every field optional; omitted fields keep their current value (or the column default on create). */
export const updateClientSchema = z
  .object({
    name: text(120).min(1, "Name is required"),
    phone: text(40),
    alternatePhone: text(40),
    email: optionalEmail,
    address: text(),
    billingAddress: text(),
    carrier: text(120),
    policyNumber: text(80),
    claimNumber: text(80),
    deductible: money,
    coverage: money,
    adjusterName: text(120),
    adjusterPhone: text(40),
    adjusterEmail: optionalEmail,
    notes: text(5000),
    /** Values for Settings → Custom fields (Client), keyed by field id. */
    customFields: z.record(z.string(), z.string().max(2000)),
  })
  .partial()

export const createClientSchema = updateClientSchema.required({ name: true })

/** What a client (property owner) may change on their own profile. */
export const clientSelfUpdateSchema = updateClientSchema.pick({
  phone: true,
  alternatePhone: true,
  email: true,
  billingAddress: true,
})
