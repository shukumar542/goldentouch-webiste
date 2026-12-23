export type CalendarEvent = {
  id: string
  title: string
  jobId: string
  client: string
  address: string
  scope: string
  /** Calendar day, "YYYY-MM-DD" */
  date: string
  start: string
  end: string
  manager: string
  technicians: string
  subcontractors: string
  adjuster: string
  notes: string
  type: "Inspection" | "Restoration" | "Follow-up" | "Other"
  notification: "Not sent" | "Sent in app"
}
