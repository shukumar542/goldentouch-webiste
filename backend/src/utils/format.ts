import type { Prisma } from "../generated/prisma/client.js"

type Decimal = Prisma.Decimal

/** Money columns are DECIMAL(12,2); the API returns them as numbers. */
export const money = (value: Decimal | number | null | undefined) => (value == null ? 0 : Number(value))

/** DATE columns → "YYYY-MM-DD". */
export const isoDate = (value: Date | null | undefined) => (value ? value.toISOString().slice(0, 10) : null)

export const JOB_PREFIX = "GTR-"
export const formatJobNumber = (number: number) => `${JOB_PREFIX}${number}`

/** "GTR-1048" or "1048" → 1048; anything else → null. */
export function parseJobNumber(value: string) {
  const match = /^(?:gtr-)?(\d{1,9})$/i.exec(value.trim())
  return match ? Number(match[1]) : null
}

/** Next code like CL-2413 / SUB-106 from the existing codes. */
export function nextCode(prefix: string, existing: string[], start: number) {
  const numbers = existing.map((code) => Number(code.slice(prefix.length))).filter(Number.isFinite)
  return `${prefix}${numbers.length ? Math.max(...numbers) + 1 : start}`
}
