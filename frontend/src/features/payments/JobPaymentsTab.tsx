import { useState } from "react"
import { Download, FileText, Pencil, ScanLine, Trash2 } from "lucide-react"
import { Skeleton } from "@/components/ui/Skeleton"
import { formatCurrencyPrecise } from "@/lib/format"
import type { JobPayment } from "@/types/payments"
import { AmountDueCell } from "./AmountDueCell"
import { ChequeScanDialog } from "./ChequeScanDialog"
import { EditableCell } from "./EditableCell"
import { exportPayments } from "./exportPayments"
import { useJobPayments } from "./useJobPayments"

const money = (value: number | null) => (value === null ? "—" : formatCurrencyPrecise(value))

/** Job → Payments: cheques per service, amounts from the estimates, remaining balances. */
export function JobPaymentsTab({
  jobId,
  notify,
  onChanged,
}: {
  jobId: string
  notify: (message: string) => void
  /** Called after a write, e.g. to refresh the job's activity log. */
  onChanged?: () => void
}) {
  const { data, failed, reload, record, update, remove, saveService } = useJobPayments(jobId, notify)
  const [dialog, setDialog] = useState<{ payment?: JobPayment } | null>(null)

  if (failed && !data)
    return (
      <div className="empty-note">
        The payment tracker could not be loaded.{" "}
        <button className="link-button" onClick={() => void reload()}>
          Try again
        </button>
      </div>
    )
  if (!data)
    return (
      <div className="payments-tab" aria-busy="true">
        <Skeleton height={86} />
        <Skeleton height={320} />
      </div>
    )

  const done = (ok: boolean, message: string) => {
    if (ok) {
      notify(message)
      onChanged?.()
    }
    return ok
  }
  const rebuild = data.services.find((row) => row.serviceType === "Rebuild")!
  const rebuildPayments = data.payments.filter((payment) => payment.serviceType === "Rebuild")
  const installmentCount = Math.max(5, ...rebuildPayments.map((payment) => payment.installment ?? 0))
  const nextInstallment = Math.max(0, ...rebuildPayments.map((payment) => payment.installment ?? 0)) + 1
  const services = data.services.filter((row) => row.serviceType !== "Rebuild")
  const otherDue = services.reduce((sum, row) => sum + (row.amountDue ?? 0), 0)
  const otherReceived = services.reduce((sum, row) => sum + row.received, 0)

  return (
    <div className="payments-tab">
      <div className="payments-toolbar">
        <div>
          <h3>Payment tracking</h3>
          <p>Cheques received per service. Amounts to be paid come from this job's estimates.</p>
        </div>
        <div className="payments-actions">
          <button
            className="button secondary"
            onClick={() => exportPayments(data).catch(() => notify("The Excel file could not be created. Please try again."))}
          >
            <Download size={15} /> Export to Excel
          </button>
          <button className="button primary" onClick={() => setDialog({})}>
            <ScanLine size={15} /> Scan / Upload Cheque
          </button>
        </div>
      </div>

      <div className="sheet-summary">
        <div>
          <span>Total amount to be paid</span>
          <strong>{formatCurrencyPrecise(data.totals.amountDue)}</strong>
        </div>
        <div>
          <span>Total payments received</span>
          <strong>{formatCurrencyPrecise(data.totals.received)}</strong>
        </div>
        <div>
          <span>Remaining balance</span>
          <strong className={data.totals.remaining > 0 ? "balance-due" : ""}>{formatCurrencyPrecise(data.totals.remaining)}</strong>
        </div>
      </div>

      <section className="sheet-panel">
        <div className="sheet-panel-head">
          <div>
            <h2>Services</h2>
            <p>Remaining balance = amount to be paid − total payments received.</p>
          </div>
        </div>
        <div className="sheet-scroll">
          <table className="sheet-table payments-table">
            <thead>
              <tr>
                <th>Service provided</th>
                <th className="num">Amount to be paid</th>
                <th className="num">Payment received</th>
                <th className="num">Remaining balance</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              {services.map((row) => (
                <tr key={row.serviceType}>
                  <td className="strong">
                    {row.serviceType}
                    {row.paymentCount > 1 && <small className="cell-sub">{row.paymentCount} cheques</small>}
                  </td>
                  <td className="num">
                    <AmountDueCell
                      row={row}
                      onSave={async (amountDue) => done(await saveService(row.serviceType, { amountDue }), `${row.serviceType}: amount to be paid saved`)}
                    />
                  </td>
                  <td className="num">{row.received ? formatCurrencyPrecise(row.received) : "—"}</td>
                  <td className={`num strong${row.remaining !== null && row.remaining > 0 ? " balance-due" : ""}`}>{money(row.remaining)}</td>
                  <td className="notes-cell">
                    <EditableCell
                      label={`${row.serviceType} notes`}
                      value={row.notes}
                      placeholder="Add a note"
                      onSave={async (value) => done(await saveService(row.serviceType, { notes: String(value ?? "") }), `${row.serviceType}: notes saved`)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td>Total</td>
                <td className="num">{formatCurrencyPrecise(otherDue)}</td>
                <td className="num">{formatCurrencyPrecise(otherReceived)}</td>
                <td className="num">{formatCurrencyPrecise(otherDue - otherReceived)}</td>
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      <section className="sheet-panel">
        <div className="sheet-panel-head">
          <div>
            <h2>Rebuild</h2>
            <p>Rebuild is paid in installments as the work progresses. Each cheque goes into its payment column.</p>
          </div>
        </div>
        <div className="sheet-scroll">
          <table className="sheet-table payments-table">
            <thead>
              <tr>
                <th>Service provided</th>
                <th className="num">Amount to be paid</th>
                {Array.from({ length: installmentCount }, (_, index) => (
                  <th className="num" key={index}>
                    Payment {index + 1}
                  </th>
                ))}
                <th className="num">Total received</th>
                <th className="num">Remaining balance</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="strong">Rebuild</td>
                <td className="num">
                  <AmountDueCell
                    row={rebuild}
                    onSave={async (amountDue) => done(await saveService("Rebuild", { amountDue }), "Rebuild: amount to be paid saved")}
                  />
                </td>
                {Array.from({ length: installmentCount }, (_, index) => {
                  const paid = rebuildPayments.filter((payment) => payment.installment === index + 1)
                  const total = paid.reduce((sum, payment) => sum + payment.amount, 0)
                  return (
                    <td className="num" key={index}>
                      {paid.length ? formatCurrencyPrecise(total) : <span className="pending">Pending</span>}
                    </td>
                  )
                })}
                <td className="num">{formatCurrencyPrecise(rebuild.received)}</td>
                <td className={`num strong${rebuild.remaining !== null && rebuild.remaining > 0 ? " balance-due" : ""}`}>{money(rebuild.remaining)}</td>
                <td className="notes-cell">
                  <EditableCell
                    label="Rebuild notes"
                    value={rebuild.notes}
                    placeholder="Add a note"
                    onSave={async (value) => done(await saveService("Rebuild", { notes: String(value ?? "") }), "Rebuild: notes saved")}
                  />
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="sheet-panel">
        <div className="sheet-panel-head">
          <div>
            <h2>Payment history</h2>
            <p>Every cheque recorded on this job, with the scanned copy.</p>
          </div>
        </div>
        {data.payments.length === 0 ? (
          <p className="payments-empty">No payments recorded yet. Use “Scan / Upload Cheque” when a cheque arrives.</p>
        ) : (
          <div className="sheet-scroll">
            <table className="sheet-table">
              <thead>
                <tr>
                  <th>Recorded</th>
                  <th>Service</th>
                  <th className="num">Amount</th>
                  <th>Cheque #</th>
                  <th>Cheque date</th>
                  <th>Paid by</th>
                  <th>Notes</th>
                  <th>Cheque</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {[...data.payments].reverse().map((payment) => (
                  <tr key={payment.id}>
                    <td>{new Date(payment.createdAt).toLocaleDateString("en-US")}</td>
                    <td className="strong">
                      {payment.serviceType}
                      {payment.installment ? ` · Payment ${payment.installment}` : ""}
                    </td>
                    <td className="num strong">{formatCurrencyPrecise(payment.amount)}</td>
                    <td>{payment.chequeNumber || "—"}</td>
                    <td>{payment.chequeDate ?? "—"}</td>
                    <td>{payment.payer || "—"}</td>
                    <td className="history-notes" title={payment.notes}>
                      {payment.notes || "—"}
                    </td>
                    <td>
                      {payment.fileUrl ? (
                        <a className="receipt-file" href={payment.fileUrl} target="_blank" rel="noreferrer" title={payment.fileName ?? undefined}>
                          <FileText size={14} /> View
                        </a>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="row-actions">
                      <button className="cell-icon" aria-label="Edit payment" title="Edit" onClick={() => setDialog({ payment })}>
                        <Pencil size={14} />
                      </button>
                      <button
                        className="cell-icon"
                        aria-label="Delete payment"
                        title="Delete"
                        onClick={async () => {
                          if (!window.confirm(`Delete the ${formatCurrencyPrecise(payment.amount)} ${payment.serviceType} payment?`)) return
                          done(await remove(payment.id), "Payment deleted")
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {dialog && (
        <ChequeScanDialog
          payment={dialog.payment}
          nextInstallment={nextInstallment}
          onClose={() => setDialog(null)}
          onSave={async (input, file, allowDuplicate) => {
            if (dialog.payment) {
              const ok = done(await update(dialog.payment.id, input), "Payment updated")
              return ok ? { ok: true } : { ok: false, message: "The payment could not be saved." }
            }
            const result = await record(input, file, allowDuplicate)
            if (result.ok) done(true, `${formatCurrencyPrecise(input.amount)} recorded for ${input.serviceType}`)
            return result
          }}
        />
      )}
    </div>
  )
}
