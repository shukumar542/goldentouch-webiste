import type { User } from "../../generated/prisma/client.js"

type UserWithLinks = User & {
  client?: { id: string; code: string; name: string } | null
  subcontractor?: { id: string; code: string; name: string } | null
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("")

/** Public shape of a user — never includes the password hash or token version. */
export function toUserDto(user: UserWithLinks) {
  return {
    id: user.id,
    name: user.name,
    initials: initials(user.name),
    email: user.email,
    role: user.role,
    status: user.status,
    phone: user.phone,
    client: user.client ? { id: user.client.id, code: user.client.code, name: user.client.name } : user.clientId ? { id: user.clientId } : null,
    subcontractor: user.subcontractor
      ? { id: user.subcontractor.id, code: user.subcontractor.code, name: user.subcontractor.name }
      : user.subcontractorId
        ? { id: user.subcontractorId }
        : null,
    lastLoginAt: user.lastLoginAt,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  }
}

export const userLinksInclude = {
  client: { select: { id: true, code: true, name: true } },
  subcontractor: { select: { id: true, code: true, name: true } },
} as const
