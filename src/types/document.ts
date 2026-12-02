export type DocumentStatus = "Draft" | "Sent" | "Viewed" | "Signed" | "Signed & Completed"

export type VaultDocument = {
  id: string
  name: string
  client: string
  jobId: string
  template: string
  created: string
  sent: string
  recipient: string
  status: DocumentStatus
  content: string
  updated: string
}
