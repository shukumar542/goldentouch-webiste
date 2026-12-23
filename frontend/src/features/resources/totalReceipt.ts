import type { ReceiptRecord } from "@/types/resources"

export function totalReceipt(receipt: ReceiptRecord) {
  return receipt.lines.reduce(
    (sum, line) => sum + line.quantity * line.unitPrice,
    0,
  )
}
