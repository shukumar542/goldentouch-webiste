import { useState } from "react"
import {
  seedSubcontractorPurchases,
  seedSubcontractorReceipts,
} from "@/data/subcontractorPurchases"
import { readReceipt } from "@/lib/receiptReader"
import type { Subcontractor } from "@/types/subcontractor"
import type {
  SubcontractorPurchase,
  SubcontractorReceipt,
} from "@/types/subcontractorSheet"

const todayIso = () => new Date().toISOString().slice(0, 10)

/** State and actions for the subcontractor purchase spreadsheet. */
export function useSubcontractorSheet() {
  const [receipts, setReceipts] = useState<SubcontractorReceipt[]>(
    seedSubcontractorReceipts,
  )
  const [purchases, setPurchases] = useState<SubcontractorPurchase[]>(
    seedSubcontractorPurchases,
  )

  /** Adds each file as a receipt, reads it, then appends its lines as rows. */
  const uploadReceipts = (subcontractor: Subcontractor, files: File[]) => {
    files.forEach((file, fileIndex) => {
      const id = `RC-${Date.now()}-${fileIndex}`
      setReceipts((current) => [
        {
          id,
          subcontractorId: subcontractor.id,
          fileName: file.name,
          store: "",
          purchaseDate: todayIso(),
          status: "Reading",
          previewUrl: URL.createObjectURL(file),
        },
        ...current,
      ])
      void readReceipt(file.name, subcontractor.trade, todayIso()).then(
        (result) => {
          setReceipts((current) =>
            current.map((receipt) =>
              receipt.id === id
                ? {
                    ...receipt,
                    store: result.store,
                    purchaseDate: result.purchaseDate,
                    status: "Read",
                  }
                : receipt,
            ),
          )
          setPurchases((current) => [
            ...result.lines.map((line, index) => ({
              id: `${id}-${index + 1}`,
              receiptId: id,
              subcontractorId: subcontractor.id,
              item: line.item,
              quantity: line.quantity,
              unitPrice: line.unitPrice,
              jobId: "",
            })),
            ...current,
          ])
        },
      )
    })
  }

  const setPurchaseJob = (purchaseId: string, jobId: string) =>
    setPurchases((current) =>
      current.map((purchase) =>
        purchase.id === purchaseId ? { ...purchase, jobId } : purchase,
      ),
    )

  return { receipts, purchases, uploadReceipts, setPurchaseJob }
}

export type SubcontractorSheetState = ReturnType<typeof useSubcontractorSheet>
