export type EstimateStatus = "Draft" | "Sent to Client/Insurance" | "Pending Payment" | "Paid in Full" | "Partially Paid"

export type Estimate = {
  id: string
  jobId: string
  client: string
  date: string
  scope: string
  amount: number
  paid: number
  recipient: string
  status: EstimateStatus
  updated: string
}
