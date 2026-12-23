import type { NextFunction, Request, Response } from "express"
import type { Role } from "../generated/prisma/enums.js"
import { forbidden, unauthorized } from "../utils/AppError.js"

/** Role check (docs/03-permissions.md). Record-level scope is checked in the services. */
export const authorize =
  (...roles: Role[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) throw unauthorized()
    if (!roles.includes(req.user.role)) throw forbidden()
    next()
  }

export const STAFF: Role[] = ["admin", "office_staff"]
export const isStaff = (role: Role) => STAFF.includes(role)
