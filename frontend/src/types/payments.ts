/** Services a job is paid for; estimates and cheques are assigned to one of these. */
export const SERVICE_TYPES = ["Mitigation", "Packout", "Debris Removal", "Asbestos", "Rebuild", "Repair", "Mold"] as const
export type ServiceType = (typeof SERVICE_TYPES)[number]

/** A cheque (or other payment) received for a job. */
export type JobPayment = {
  id: string
  serviceType: ServiceType
  /** Rebuild only: Payment 1, 2, … */
  installment: number | null
  amount: number
  chequeNumber: string
  /** "YYYY-MM-DD" or null */
  chequeDate: string | null
  payer: string
  notes: string
  fileName: string | null
  fileType: string | null
  /** Signed link to the scanned cheque. */
  fileUrl?: string
  createdAt: string
}

/** One row of the payment tracker. */
export type ServiceLedger = {
  serviceType: ServiceType
  /** Null until an estimate for the service exists or an amount is typed in. */
  amountDue: number | null
  amountSource: "estimate" | "manual" | "none"
  /** Sum of the job's estimates for this service. */
  estimateTotal: number | null
  estimates: string[]
  received: number
  remaining: number | null
  notes: string
  paymentCount: number
}

export type JobPayments = {
  jobId: string
  jobNumber: string
  services: ServiceLedger[]
  payments: JobPayment[]
  totals: { amountDue: number; received: number; remaining: number }
}

/** What the user confirmed in the scan dialog. */
export type PaymentInput = {
  serviceType: ServiceType
  amount: number
  installment?: number | null
  chequeNumber: string
  chequeDate: string
  payer: string
  notes: string
}

/** A recorded cheque that looks like the one being saved. */
export type DuplicateCheque = {
  id: string
  jobNumber: string
  serviceType: string
  amount: number
  chequeNumber: string
  recordedAt: string
  sameFile: boolean
}
