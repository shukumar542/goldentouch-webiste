export type Stage = string

export type JobType = "Water" | "Fire" | "Mold" | "Storm"

export type Priority = "Low" | "Normal" | "High" | "Urgent"

export type ViewMode = "kanban" | "table" | "calendar"

export type Job = {
  id: string
  client: string
  phone: string
  address: string
  claim: string
  carrier: string
  type: JobType
  priority: Priority
  stage: Stage
  estimate: number
  paid: number
  subcontractor: string
  subStatus: string
  subOutstanding: number
  days: number
  scheduled: string
  manager: string
  technicians: string
  description: string
  updated: string
  /** ISO time of the last change, for "this week" counts. */
  updatedAt?: string
  customFields?: Record<string, string>
}
