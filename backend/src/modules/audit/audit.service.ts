import type { Db } from "../../lib/prisma.js"
import type { Prisma } from "../../generated/prisma/client.js"

export type AuditEntry = {
  userId: string | null
  action: string
  category: string
  recordType: string
  recordId: string
  before?: Prisma.InputJsonValue
  after?: Prisma.InputJsonValue
}

/** Every write in the services calls this inside the same transaction. */
export function recordAudit(db: Db, entry: AuditEntry) {
  return db.auditLog.create({ data: entry })
}

/** Keeps only the keys whose values differ, for compact before/after snapshots. */
export function diff(before: Record<string, unknown>, after: Record<string, unknown>) {
  const changed = Object.keys(after).filter((key) => JSON.stringify(before[key]) !== JSON.stringify(after[key]))
  const pick = (source: Record<string, unknown>) =>
    Object.fromEntries(changed.map((key) => [key, source[key] ?? null])) as Prisma.InputJsonObject
  return { changed, before: pick(before), after: pick(after) }
}
