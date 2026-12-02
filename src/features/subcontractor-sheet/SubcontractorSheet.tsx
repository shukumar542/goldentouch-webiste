import { useMemo, useRef, useState } from "react"
import {
  Download,
  FileImage,
  LoaderCircle,
  ReceiptText,
  Search,
  ShieldCheck,
  Upload,
} from "lucide-react"
import { JobNumberCell } from "@/features/subcontractor-sheet/JobNumberCell"
import { downloadExcel, isoToDate } from "@/lib/excel"
import { formatCurrencyPrecise } from "@/lib/format"
import type { Subcontractor } from "@/types/subcontractor"
import type {
  SubcontractorPurchase,
  SubcontractorReceipt,
} from "@/types/subcontractorSheet"

const ALL = "all"

const formatDate = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })

const monthKey = (iso: string) => iso.slice(0, 7)

const monthLabel = (key: string) =>
  new Date(`${key}-01T00:00:00`).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  })

/**
 * One spreadsheet with every purchase line from every receipt a subcontractor
 * uploaded (old and new). Admin sees everyone; a subcontractor only themself.
 */
export function SubcontractorSheet({
  subcontractors,
  lockedSubcontractorId,
  receipts,
  purchases,
  jobIds,
  canOpenJob,
  onOpenJob,
  onUpload,
  onSetJob,
  notify,
}: {
  /** Names in the dropdown. In the subcontractor portal, only their own. */
  subcontractors: Subcontractor[]
  /** Set in the subcontractor portal: the dropdown is fixed to this person. */
  lockedSubcontractorId?: string
  receipts: SubcontractorReceipt[]
  purchases: SubcontractorPurchase[]
  /** Job numbers that may be typed into the Job # column. */
  jobIds: string[]
  canOpenJob: (jobId: string) => boolean
  onOpenJob: (jobId: string) => void
  onUpload: (subcontractor: Subcontractor, files: File[]) => void
  onSetJob: (purchaseId: string, jobId: string) => void
  notify: (message: string) => void
}) {
  const [selectedId, setSelectedId] = useState(lockedSubcontractorId ?? ALL)
  const [query, setQuery] = useState("")
  const [month, setMonth] = useState(ALL)
  const fileRef = useRef<HTMLInputElement>(null)

  const subcontractorName = useMemo(
    () => new Map(subcontractors.map((sub) => [sub.id, sub.name])),
    [subcontractors],
  )
  const receiptById = useMemo(
    () => new Map(receipts.map((receipt) => [receipt.id, receipt])),
    [receipts],
  )
  const selected = subcontractors.find((sub) => sub.id === selectedId)
  const showAll = selectedId === ALL

  // Only subcontractors in the dropdown are ever visible, so a subcontractor
  // can never see another one's rows.
  const visibleIds = new Set(subcontractors.map((sub) => sub.id))
  const inScope = (subcontractorId: string) =>
    visibleIds.has(subcontractorId) &&
    (showAll || subcontractorId === selectedId)

  const rows = purchases
    .filter((purchase) => inScope(purchase.subcontractorId))
    .map((purchase) => ({
      purchase,
      receipt: receiptById.get(purchase.receiptId),
    }))
    .filter(
      (row): row is { purchase: SubcontractorPurchase; receipt: SubcontractorReceipt } =>
        Boolean(row.receipt),
    )
    .sort((a, b) =>
      b.receipt.purchaseDate.localeCompare(a.receipt.purchaseDate),
    )

  const months = [...new Set(rows.map((row) => monthKey(row.receipt.purchaseDate)))]
  const term = query.trim().toLowerCase()
  const filtered = rows.filter(
    ({ purchase, receipt }) =>
      (month === ALL || monthKey(receipt.purchaseDate) === month) &&
      (!term ||
        [purchase.item, receipt.store, purchase.jobId, subcontractorName.get(purchase.subcontractorId) ?? ""]
          .join(" ")
          .toLowerCase()
          .includes(term)),
  )

  const reading = receipts.filter(
    (receipt) => receipt.status === "Reading" && inScope(receipt.subcontractorId),
  )
  const lineTotal = (purchase: SubcontractorPurchase) =>
    purchase.quantity * purchase.unitPrice
  const total = filtered.reduce((sum, row) => sum + lineTotal(row.purchase), 0)
  const receiptCount = new Set(filtered.map((row) => row.receipt.id)).size
  const listId = `job-numbers-${lockedSubcontractorId ?? "admin"}`

  const upload = (files: FileList | null) => {
    if (!files?.length || !selected) return
    onUpload(selected, Array.from(files))
    notify(
      `${files.length} receipt${files.length > 1 ? "s" : ""} uploaded — reading items automatically`,
    )
    if (fileRef.current) fileRef.current.value = ""
  }

  const setJob = (purchaseId: string, jobId: string) => {
    if (jobId && !jobIds.includes(jobId)) {
      notify(`Job ${jobId} was not found. Check the job number and try again.`)
      return false
    }
    onSetJob(purchaseId, jobId)
    notify(jobId ? `Purchase linked to job ${jobId}` : "Job number removed")
    return true
  }

  const exportExcel = () => {
    const name = showAll ? "all-subcontractors" : (selected?.name ?? "subcontractor")
    void downloadExcel(
      `purchases-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.xlsx`,
      [
        { header: "Date", width: 13, format: "mmm d, yyyy" },
        { header: "Subcontractor", width: 22 },
        { header: "Store", width: 22 },
        { header: "Item purchased", width: 34 },
        { header: "Cost per item", width: 14, format: "$#,##0.00" },
        { header: "Quantity", width: 10 },
        { header: "Total cost", width: 14, format: "$#,##0.00" },
        { header: "Job #", width: 12 },
        { header: "Receipt file", width: 30 },
      ],
      filtered.map(({ purchase, receipt }) => [
        isoToDate(receipt.purchaseDate),
        subcontractorName.get(purchase.subcontractorId) ?? "",
        receipt.store,
        purchase.item,
        purchase.unitPrice,
        purchase.quantity,
        lineTotal(purchase),
        purchase.jobId,
        receipt.fileName,
      ]),
    )
      .then(() => notify("Excel file downloaded"))
      .catch(() => notify("Could not create the Excel file. Please try again."))
  }

  return (
    <div className="sheet-page">
      <section className="sheet-toolbar">
        <label className="sheet-field">
          <span>Subcontractor</span>
          <select
            value={selectedId}
            disabled={Boolean(lockedSubcontractorId)}
            onChange={(event) => setSelectedId(event.target.value)}
          >
            {!lockedSubcontractorId && (
              <option value={ALL}>All subcontractors</option>
            )}
            {subcontractors.map((sub) => (
              <option key={sub.id} value={sub.id}>
                {sub.name}
              </option>
            ))}
          </select>
        </label>
        <div className="sheet-upload">
          <button
            className="button primary"
            disabled={!selected}
            onClick={() => fileRef.current?.click()}
          >
            <Upload size={15} /> Upload receipt
          </button>
          {!selected && <small>Select a subcontractor to upload a receipt</small>}
          <input
            ref={fileRef}
            className="hidden-file"
            type="file"
            multiple
            accept="image/*,.pdf"
            onChange={(event) => upload(event.target.files)}
          />
        </div>
      </section>

      {reading.map((receipt) => (
        <div className="sheet-reading" key={receipt.id}>
          <LoaderCircle size={16} className="spin" />
          <span>
            Reading <strong>{receipt.fileName}</strong>… store, items, prices and
            quantities will appear in the spreadsheet automatically.
          </span>
        </div>
      ))}

      <section className="sheet-summary">
        <div>
          <span>Receipts</span>
          <strong>{receiptCount}</strong>
        </div>
        <div>
          <span>Items purchased</span>
          <strong>{filtered.length}</strong>
        </div>
        <div>
          <span>Total spent</span>
          <strong>{formatCurrencyPrecise(total)}</strong>
        </div>
      </section>

      <section className="sheet-panel">
        <div className="sheet-panel-head">
          <div>
            <h2>
              {showAll ? "All subcontractors" : selected?.name} — purchase
              spreadsheet
            </h2>
            <p>Every receipt, old and new, in one list. Newest first.</p>
          </div>
          <div className="sheet-filters">
            <label className="sheet-search">
              <Search size={14} />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search item, store or job #"
              />
            </label>
            <select value={month} onChange={(event) => setMonth(event.target.value)}>
              <option value={ALL}>All months</option>
              {months.map((key) => (
                <option key={key} value={key}>
                  {monthLabel(key)}
                </option>
              ))}
            </select>
            <button
              className="button secondary"
              disabled={!filtered.length}
              onClick={exportExcel}
            >
              <Download size={15} /> Download Excel
            </button>
          </div>
        </div>

        <div className="sheet-scroll">
          <table className="sheet-table">
            <thead>
              <tr>
                <th>Date</th>
                {showAll && <th>Subcontractor</th>}
                <th>Store</th>
                <th>Item purchased</th>
                <th className="num">Cost per item</th>
                <th className="num">Qty</th>
                <th className="num">Total cost</th>
                <th>Receipt</th>
                <th>Job #</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(({ purchase, receipt }) => (
                <tr key={purchase.id}>
                  <td>{formatDate(receipt.purchaseDate)}</td>
                  {showAll && (
                    <td className="strong">
                      {subcontractorName.get(purchase.subcontractorId)}
                    </td>
                  )}
                  <td>{receipt.store}</td>
                  <td>{purchase.item}</td>
                  <td className="num">{formatCurrencyPrecise(purchase.unitPrice)}</td>
                  <td className="num">{purchase.quantity}</td>
                  <td className="num strong">
                    {formatCurrencyPrecise(lineTotal(purchase))}
                  </td>
                  <td>
                    {receipt.previewUrl ? (
                      <a
                        className="receipt-file"
                        href={receipt.previewUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <FileImage size={13} /> {receipt.fileName}
                      </a>
                    ) : (
                      <span className="receipt-file">
                        <FileImage size={13} /> {receipt.fileName}
                      </span>
                    )}
                  </td>
                  <td>
                    <JobNumberCell
                      value={purchase.jobId}
                      listId={listId}
                      canOpen={canOpenJob(purchase.jobId)}
                      onOpen={() => onOpenJob(purchase.jobId)}
                      onCommit={(jobId) => setJob(purchase.id, jobId)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
            {filtered.length > 0 && (
              <tfoot>
                <tr>
                  <td colSpan={showAll ? 6 : 5}>Total</td>
                  <td className="num">{formatCurrencyPrecise(total)}</td>
                  <td colSpan={2} />
                </tr>
              </tfoot>
            )}
          </table>
          {!filtered.length && (
            <div className="empty-module">
              <ReceiptText size={24} />
              <h3>No purchases yet</h3>
              <p>Upload a receipt and its items will be added here.</p>
            </div>
          )}
        </div>
        <datalist id={listId}>
          {jobIds.map((jobId) => (
            <option key={jobId} value={jobId} />
          ))}
        </datalist>
      </section>

      <p className="sheet-privacy">
        <ShieldCheck size={14} />
        {lockedSubcontractorId
          ? "Only you and Golden Touch administrators can see this spreadsheet."
          : "Each subcontractor sees only their own purchases. Only administrators see everyone."}
      </p>
    </div>
  )
}
