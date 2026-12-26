import { useEffect, useMemo, useState } from "react"
import { AlertTriangle, FileText, LoaderCircle, ScanLine, Upload, X } from "lucide-react"
import { canReadCheque, readCheque } from "@/lib/chequeOcr"
import { formatCurrencyPrecise } from "@/lib/format"
import { SERVICE_TYPES, type DuplicateCheque, type JobPayment, type PaymentInput, type ServiceType } from "@/types/payments"
import type { SaveResult } from "./useJobPayments"

type Reading = "idle" | "reading" | "done" | "failed" | "skipped"

/**
 * Scan/Upload Cheque: the cheque is read in the browser (OCR) and the amount, cheque number,
 * date and payer are filled in for the user to check and correct before saving.
 * With `payment` it edits a recorded payment (no file).
 */
export function ChequeScanDialog({
  payment,
  nextInstallment,
  onClose,
  onSave,
}: {
  payment?: JobPayment
  /** The Rebuild payment number a new cheque goes into by default. */
  nextInstallment: number
  onClose: () => void
  onSave: (input: PaymentInput, file: File | null, allowDuplicate: boolean) => Promise<SaveResult>
}) {
  const editing = Boolean(payment)
  const [file, setFile] = useState<File | null>(null)
  const [reading, setReading] = useState<Reading>("idle")
  const [progress, setProgress] = useState(0)
  const [ocrText, setOcrText] = useState("")
  const [service, setService] = useState<ServiceType | "">(payment?.serviceType ?? "")
  const [amount, setAmount] = useState(payment ? String(payment.amount) : "")
  const [installment, setInstallment] = useState(payment?.installment ?? nextInstallment)
  const [chequeNumber, setChequeNumber] = useState(payment?.chequeNumber ?? "")
  const [chequeDate, setChequeDate] = useState(payment?.chequeDate ?? "")
  const [payer, setPayer] = useState(payment?.payer ?? "")
  const [notes, setNotes] = useState(payment?.notes ?? "")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [duplicates, setDuplicates] = useState<DuplicateCheque[] | null>(null)

  const preview = useMemo(() => (file && file.type.startsWith("image/") ? URL.createObjectURL(file) : null), [file])
  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview])

  const choose = async (picked: File | undefined) => {
    if (!picked) return
    setFile(picked)
    setDuplicates(null)
    setError("")
    setOcrText("")
    if (!canReadCheque(picked)) {
      setReading("skipped")
      return
    }
    setReading("reading")
    setProgress(0)
    try {
      const result = await readCheque(picked, setProgress)
      setOcrText(result.text.trim())
      if (result.amount !== null) setAmount(result.amount.toFixed(2))
      if (result.chequeNumber) setChequeNumber(result.chequeNumber)
      if (result.chequeDate) setChequeDate(result.chequeDate)
      if (result.payer) setPayer(result.payer)
      setReading("done")
    } catch {
      setReading("failed")
    }
  }

  const amountValue = Number(amount.replace(/[$,\s]/g, ""))
  const amountValid = amount.trim() !== "" && Number.isFinite(amountValue) && amountValue > 0
  const canSave = Boolean(service) && amountValid && reading !== "reading" && !saving

  const save = async (allowDuplicate = false) => {
    if (!service || !amountValid) return
    setSaving(true)
    setError("")
    const result = await onSave(
      {
        serviceType: service,
        amount: Math.round(amountValue * 100) / 100,
        installment: service === "Rebuild" ? installment : null,
        chequeNumber: chequeNumber.trim(),
        chequeDate,
        payer: payer.trim(),
        notes: notes.trim(),
      },
      file,
      allowDuplicate,
    )
    setSaving(false)
    if (result.ok) return onClose()
    if (result.duplicates?.length) setDuplicates(result.duplicates)
    else setError(result.message)
  }

  return (
    <div className="modal-layer">
      <button className="modal-scrim" aria-label="Close" onClick={onClose} />
      <div className="modal cheque-modal" role="dialog" aria-label={editing ? "Edit payment" : "Scan or upload cheque"}>
        <div className="modal-head">
          <div>
            <span className="eyebrow">Payment tracking</span>
            <h2>{editing ? "Edit payment" : "Scan / Upload Cheque"}</h2>
          </div>
          <button className="icon-button" aria-label="Close" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <div className="modal-body">
          {!editing && (
            <div className="cheque-file">
              {file ? (
                <div className="cheque-preview">
                  {preview ? (
                    <img src={preview} alt="Cheque" />
                  ) : (
                    <span className="cheque-preview-file">
                      <FileText size={22} /> {file.name}
                    </span>
                  )}
                  <label className="button secondary">
                    <Upload size={15} /> Choose another file
                    <input type="file" accept="image/*,application/pdf" hidden onChange={(event) => void choose(event.target.files?.[0])} />
                  </label>
                </div>
              ) : (
                <label className="cheque-drop">
                  <ScanLine size={26} />
                  <strong>Choose a photo or scan of the cheque</strong>
                  <span>JPG, PNG or PDF. Photos are read automatically; check the amount before saving.</span>
                  <input type="file" accept="image/*,application/pdf" hidden onChange={(event) => void choose(event.target.files?.[0])} />
                </label>
              )}
              {reading === "reading" && (
                <div className="sheet-reading">
                  <LoaderCircle className="spin" size={16} /> Reading the cheque… {Math.round(progress * 100)}%
                </div>
              )}
              {reading === "done" && (
                <p className="cheque-hint">
                  {amount ? "Amount found. Check every value against the cheque before saving." : "The amount could not be found. Type it in from the cheque."}
                </p>
              )}
              {reading === "failed" && <p className="cheque-hint warn">The cheque could not be read. Type the amount in from the cheque.</p>}
              {reading === "skipped" && (
                <p className="cheque-hint">This file is attached as it is (PDF and HEIC files are not read). Type the amount in from the cheque.</p>
              )}
            </div>
          )}

          {duplicates && (
            <div className="form-alert cheque-duplicate">
              <AlertTriangle size={16} />
              <div>
                <strong>This cheque may already be recorded.</strong>
                {duplicates.map((item) => (
                  <span key={item.id}>
                    {item.jobNumber} · {item.serviceType} · {formatCurrencyPrecise(item.amount)}
                    {item.chequeNumber && ` · cheque #${item.chequeNumber}`}
                    {item.sameFile && " · same file"} · {new Date(item.recordedAt).toLocaleDateString("en-US")}
                  </span>
                ))}
              </div>
            </div>
          )}
          {error && <div className="form-alert">{error}</div>}

          <div className="form-grid">
            <label>
              Service type *
              <select value={service} onChange={(event) => setService(event.target.value as ServiceType)}>
                <option value="" disabled>
                  Select a service
                </option>
                {SERVICE_TYPES.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
            <label>
              Cheque amount (USD) *
              <input inputMode="decimal" value={amount} placeholder="0.00" onChange={(event) => setAmount(event.target.value)} />
            </label>
            {service === "Rebuild" && (
              <label>
                Rebuild payment
                <select value={installment} onChange={(event) => setInstallment(Number(event.target.value))}>
                  {Array.from({ length: Math.max(5, nextInstallment, installment) }, (_, index) => index + 1).map((number) => (
                    <option key={number} value={number}>
                      Payment {number}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label>
              Cheque number
              <input value={chequeNumber} onChange={(event) => setChequeNumber(event.target.value)} />
            </label>
            <label>
              Cheque date
              <input type="date" value={chequeDate} onChange={(event) => setChequeDate(event.target.value)} />
            </label>
            <label className={service === "Rebuild" ? "" : "span-2"}>
              Paid by
              <input value={payer} placeholder="Insurance company or client" onChange={(event) => setPayer(event.target.value)} />
            </label>
            <label className="span-2">
              Notes
              <textarea rows={2} value={notes} placeholder="Partial payment, pending supplement, follow-up…" onChange={(event) => setNotes(event.target.value)} />
            </label>
          </div>

          {ocrText && (
            <details className="cheque-ocr-text">
              <summary>Text read from the cheque</summary>
              <pre>{ocrText}</pre>
            </details>
          )}
        </div>
        <div className="modal-footer">
          <button className="button secondary" onClick={onClose}>
            Cancel
          </button>
          {duplicates ? (
            <button className="button primary" disabled={!canSave} onClick={() => void save(true)}>
              Save anyway
            </button>
          ) : (
            <button className="button primary" disabled={!canSave} onClick={() => void save()}>
              {saving ? "Saving…" : editing ? "Save changes" : "Save payment"}
            </button>
          )}
          {!service && <span>Select the service this cheque pays for.</span>}
        </div>
      </div>
    </div>
  )
}
