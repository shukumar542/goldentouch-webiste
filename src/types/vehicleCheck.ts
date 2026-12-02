export type CheckFrequency = "Daily" | "Weekly" | "Monthly"

/** A checklist column, e.g. "Fuel level" under DAILY CHECK. Admins can add more. */
export type VehicleCheckItem = {
  id: string
  label: string
  frequency: CheckFrequency
}

/** Result of one check cell. A cell without a result has not been checked yet. */
export type CheckResult = "ok" | "issue"

/** One spreadsheet row: one vehicle checked by one person on one date. */
export type VehicleCheckEntry = {
  id: string
  /** ISO `YYYY-MM-DD`. */
  date: string
  vehicle: string
  checkedBy: string
  /** Keyed by `VehicleCheckItem.id`. */
  results: Record<string, CheckResult>
  /** Monthly check, ISO `YYYY-MM-DD` or "". */
  lastServiceDate: string
  notes: string
}
