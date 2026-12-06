import type { Client } from "@/types/client"
import type {
  DryLog,
  DryLogContent,
  DryLogLevel,
  DryLogRoom,
  EnvironmentReading,
  MoistureReading,
} from "@/types/dryLog"
import type { Job } from "@/types/job"

let counter = 0
/** Unique id for new levels, rooms and rows. */
export const newId = (prefix: string) =>
  `${prefix}-${Date.now().toString(36)}-${(counter++).toString(36)}`

export const todayIso = () => new Date().toISOString().slice(0, 10)

/** "2025-12-15" → "Dec 15, 2025". Returns "" for empty input. */
export const formatLogDate = (iso: string) =>
  iso
    ? new Date(`${iso}T00:00:00`).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : ""

/** The day after `iso`, or today when `iso` is empty. */
export const nextDay = (iso: string) => {
  if (!iso) return todayIso()
  const date = new Date(`${iso}T00:00:00`)
  date.setDate(date.getDate() + 1)
  const pad = (value: number) => String(value).padStart(2, "0")
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** "10" and "14" → "10% - 14% WME". */
export const formatGoal = (min: string, max: string) =>
  min && max ? `${min}% - ${max}% WME` : min || max ? `${min || max}% WME` : ""

export const formatMitigationDates = (start: string, end: string) =>
  [formatLogDate(start), formatLogDate(end)].filter(Boolean).join(" - ")

/** Appends a unit to a reading, skipping empty cells: ("42", "°F") → "42°F". */
export const withUnit = (value: string, unit: string) =>
  value.trim() ? `${value.trim()}${unit}` : ""

export const blankEnvironmentRow = (
  previous?: EnvironmentReading,
): EnvironmentReading => ({
  id: newId("env"),
  date: nextDay(previous?.date ?? ""),
  outsideTemp: "",
  outsideRh: "",
  insideTemp: "",
  insideRh: "",
  insideGpp: "",
  dehumidifierStatus: previous?.dehumidifierStatus ?? "Active (Drying Phase)",
})

export const blankMoistureRow = (previous?: MoistureReading): MoistureReading => ({
  id: newId("mst"),
  date: nextDay(previous?.date ?? ""),
  material: previous?.material ?? "",
  moisture: "",
  status: "",
})

export const blankRoom = (name: string): DryLogRoom => ({
  id: newId("room"),
  name,
  equipment: "",
  environment: [],
  moisture: [],
})

export const blankLevel = (name: string): DryLogLevel => ({
  id: newId("lvl"),
  name,
  rooms: [],
})

/** Starts a dry log for a job, pre-filling client details from the job. */
export function createDryLog(job: Job, client: Client | undefined, user: string): DryLog {
  const now = new Date().toISOString()
  return {
    jobId: job.id,
    content: {
      info: {
        insuredName: job.client,
        claimNumber: job.claim,
        homePhone: job.phone,
        policyNumber: client?.policy ?? "",
        propertyAddress: job.address,
        leadTechnician: job.technicians.split(",")[0]?.trim() ?? "",
        mitigationStart: "",
        mitigationEnd: "",
        goalMin: "10",
        goalMax: "14",
      },
      levels: [],
    },
    updatedAt: now,
    updatedBy: user,
    versions: [],
  }
}

export const sameContent = (a: DryLogContent, b: DryLogContent) =>
  JSON.stringify(a) === JSON.stringify(b)

export const countReadings = (content: DryLogContent) =>
  content.levels.reduce(
    (totals, level) => {
      for (const room of level.rooms) {
        totals.rooms += 1
        totals.readings += room.environment.length + room.moisture.length
      }
      return totals
    },
    { levels: content.levels.length, rooms: 0, readings: 0 },
  )
