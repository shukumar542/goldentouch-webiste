export type PaymentTier = {
  label: string
  percent: number
  paid: boolean
  date: string
  notes: string
}

export type Subcontractor = {
  id: string
  name: string
  trade: string
  phone: string
  email: string
  status: string
  contractTotal: number
  jobIds: string[]
  tiers: PaymentTier[]
}
