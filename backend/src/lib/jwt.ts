import jwt, { type SignOptions } from "jsonwebtoken"
import { env } from "../config/env.js"
import type { Role } from "../generated/prisma/enums.js"

export type TokenPayload = { sub: string; role: Role; ver: number }

export function signAccessToken(user: { id: string; role: Role; tokenVersion: number }) {
  const payload: TokenPayload = { sub: user.id, role: user.role, ver: user.tokenVersion }
  return jwt.sign(payload, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN as SignOptions["expiresIn"] })
}

export function verifyAccessToken(token: string): TokenPayload | null {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET)
    if (typeof decoded === "string" || typeof decoded.sub !== "string") return null
    return decoded as unknown as TokenPayload
  } catch {
    return null
  }
}
