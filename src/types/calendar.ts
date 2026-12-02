export type CalendarEvent = {
  id: string
  title: string
  jobId: string
  client: string
  address: string
  scope: string
  date: number
  start: string
  end: string
  manager: string
  technicians: string
  subcontractors: string
  adjuster: string
  notes: string
  type: "Inspection" | "Restoration" | "Follow-up" | "Other"
  notification: "Not sent" | "Simulated sent"
}
