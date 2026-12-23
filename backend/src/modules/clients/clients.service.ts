import type { z } from "zod"
import type { Prisma } from "../../generated/prisma/client.js"
import { prisma } from "../../lib/prisma.js"
import type { AuthUser } from "../../types/express.js"
import { notFound } from "../../utils/AppError.js"
import { nextCode } from "../../utils/format.js"
import { idOrCode } from "../../utils/lookup.js"
import { pageMeta, toSkipTake } from "../../utils/pagination.js"
import { diff, recordAudit } from "../audit/audit.service.js"
import { jobInclude, toJobDto } from "../jobs/jobs.serializer.js"
import { toClientDto } from "./clients.serializer.js"
import type { createClientSchema, listClientsQuery, updateClientSchema } from "./clients.schemas.js"

export async function listClients(query: z.infer<typeof listClientsQuery>) {
  const where: Prisma.ClientWhereInput = query.q
    ? {
        OR: [
          { name: { contains: query.q, mode: "insensitive" } },
          { email: { contains: query.q, mode: "insensitive" } },
          { phone: { contains: query.q } },
          { address: { contains: query.q, mode: "insensitive" } },
          { claimNumber: { contains: query.q, mode: "insensitive" } },
          { code: { contains: query.q, mode: "insensitive" } },
        ],
      }
    : {}
  const field = query.sort.replace("-", "") as "name" | "createdAt" | "updatedAt"
  const [rows, total] = await Promise.all([
    prisma.client.findMany({
      where,
      include: { _count: { select: { jobs: true } } },
      orderBy: { [field]: query.sort.startsWith("-") ? "desc" : "asc" },
      ...toSkipTake(query),
    }),
    prisma.client.count({ where }),
  ])
  return { data: rows.map(toClientDto), meta: pageMeta(query, total) }
}

/** Staff see any client; a client login sees only its own record. */
export async function getClient(user: AuthUser, idOrClientCode: string) {
  const client = await prisma.client.findFirst({
    where: { AND: [idOrCode(idOrClientCode), user.role === "client" ? { id: { in: user.clientId ? [user.clientId] : [] } } : {}] },
    include: { jobs: { include: jobInclude, orderBy: { number: "desc" } } },
  })
  if (!client) throw notFound("Client")
  const { jobs, ...rest } = client
  return { ...toClientDto(rest), jobs: jobs.map((job) => toJobDto(job, user)) }
}

export async function createClient(actorId: string, input: z.infer<typeof createClientSchema>) {
  return prisma.$transaction(async (tx) => {
    const codes = await tx.client.findMany({ select: { code: true } })
    const client = await tx.client.create({
      data: { ...input, code: nextCode("CL-", codes.map((c) => c.code), 2401), createdById: actorId },
    })
    await recordAudit(tx, {
      userId: actorId,
      action: "Client created",
      category: "Client",
      recordType: "Client",
      recordId: client.id,
      after: { code: client.code, name: client.name },
    })
    return toClientDto(client)
  })
}

export async function updateClient(user: AuthUser, idOrClientCode: string, input: z.infer<typeof updateClientSchema>) {
  const existing = await prisma.client.findFirst({
    where: { AND: [idOrCode(idOrClientCode), user.role === "client" ? { id: { in: user.clientId ? [user.clientId] : [] } } : {}] },
  })
  if (!existing) throw notFound("Client")
  const id = existing.id

  return prisma.$transaction(async (tx) => {
    const client = await tx.client.update({ where: { id }, data: input })
    const before = toClientDto(existing) as Record<string, unknown>
    const after = toClientDto(client) as Record<string, unknown>
    const keys = Object.keys(input)
    const changes = diff(
      Object.fromEntries(keys.map((k) => [k, before[k]])),
      Object.fromEntries(keys.map((k) => [k, after[k]])),
    )
    if (changes.changed.length) {
      await recordAudit(tx, {
        userId: user.id,
        action: user.role === "client" ? "Client updated own profile" : "Client updated",
        category: "Client",
        recordType: "Client",
        recordId: id,
        before: changes.before,
        after: changes.after,
      })
    }
    return toClientDto(client)
  })
}
