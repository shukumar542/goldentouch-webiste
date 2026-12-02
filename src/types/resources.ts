export type EquipmentItem = {
  id: string
  name: string
  quantity: number
  daysUsed: number
  dailyCost: number
}

export type MaterialItem = {
  id: string
  category: "Mitigation" | "Rebuild" | "Tools" | "Contents" | "Cleaning" | "Other"
  subCategory: string
  quantity: number
  unit: string
  unitCost: number
}

export type VehicleItem = {
  id: string
  name: string
  daysUsed?: number
  dailyCost?: number
}

export type ReceiptLine = {
  id: string
  item: string
  store: string
  quantity: number
  unitPrice: number
  paidAmount: number
  pendingAmount: number
}

export type ReceiptRecord = {
  id: string
  fileName: string
  store: string
  date: string
  lines: ReceiptLine[]
  status: "Processing" | "Ready for review" | "Saved"
  previewUrl?: string
  fileType?: string
}

export type JobResourceRecord = {
  jobId: string
  equipment: EquipmentItem[]
  materials: MaterialItem[]
  vehicles: VehicleItem[]
  receipts: ReceiptRecord[]
}
