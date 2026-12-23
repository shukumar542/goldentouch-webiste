import type { NextFunction, Request, Response } from "express"
import { prisma } from "../lib/prisma.js"
import { verifyAccessToken } from "../lib/jwt.js"
import { unauthorized } from "../utils/AppError.js"
import type { AuthUser } from "../types/express.js"

/**
 * Requires `Authorization: Bearer <token>`. The user is re-read from the database on
 * every request so a deactivated account or a changed password takes effect at once.
 */
export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization
  const token = header?.startsWith("Bearer ") ? header.slice(7) : null
  const payload = token ? verifyAccessToken(token) : null
  if (!payload) throw unauthorized()

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: { id: true, name: true, email: true, role: true, status: true, tokenVersion: true, clientId: true, subcontractorId: true },
  })
  if (!user || user.status !== "active" || user.tokenVersion !== payload.ver) throw unauthorized("Session expired, please sign in again")

  req.user = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    clientId: user.clientId,
    subcontractorId: user.subcontractorId,
  }
  next()
}

/** The signed-in user; only call after `authenticate`. */
export function currentUser(req: Request): AuthUser {
  if (!req.user) throw unauthorized()
  return req.user
}
