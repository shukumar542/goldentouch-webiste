/** One receipt a subcontractor uploaded. Store and date are read from the receipt. */
export type SubcontractorReceipt = {
  id: string
  subcontractorId: string
  fileName: string
  store: string
  /** Purchase date printed on the receipt, ISO `YYYY-MM-DD`. */
  purchaseDate: string
  /** "Reading" while the receipt is being scanned, "Read" once its lines exist. */
  status: "Reading" | "Read"
  previewUrl?: string
}

/** One purchased item (a line on a receipt). Every line becomes a spreadsheet row. */
export type SubcontractorPurchase = {
  id: string
  receiptId: string
  subcontractorId: string
  item: string
  quantity: number
  unitPrice: number
  /** Job number typed in manually by the user; empty when not linked. */
  jobId: string
}
