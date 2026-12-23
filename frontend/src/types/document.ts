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

/** Placeholders a template can use; they are filled from the job when a document is generated. */
export const TEMPLATE_FIELDS = ["Client_Name", "Property_Address", "Claim_Number", "Estimate_Total"] as const

export type DocumentTemplate = {
  id: string
  name: string
  /** Text with {{Client_Name}}-style placeholders */
  body: string
  fields: number
  updated: string
}
