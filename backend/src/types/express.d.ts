import type { Role } from "../generated/prisma/enums.js"

export type AuthUser = {
  id: string
  name: string
  email: string
  role: Role
  clientId: string | null
  subcontractorId: string | null
}

declare module "express-serve-static-core" {
  interface Request {
    /** Set by the `authenticate` middleware. */
    user?: AuthUser
  }
}
