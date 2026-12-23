import { Plus, Trash2 } from "lucide-react"
import { dehumidifierStatuses } from "@/constants/dryLog"
import { PickOrType } from "@/features/dry-log/PickOrType"
import { blankEnvironmentRow } from "@/lib/dryLog"
import type { EnvironmentReading } from "@/types/dryLog"

type NumericKey = "outsideTemp" | "outsideRh" | "insideTemp" | "insideRh" | "insideGpp"

const numericColumns: { key: NumericKey; label: string }[] = [
  { key: "outsideTemp", label: "Outside Temp (°F)" },
  { key: "outsideRh", label: "Outside RH (%)" },
  { key: "insideTemp", label: "Inside Temp (°F)" },
  { key: "insideRh", label: "Inside RH (%)" },
  { key: "insideGpp", label: "Inside GPP" },
]

/** Table 1 for a room: psychrometric / environmental readings, one row per day. */
export function EnvironmentTable({
  rows,
  onChange,
}: {
  rows: EnvironmentReading[]
  onChange: (rows: EnvironmentReading[]) => void
}) {
  const update = (id: string, patch: Partial<EnvironmentReading>) =>
    onChange(rows.map((row) => (row.id === id ? { ...row, ...patch } : row)))

  return (
    <div className="dl-table-block">
      <h4>Environmental readings</h4>
      <div className="dl-table-scroll">
        <table className="dl-table">
          <thead>
            <tr>
              <th>Date</th>
              {numericColumns.map((column) => (
                <th key={column.key}>{column.label}</th>
              ))}
              <th>Dehumidifier Status</th>
              <th aria-label="Remove row" />
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td>
                  <input
                    type="date"
                    value={row.date}
                    onChange={(event) => update(row.id, { date: event.target.value })}
                  />
                </td>
                {numericColumns.map((column) => (
                  <td key={column.key}>
                    <input
                      className="dl-num"
                      inputMode="decimal"
                      value={row[column.key]}
                      aria-label={column.label}
                      onChange={(event) => update(row.id, { [column.key]: event.target.value })}
                    />
                  </td>
                ))}
                <td>
                  <PickOrType
                    value={row.dehumidifierStatus}
                    options={dehumidifierStatuses}
                    label="Dehumidifier status"
                    onChange={(dehumidifierStatus) => update(row.id, { dehumidifierStatus })}
                  />
                </td>
                <td>
                  <button
                    className="cell-icon"
                    aria-label="Remove this reading"
                    onClick={() => onChange(rows.filter((item) => item.id !== row.id))}
                  >
                    <Trash2 size={13} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button
        className="dl-add-row"
        onClick={() => onChange([...rows, blankEnvironmentRow(rows[rows.length - 1])])}
      >
        <Plus size={14} /> Add Row
      </button>
    </div>
  )
}
