import { BRAND_LOGO_URL } from "@/constants/brand"
import {
  formatGoal,
  formatLogDate,
  formatMitigationDates,
  withUnit,
} from "@/lib/dryLog"
import type { DryLogContent } from "@/types/dryLog"

/** Company details printed on every report (logo: public/logo.jpg). */
export const REPORT_COMPANY = {
  name: "GOLDEN TOUCH RESTORATION",
  title: "DAILY DRYING LOGS",
  subtitle: "Comprehensive Structural Moisture Monitoring Report",
  logoUrl: BRAND_LOGO_URL as string | null,
}

export const ENV_HEADERS = [
  "Date",
  "Outside Temp",
  "Outside RH",
  "Inside Temp",
  "Inside RH",
  "Inside GPP",
  "Dehumidifier Status",
]

export const MOISTURE_HEADERS = ["Date", "Material / Surface", "Moisture (% WME)", "Drying Status"]

export type ReportRoom = {
  title: string
  equipment: string
  environment: string[][]
  moisture: string[][]
}

export type ReportModel = {
  details: [string, string][]
  levels: { heading: string; rooms: ReportRoom[] }[]
  fileBase: string
}

const byDate = <T extends { date: string }>(rows: T[]) =>
  [...rows].sort((a, b) => a.date.localeCompare(b.date))

/**
 * One description of the report used by the on-screen preview, the PDF and the
 * Word export, so all three always match. Layout (A): every room shows its own
 * environmental table and moisture table, grouped by level.
 */
export function buildReport(content: DryLogContent): ReportModel {
  const { info } = content
  return {
    details: [
      ["Insured", info.insuredName],
      ["Claim Number", info.claimNumber],
      ["Home Phone", info.homePhone],
      ["Policy Number", info.policyNumber],
      ["Property Address", info.propertyAddress],
      ["Lead Technician", info.leadTechnician],
      ["Mitigation Dates", formatMitigationDates(info.mitigationStart, info.mitigationEnd)],
      ["Drying Goal", formatGoal(info.goalMin, info.goalMax)],
    ],
    levels: content.levels.map((level) => ({
      heading: `${(level.name || "Unnamed level").toUpperCase()} — INDIVIDUAL ROOM DRY LOGS`,
      rooms: level.rooms.map((room, index) => ({
        title: `Room ${index + 1}: ${room.name || "Unnamed room"}`,
        equipment: room.equipment,
        environment: byDate(room.environment).map((row) => [
          formatLogDate(row.date),
          withUnit(row.outsideTemp, "°F"),
          withUnit(row.outsideRh, "%"),
          withUnit(row.insideTemp, "°F"),
          withUnit(row.insideRh, "%"),
          withUnit(row.insideGpp, " GPP"),
          row.dehumidifierStatus,
        ]),
        moisture: byDate(room.moisture).map((row) => [
          formatLogDate(row.date),
          row.material,
          withUnit(row.moisture, "%"),
          row.status,
        ]),
      })),
    })),
    fileBase: `Dry-Log-${(info.insuredName || "report").replace(/[^A-Za-z0-9]+/g, "-")}-${info.claimNumber.replace(/[^A-Za-z0-9]+/g, "-") || "claim"}`,
  }
}

export function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
