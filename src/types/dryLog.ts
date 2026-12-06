/**
 * Daily drying log for one job: client info, then levels → rooms, and per room
 * an environmental (psychrometric) table and a moisture table. One per job.
 * Readings are kept as entered text so technicians can leave a cell blank.
 */

export type EnvironmentReading = {
  id: string
  /** ISO `YYYY-MM-DD`. */
  date: string
  /** °F */
  outsideTemp: string
  /** % RH */
  outsideRh: string
  /** °F */
  insideTemp: string
  /** % RH */
  insideRh: string
  /** Grains per pound. */
  insideGpp: string
  dehumidifierStatus: string
}

export type MoistureReading = {
  id: string
  /** ISO `YYYY-MM-DD`. */
  date: string
  material: string
  /** % WME */
  moisture: string
  /** Entered by the technician: picked from the list or typed. */
  status: string
}

export type DryLogRoom = {
  id: string
  name: string
  equipment: string
  environment: EnvironmentReading[]
  moisture: MoistureReading[]
}

export type DryLogLevel = {
  id: string
  name: string
  rooms: DryLogRoom[]
}

export type DryLogInfo = {
  insuredName: string
  claimNumber: string
  homePhone: string
  policyNumber: string
  propertyAddress: string
  leadTechnician: string
  /** ISO `YYYY-MM-DD` or "". */
  mitigationStart: string
  mitigationEnd: string
  /** Drying goal range in % WME, e.g. 10 – 14. */
  goalMin: string
  goalMax: string
}

export type DryLogContent = {
  info: DryLogInfo
  levels: DryLogLevel[]
}

/** A saved snapshot, kept for history and restore. */
export type DryLogVersion = {
  id: string
  /** ISO timestamp. */
  savedAt: string
  savedBy: string
  note: string
  content: DryLogContent
}

export type DryLog = {
  jobId: string
  content: DryLogContent
  /** ISO timestamp of the last auto-save. */
  updatedAt: string
  updatedBy: string
  /** Newest first. */
  versions: DryLogVersion[]
}
