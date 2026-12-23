/**
 * Calendar day helpers. A calendar day is an ISO date string ("2026-12-23"),
 * a business wall-clock date with no time zone (the API stores wall-clock times as UTC).
 */

const pad = (n: number) => String(n).padStart(2, "0")

/** Date → "YYYY-MM-DD" using its UTC fields. */
export const toDay = (date: Date) =>
  `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`

/** "YYYY-MM-DD" → Date at UTC midnight. */
export const fromDay = (day: string) => {
  const [y, m, d] = day.split("-").map(Number)
  return new Date(Date.UTC(y, m - 1, d))
}

/** Today on the user's own clock. */
export const today = () => {
  const now = new Date()
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

export const addDays = (day: string, count: number) => {
  const date = fromDay(day)
  date.setUTCDate(date.getUTCDate() + count)
  return toDay(date)
}

export const addMonths = (day: string, count: number) => {
  const date = fromDay(day)
  const target = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + count, 1))
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate()
  target.setUTCDate(Math.min(date.getUTCDate(), lastDay))
  return toDay(target)
}

/** Monday of the week that contains the day. */
export const startOfWeek = (day: string) => {
  const weekday = fromDay(day).getUTCDay() // 0 = Sunday
  return addDays(day, weekday === 0 ? -6 : 1 - weekday)
}

/** Monday..Sunday (or the first `length` days) of the day's week. */
export const weekOf = (day: string, length = 7) =>
  Array.from({ length }, (_, index) => addDays(startOfWeek(day), index))

/** 6 rows × 7 days (Sunday first) covering the day's month. */
export const monthGrid = (day: string) => {
  const first = fromDay(day)
  first.setUTCDate(1)
  const start = addDays(toDay(first), -first.getUTCDay())
  return Array.from({ length: 42 }, (_, index) => addDays(start, index))
}

export const sameMonth = (a: string, b: string) => a.slice(0, 7) === b.slice(0, 7)

const fmt = (day: string, options: Intl.DateTimeFormatOptions) =>
  fromDay(day).toLocaleDateString("en-US", { ...options, timeZone: "UTC" })

/** "December 2026" */
export const monthLabel = (day: string) => fmt(day, { month: "long", year: "numeric" })
/** "Dec 21 – 27, 2026" or "Dec 28, 2026 – Jan 3, 2027" */
export const weekLabel = (day: string) => {
  const [first, last] = [startOfWeek(day), addDays(startOfWeek(day), 6)]
  if (first.slice(0, 4) !== last.slice(0, 4))
    return `${fmt(first, { month: "short", day: "numeric", year: "numeric" })} – ${fmt(last, { month: "short", day: "numeric", year: "numeric" })}`
  if (sameMonth(first, last))
    return `${fmt(first, { month: "short", day: "numeric" })} – ${fromDay(last).getUTCDate()}, ${last.slice(0, 4)}`
  return `${fmt(first, { month: "short", day: "numeric" })} – ${fmt(last, { month: "short", day: "numeric" })}, ${last.slice(0, 4)}`
}
/** "Wednesday, December 23, 2026" */
export const longDate = (day: string) =>
  fmt(day, { weekday: "long", month: "long", day: "numeric", year: "numeric" })
/** "Wednesday" */
export const weekdayName = (day: string, style: "long" | "short" = "long") => fmt(day, { weekday: style })
/** "Dec 23" */
export const shortDate = (day: string) => fmt(day, { month: "short", day: "numeric" })
/** "DEC" */
export const monthShort = (day: string) => fmt(day, { month: "short" }).toUpperCase()
export const dayOfMonth = (day: string) => fromDay(day).getUTCDate()

/** "9:00 AM" → minutes after midnight (NaN when it can't be read). */
export const minutesOf = (time: string) => {
  const match = /(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?/i.exec(time.trim())
  if (!match) return Number.NaN
  let hours = Number(match[1]) % 12
  if (match[3]?.toUpperCase() === "PM") hours += 12
  if (!match[3] && Number(match[1]) >= 12) hours = Number(match[1])
  return hours * 60 + Number(match[2] ?? 0)
}

/** "9:00 AM" ↔ "09:00" for <input type="time"> */
export const to24h = (time: string) => {
  const minutes = minutesOf(time)
  if (Number.isNaN(minutes)) return ""
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`
}
export const from24h = (value: string) => {
  const [h, m] = value.split(":").map(Number)
  if (Number.isNaN(h)) return ""
  return `${h % 12 || 12}:${pad(m || 0)} ${h >= 12 ? "PM" : "AM"}`
}

/** "Dec 23, 2026" (a screen date) → "2026-12-23", or null when it isn't a date. */
export const dayFromDisplay = (value: string) => {
  if (/^\d{4}-\d{2}-\d{2}/.test(value)) return value.slice(0, 10)
  const time = Date.parse(`${value} UTC`)
  return Number.isNaN(time) ? null : toDay(new Date(time))
}

/** "2026-12-23" → "Dec 23, 2026" */
export const displayDay = (day: string) => fmt(day, { month: "short", day: "numeric", year: "numeric" })
