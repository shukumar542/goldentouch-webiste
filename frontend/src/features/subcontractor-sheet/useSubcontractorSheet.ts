import { useCallback, useEffect, useState } from "react"
import { api, errorMessage } from "@/api/client"
import { toSheet } from "@/api/adapters"
import type { ApiSheet } from "@/api/types"
import type { Subcontractor } from "@/types/subcontractor"
import type { SubcontractorPurchase, SubcontractorReceipt } from "@/types/subcontractorSheet"
import { uploadEach } from "@/lib/uploadFiles"

/**
 * Subcontractor purchase spreadsheet, backed by /subcontractor-sheet.
 * The server reads each receipt (simulated OCR for now) and returns its rows.
 */
export function useSubcontractorSheet({ enabled, onError }: { enabled: boolean; onError?: (message: string) => void }) {
  const [receipts, setReceipts] = useState<SubcontractorReceipt[]>([])
  const [purchases, setPurchases] = useState<SubcontractorPurchase[]>([])

  const reload = useCallback(async () => {
    const sheet = toSheet(await api.get<ApiSheet>("/subcontractor-sheet"))
    setReceipts(sheet.receipts)
    setPurchases(sheet.purchases)
  }, [])

  useEffect(() => {
    if (enabled) reload().catch((error) => onError?.(errorMessage(error)))
  }, [enabled, reload]) // eslint-disable-line react-hooks/exhaustive-deps

  /** Shows each file as "Reading" while the server reads it, then adds its rows. */
  const uploadReceipts = (subcontractor: Subcontractor, files: File[]) => {
    const placeholders: SubcontractorReceipt[] = files.map((file, index) => ({
      id: `uploading-${Date.now()}-${index}`,
      subcontractorId: subcontractor.id,
      fileName: file.name,
      store: "",
      purchaseDate: new Date().toISOString().slice(0, 10),
      status: "Reading",
    }))
    setReceipts((current) => [...placeholders, ...current])
    uploadEach(files, (file) => {
      const form = new FormData()
      form.append("subcontractor", subcontractor.id)
      form.append("files", file)
      return api.upload<ApiSheet>("/subcontractor-sheet/receipts", form)
    })
      .then((results) => {
        const added = results.map(toSheet)
        setReceipts((current) => [
          ...added.flatMap((sheet) => sheet.receipts),
          ...current.filter((r) => !placeholders.includes(r)),
        ])
        setPurchases((current) => [...added.flatMap((sheet) => sheet.purchases), ...current])
      })
      .catch((error) => {
        setReceipts((current) => current.filter((r) => !placeholders.includes(r)))
        onError?.(errorMessage(error))
      })
  }

  const setPurchaseJob = (purchaseId: string, jobId: string) => {
    const previous = purchases.find((p) => p.id === purchaseId)?.jobId ?? ""
    const apply = (value: string) => setPurchases((current) => current.map((p) => (p.id === purchaseId ? { ...p, jobId: value } : p)))
    apply(jobId)
    api.patch(`/subcontractor-sheet/purchases/${purchaseId}`, { job: jobId }).catch((error) => {
      apply(previous)
      onError?.(errorMessage(error))
    })
  }

  return { receipts, purchases, uploadReceipts, setPurchaseJob, reload }
}

export type SubcontractorSheetState = ReturnType<typeof useSubcontractorSheet>
