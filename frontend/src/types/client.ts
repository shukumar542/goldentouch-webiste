export type Client = {
  id: string
  name: string
  phone: string
  alternatePhone: string
  email: string
  address: string
  billingAddress: string
  carrier: string
  policy: string
  claim: string
  deductible: number
  coverage: number
  adjuster: string
  adjusterPhone: string
  adjusterEmail: string
  notes: string
  lastActivity: string
  /** ISO time of the last change, for "this week" counts. */
  updatedAt?: string
  /** Values for Settings → Custom fields (Client), keyed by field id. */
  customFields?: Record<string, string>
}
