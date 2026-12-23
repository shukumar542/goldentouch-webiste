import { z } from "zod"
import { newPassword } from "../auth/auth.schemas.js"
import { paginationSchema } from "../../utils/pagination.js"

const role = z.enum(["admin", "office_staff", "technician", "subcontractor", "client"])

export const listUsersQuery = paginationSchema.extend({
  q: z.string().trim().optional(),
  role: role.optional(),
  status: z.enum(["active", "inactive"]).optional(),
})

export const createUserSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().toLowerCase().email(),
  password: newPassword,
  role,
  phone: z.string().trim().max(40).nullish(),
  clientId: z.string().uuid().nullish(),
  subcontractorId: z.string().uuid().nullish(),
})

export const updateUserSchema = createUserSchema
  .omit({ password: true })
  .extend({ status: z.enum(["active", "inactive"]), password: newPassword })
  .partial()

export const directoryQuery = z.object({
  role: z.enum(["admin", "office_staff", "technician"]).optional(),
})
