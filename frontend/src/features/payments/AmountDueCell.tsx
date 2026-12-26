import type { ServiceLedger } from "@/types/payments"
import { EditableCell } from "./EditableCell"

/** "Amount to Be Paid": from the job's estimates for the service, or typed in by hand. */
export function AmountDueCell({
  row,
  onSave,
}: {
  row: ServiceLedger
  onSave: (amountDue: number | null) => Promise<boolean>
}) {
  return (
    <div className="amount-due">
      <EditableCell
        money
        label={`${row.serviceType} amount to be paid`}
        value={row.amountDue}
        placeholder="No estimate yet"
        onSave={(value) => onSave(value === null ? null : Number(value))}
      />
      <small>
        {row.amountSource === "estimate" && `From ${row.estimates.join(", ")}`}
        {row.amountSource === "manual" && (
          <>
            Typed in
            {row.estimateTotal !== null && (
              <button className="link-button" onClick={() => void onSave(null)}>
                Use estimate
              </button>
            )}
          </>
        )}
        {row.amountSource === "none" && "Fills in when an estimate is added"}
      </small>
    </div>
  )
}
