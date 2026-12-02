export type CustomFieldDefinition = {
  id: string
  label: string
  type: "Text" | "Number" | "Date" | "Dropdown"
  required: boolean
  recordType: "Job" | "Client" | "Estimate"
}

export type AuditEntry = {
  id: string
  action: string
  user: string
  timestamp: string
  record: string
  type: string
}
