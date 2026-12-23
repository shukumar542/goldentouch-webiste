import { createHash, randomBytes } from "node:crypto"
import { env } from "../../config/env.js"
import { signAccessToken } from "../../lib/jwt.js"
import { sendMail } from "../../lib/mailer.js"
import { hashPassword, verifyPassword } from "../../lib/password.js"
import { prisma } from "../../lib/prisma.js"
import { AppError, badRequest, unauthorized } from "../../utils/AppError.js"
import { recordAudit } from "../audit/audit.service.js"
import { toUserDto, userLinksInclude } from "../users/users.serializer.js"

const RESET_TOKEN_TTL_MS = 60 * 60 * 1000 // 1 hour
const sha256 = (value: string) => createHash("sha256").update(value).digest("hex")

// Compared against when the email is unknown, so response time does not reveal which emails exist.
const DUMMY_HASH = "$2b$12$nQa29majRtSEQu/g3jydvuUgcy7Y.bFjIkkYP7lxcYadQzrQsrsiu"

export async function login(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email }, include: userLinksInclude })
  const valid = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH)
  if (!user || !valid) throw unauthorized("Invalid email or password")
  if (user.status !== "active") throw new AppError(403, "ACCOUNT_INACTIVE", "This account has been deactivated")

  const updated = await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() }, include: userLinksInclude })
  return { token: signAccessToken(updated), user: toUserDto(updated) }
}

export async function getProfile(userId: string) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId }, include: userLinksInclude })
  return toUserDto(user)
}

export async function updateProfile(userId: string, data: { name?: string; phone?: string | null }) {
  const user = await prisma.user.update({ where: { id: userId }, data, include: userLinksInclude })
  return toUserDto(user)
}

/** Ends every session of this user (all devices). */
export async function logoutEverywhere(userId: string) {
  await prisma.user.update({ where: { id: userId }, data: { tokenVersion: { increment: 1 } } })
}

export async function changePassword(userId: string, currentPassword: string, newPassword: string) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } })
  if (!(await verifyPassword(currentPassword, user.passwordHash))) throw badRequest("Current password is incorrect")

  const updated = await prisma.$transaction(async (tx) => {
    const saved = await tx.user.update({
      where: { id: userId },
      data: { passwordHash: await hashPassword(newPassword), tokenVersion: { increment: 1 } },
    })
    await recordAudit(tx, { userId, action: "Password changed", category: "User", recordType: "User", recordId: userId })
    return saved
  })
  // Other devices are signed out; this one gets a fresh token.
  return { token: signAccessToken(updated) }
}

/** Always succeeds from the caller's point of view, so it cannot be used to discover accounts. */
export async function requestPasswordReset(email: string) {
  const user = await prisma.user.findUnique({ where: { email } })
  if (!user || user.status !== "active") return

  const token = randomBytes(32).toString("base64url")
  await prisma.$transaction([
    prisma.passwordResetToken.deleteMany({ where: { userId: user.id, usedAt: null } }),
    prisma.passwordResetToken.create({
      data: { userId: user.id, tokenHash: sha256(token), expiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MS) },
    }),
  ])

  const link = `${env.APP_URL}/reset-password?token=${token}`
  await sendMail({
    to: user.email,
    subject: "Reset your Golden Touch password",
    text: `Hello ${user.name},\n\nUse this link within 1 hour to choose a new password:\n${link}\n\nIf you did not ask for this, you can ignore this email.`,
  })
}

export async function resetPassword(token: string, password: string) {
  const record = await prisma.passwordResetToken.findUnique({ where: { tokenHash: sha256(token) } })
  if (!record || record.usedAt || record.expiresAt < new Date()) {
    throw badRequest("This reset link is invalid or has expired. Please request a new one.")
  }

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: record.userId },
      data: { passwordHash: await hashPassword(password), tokenVersion: { increment: 1 } },
    })
    await tx.passwordResetToken.update({ where: { id: record.id }, data: { usedAt: new Date() } })
    await tx.passwordResetToken.deleteMany({ where: { userId: record.userId, usedAt: null } })
    await recordAudit(tx, {
      userId: record.userId,
      action: "Password reset",
      category: "User",
      recordType: "User",
      recordId: record.userId,
    })
  })
}
