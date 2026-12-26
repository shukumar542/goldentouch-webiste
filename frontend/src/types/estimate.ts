import type { ServiceType } from "@/types/payments"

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
  /** Service the estimate covers; the job payment tracker takes its amount to be paid from it. */
  serviceType?: ServiceType | null
  updated: string
  /** Saved line items; the amount is their total. */
  lineItems?: EstimateLineItem[]
  /** Values for Settings → Custom fields (Estimate), keyed by field id. */
  customFields?: Record<string, string>
}

export type EstimateLineItem = {
  description: string
  quantity: number
  unit: string
  unitPrice: number
}
