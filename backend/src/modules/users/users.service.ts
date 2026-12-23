import type { z } from "zod"
import type { Prisma, Role } from "../../generated/prisma/client.js"
import { hashPassword } from "../../lib/password.js"
import { prisma, type Db } from "../../lib/prisma.js"
import { badRequest, notFound, unprocessable } from "../../utils/AppError.js"
import { pageMeta, toSkipTake } from "../../utils/pagination.js"
import { diff, recordAudit } from "../audit/audit.service.js"
import { toUserDto, userLinksInclude } from "./users.serializer.js"
import type { createUserSchema, listUsersQuery, updateUserSchema } from "./users.schemas.js"

export async function listUsers(query: z.infer<typeof listUsersQuery>) {
  const where: Prisma.UserWhereInput = {
    role: query.role,
    status: query.status,
    ...(query.q && {
      OR: [{ name: { contains: query.q, mode: "insensitive" } }, { email: { contains: query.q, mode: "insensitive" } }],
    }),
  }
  const [rows, total] = await Promise.all([
    prisma.user.findMany({ where, include: userLinksInclude, orderBy: { name: "asc" }, ...toSkipTake(query) }),
    prisma.user.count({ where }),
  ])
  return { data: rows.map(toUserDto), meta: pageMeta(query, total) }
}

/** Active staff for assignment dropdowns (manager, technicians). */
export async function directory(role?: Role) {
  return prisma.user.findMany({
    where: { status: "active", role: role ?? { in: ["admin", "office_staff", "technician"] } },
    select: { id: true, name: true, role: true },
    orderBy: { name: "asc" },
  })
}

export async function getUser(id: string) {
  const user = await prisma.user.findUnique({ where: { id }, include: userLinksInclude })
  if (!user) throw notFound("User")
  return toUserDto(user)
}

/** A client login must point at a client record; a subcontractor login at a company. */
async function checkLinks(db: Db, role: Role, clientId: string | null, subcontractorId: string | null) {
  if (role === "client") {
    if (!clientId) throw unprocessable("A client account must be linked to a client (clientId)")
    if (!(await db.client.findUnique({ where: { id: clientId } }))) throw unprocessable("Client not found")
  }
  if (role === "subcontractor") {
    if (!subcontractorId) throw unprocessable("A subcontractor account must be linked to a subcontractor (subcontractorId)")
    if (!(await db.subcontractor.findUnique({ where: { id: subcontractorId } }))) throw unprocessable("Subcontractor not found")
  }
}

export async function createUser(actorId: string, input: z.infer<typeof createUserSchema>) {
  const clientId = input.role === "client" ? (input.clientId ?? null) : null
  const subcontractorId = input.role === "subcontractor" ? (input.subcontractorId ?? null) : null
  await checkLinks(prisma, input.role, clientId, subcontractorId)

  return prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        name: input.name,
        email: input.email,
        passwordHash: await hashPassword(input.password),
        role: input.role,
        phone: input.phone ?? null,
        clientId,
        subcontractorId,
      },
      include: userLinksInclude,
    })
    await recordAudit(tx, {
      userId: actorId,
      action: "User created",
      category: "User",
      recordType: "User",
      recordId: user.id,
      after: { name: user.name, email: user.email, role: user.role },
    })
    return toUserDto(user)
  })
}

export async function updateUser(actorId: string, id: string, input: z.infer<typeof updateUserSchema>) {
  const existing = await prisma.user.findUnique({ where: { id } })
  if (!existing) throw notFound("User")

  // An admin cannot lock themselves out.
  if (id === actorId && ((input.role && input.role !== "admin") || input.status === "inactive")) {
    throw badRequest("You cannot remove your own admin access or deactivate yourself")
  }

  const role = input.role ?? existing.role
  const clientId = role === "client" ? (input.clientId !== undefined ? input.clientId : existing.clientId) : null
  const subcontractorId =
    role === "subcontractor" ? (input.subcontractorId !== undefined ? input.subcontractorId : existing.subcontractorId) : null
  await checkLinks(prisma, role, clientId ?? null, subcontractorId ?? null)

  const signOut = Boolean(input.password) || input.status === "inactive" || role !== existing.role
  const data: Prisma.UserUncheckedUpdateInput = {
    name: input.name,
    email: input.email,
    phone: input.phone,
    role,
    status: input.status,
    clientId: clientId ?? null,
    subcontractorId: subcontractorId ?? null,
    ...(input.password && { passwordHash: await hashPassword(input.password) }),
    ...(signOut && { tokenVersion: { increment: 1 } }),
  }

  return prisma.$transaction(async (tx) => {
    const user = await tx.user.update({ where: { id }, data, include: userLinksInclude })
    const pick = (u: typeof existing) => ({
      name: u.name,
      email: u.email,
      phone: u.phone,
      role: u.role,
      status: u.status,
      clientId: u.clientId,
      subcontractorId: u.subcontractorId,
    })
    const changes = diff(pick(existing), pick(user))
    if (changes.changed.length || input.password) {
      await recordAudit(tx, {
        userId: actorId,
        action: input.password ? "User updated (password reset by admin)" : "User updated",
        category: "User",
        recordType: "User",
        recordId: id,
        before: changes.before,
        after: changes.after,
      })
    }
    return toUserDto(user)
  })
}
