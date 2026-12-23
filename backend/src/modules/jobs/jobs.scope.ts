import type { Prisma } from "../../generated/prisma/client.js"
import type { AuthUser } from "../../types/express.js"

const NOTHING: Prisma.JobWhereInput = { id: { in: [] } }

/**
 * Which jobs a user may see (docs/03-permissions.md → "Data scope").
 * Always AND this into job queries; a job outside the scope is reported as 404.
 */
export function jobScope(user: AuthUser): Prisma.JobWhereInput {
  switch (user.role) {
    case "admin":
    case "office_staff":
      return {}
    case "technician":
      return { technicians: { some: { userId: user.id } } }
    case "subcontractor":
      return user.subcontractorId ? { subcontractors: { some: { subcontractorId: user.subcontractorId } } } : NOTHING
    case "client":
      return user.clientId ? { clientId: user.clientId } : NOTHING
  }
}
