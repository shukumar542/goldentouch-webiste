import { formatCurrencyPrecise } from "@/lib/format"
import type { ReceiptLine, ReceiptRecord } from "@/types/resources"

export function ReceiptLines({
  receipts,
  onChange,
}: {
  receipts: ReceiptRecord[]
  onChange: (receipts: ReceiptRecord[]) => void
}) {
  const lines = receipts.flatMap((receipt) =>
    receipt.lines.map((line) => ({ receiptId: receipt.id, line })),
  )
  const update = (
    receiptId: string,
    lineId: string,
    patch: Partial<ReceiptLine>,
  ) =>
    onChange(
      receipts.map((receipt) =>
        receipt.id === receiptId
          ? {
              ...receipt,
              lines: receipt.lines.map((line) =>
                line.id === lineId ? { ...line, ...patch } : line,
              ),
            }
          : receipt,
      ),
    )
  const total = lines.reduce(
    (sum, entry) => sum + entry.line.quantity * entry.line.unitPrice,
    0,
  )
  return (
    <div className="receipt-lines">
      <div className="receipt-line-head">
        <span>Item name</span>
        <span>Purchased from</span>
        <span>Qty</span>
        <span>Per pc price</span>
        <span>Total cost</span>
      </div>
      {lines.map(({ receiptId, line }) => (
        <div key={line.id}>
          <input
            value={line.item}
            onChange={(event) =>
              update(receiptId, line.id, { item: event.target.value })
            }
          />
          <input
            value={line.store}
            onChange={(event) =>
              update(receiptId, line.id, { store: event.target.value })
            }
          />
          <input
            type="number"
            value={line.quantity}
            onChange={(event) =>
              update(receiptId, line.id, {
                quantity: Number(event.target.value),
              })
            }
          />
          <input
            type="number"
            value={line.unitPrice}
            onChange={(event) =>
              update(receiptId, line.id, {
                unitPrice: Number(event.target.value),
              })
            }
          />
          <strong>
            {formatCurrencyPrecise(line.quantity * line.unitPrice)}
          </strong>
        </div>
      ))}
      <footer>
        <strong>Total cost of expense</strong>
        <span>{formatCurrencyPrecise(total)}</span>
      </footer>
    </div>
  )
}
