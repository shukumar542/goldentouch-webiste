import { useCallback, useEffect, useState } from "react"
import { api, ApiError, errorMessage, fileUrl } from "@/api/client"
import { shrinkImage } from "@/lib/uploadFiles"
import type { DuplicateCheque, JobPayments, PaymentInput, ServiceType } from "@/types/payments"

const withFileLinks = (data: JobPayments): JobPayments => ({
  ...data,
  payments: data.payments.map((payment) => ({ ...payment, fileUrl: fileUrl(payment.fileUrl) })),
})

export type SaveResult = { ok: true } | { ok: false; duplicates?: DuplicateCheque[]; message: string }

/** The payment tracker of one job (/job-payments/:job): cheques per service and balances. */
export function useJobPayments(jobId: string, onError: (message: string) => void) {
  const [data, setData] = useState<JobPayments | null>(null)
  const [failed, setFailed] = useState(false)

  const load = useCallback(async () => {
    setFailed(false)
    try {
      setData(withFileLinks(await api.get<JobPayments>(`/job-payments/${jobId}`)))
    } catch (error) {
      setFailed(true)
      onError(errorMessage(error))
    }
  }, [jobId]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    setData(null)
    void load()
  }, [load])

  /** Saves a reviewed cheque. A likely duplicate comes back as `duplicates` unless allowDuplicate is set. */
  const record = async (input: PaymentInput, file: File | null, allowDuplicate = false): Promise<SaveResult> => {
    const form = new FormData()
    form.set("serviceType", input.serviceType)
    form.set("amount", String(input.amount))
    if (input.serviceType === "Rebuild" && input.installment) form.set("installment", String(input.installment))
    form.set("chequeNumber", input.chequeNumber)
    form.set("chequeDate", input.chequeDate)
    form.set("payer", input.payer)
    form.set("notes", input.notes)
    if (allowDuplicate) form.set("allowDuplicate", "true")
    if (file) form.set("file", await shrinkImage(file))
    try {
      setData(withFileLinks(await api.upload<JobPayments>(`/job-payments/${jobId}/payments`, form)))
      return { ok: true }
    } catch (error) {
      if (error instanceof ApiError && error.code === "DUPLICATE_CHEQUE")
        return { ok: false, message: error.message, duplicates: (error.details as DuplicateCheque[]) ?? [] }
      return { ok: false, message: errorMessage(error) }
    }
  }

  const run = async (request: Promise<JobPayments>) => {
    try {
      setData(withFileLinks(await request))
      return true
    } catch (error) {
      onError(errorMessage(error))
      return false
    }
  }

  const update = (paymentId: string, changes: Partial<PaymentInput>) =>
    run(api.patch<JobPayments>(`/job-payments/${jobId}/payments/${paymentId}`, changes))

  const remove = (paymentId: string) => run(fetchDelete(`/job-payments/${jobId}/payments/${paymentId}`))

  const saveService = (service: ServiceType, changes: { notes?: string; amountDue?: number | null }) =>
    run(api.put<JobPayments>(`/job-payments/${jobId}/services/${encodeURIComponent(service)}`, changes))

  return { data, failed, reload: load, record, update, remove, saveService }
}

/** Deletes a payment, then reloads the tracker. */
const fetchDelete = async (path: string) => {
  await api.del(path)
  return api.get<JobPayments>(path.replace(/\/payments\/[^/]+$/, ""))
}
