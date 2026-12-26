/** Response shapes of the backend (see backend/src/modules/*). Only fields the UI uses. */
export type ApiRole = "admin" | "office_staff" | "technician" | "subcontractor" | "client"
export type Ref = { id: string; name: string }

export type ApiUser = {
  id: string
  name: string
  initials: string
  email: string
  role: ApiRole
  status: "active" | "inactive"
  phone: string | null
  client: { id: string; code?: string; name?: string } | null
  subcontractor: { id: string; code?: string; name?: string } | null
  lastLoginAt: string | null
}

export type ApiJob = {
  id: string
  jobNumber: string
  client: { id: string; code: string; name: string; phone: string; email: string }
  address: string
  claimNumber: string
  carrier: string
  type: "Water" | "Fire" | "Mold" | "Storm"
  priority: "Low" | "Normal" | "High" | "Urgent"
  stage: { id: string; name: string; isFinal: boolean }
  daysInStage: number
  scheduledDate: string | null
  manager: Ref | null
  technicians: Ref[]
  subcontractors: { id: string; code: string; name: string; status: string; outstanding?: number }[]
  description: string
  customFields: Record<string, string>
  estimate?: number
  paid?: number
  updatedAt: string
}

export type ApiClient = {
  id: string
  code: string
  name: string
  phone: string
  alternatePhone: string
  email: string
  address: string
  billingAddress: string
  carrier: string
  policyNumber: string
  claimNumber: string
  deductible: number
  coverage: number
  adjusterName: string
  adjusterPhone: string
  adjusterEmail: string
  notes: string
  customFields?: Record<string, string>
  updatedAt: string
}

export type ApiStage = { id: string; name: string; position: number; isFinal: boolean }

export type ApiDocumentTemplate = {
  id: string
  name: string
  body: string
  fields: number
  updatedAt: string
}

export type ApiEstimate = {
  id: string
  code: string
  jobId: string
  jobNumber: string
  client: Ref
  date: string
  scope: string
  amount: number
  paid: number
  recipient: string
  status: string
  serviceType?: string | null
  updatedAt: string
  lineItems?: { description: string; quantity: number; unit: string; unitPrice: number; total: number }[]
  customFields?: Record<string, string>
}

export type ApiSubcontractor = {
  id: string
  code: string
  name: string
  trade: string
  phone: string
  email: string
  status: string
  contractTotal: number
  tiers: { label: string; percent: number; paid: boolean; paidDate: string | null; notes: string }[]
  jobs: { id: string; jobNumber: string }[]
}

export type ApiPhoto = {
  id: string
  jobNumber: string
  client: string
  category: string
  url: string | null
  caption: string
  author: string
  createdAt: string
}

export type ApiDocument = {
  id: string
  code: string
  name: string
  jobNumber: string
  client: { id: string; name: string; email: string }
  template: string
  content: string
  recipient: string
  status: string
  sentAt: string | null
  createdAt: string
  updatedAt: string
}

export type ApiTemplate = { id: string; name: string; body: string; fields: number; updatedAt: string }

export type ApiEvent = {
  id: string
  title: string
  jobNumber: string
  client: Ref
  address: string
  scope: string
  notes: string
  startsAt: string
  endsAt: string
  type: "Inspection" | "Restoration" | "Follow-up" | "Other"
  adjuster: string
  manager: Ref | null
  technicians: Ref[]
  subcontractors: { id: string; code: string; name: string }[]
  notificationSentAt: string | null
}

export type ApiResource = {
  jobNumber: string
  equipment: { id: string; name: string; quantity: number; daysUsed: number; dailyCost: number }[]
  materials: { id: string; category: string; subCategory: string; quantity: number; unit: string; unitCost: number }[]
  vehicles: { id: string; name: string; daysUsed?: number; dailyCost?: number }[]
  receipts?: {
    id: string
    fileName: string
    fileType: string | null
    previewUrl: string | null
    store: string
    date: string | null
    status: string
    lines: { id: string; item: string; store: string; quantity: number; unitPrice: number; paidAmount: number; pendingAmount: number }[]
  }[]
}

export type ApiAuditLog = {
  id: string
  action: string
  category: string
  recordLabel?: string
  user: Ref | null
  createdAt: string
}

export type ApiNotification = { id: string; title: string; message: string; read: boolean; createdAt: string }

export type ApiCustomField = { id: string; label: string; type: string; required: boolean; recordType: string; options: string[] }

export type ApiSheet = {
  receipts: { id: string; subcontractorCode: string; fileName: string; store: string; purchaseDate: string; status: "Reading" | "Read"; previewUrl: string | null }[]
  purchases: { id: string; receiptId: string; subcontractorId: string; item: string; quantity: number; unitPrice: number; jobNumber: string }[]
}

export type ApiDryLog = {
  jobId: string
  content: unknown
  updatedAt: string
  updatedBy: string
  versions: { id: string; savedAt: string; savedBy: string; note: string; content: unknown }[]
}
