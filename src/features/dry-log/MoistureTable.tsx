import { Plus, Trash2 } from "lucide-react"
import { dryingStatuses } from "@/constants/dryLog"
import { DRY_LOG_LISTS } from "@/features/dry-log/DryLogDatalists"
import { PickOrType } from "@/features/dry-log/PickOrType"
import { blankMoistureRow } from "@/lib/dryLog"
import type { MoistureReading } from "@/types/dryLog"

/** Table 2 for a room: moisture readings per material, one row per day. */
export function MoistureTable({
  rows,
  goalMax,
  onChange,
}: {
  rows: MoistureReading[]
  /** Upper end of the drying goal; readings above it are flagged as still wet. */
  goalMax: number
  onChange: (rows: MoistureReading[]) => void
}) {
  const update = (id: string, patch: Partial<MoistureReading>) =>
    onChange(rows.map((row) => (row.id === id ? { ...row, ...patch } : row)))

  const wetness = (value: string) => {
    const reading = parseFloat(value)
    if (Number.isNaN(reading) || Number.isNaN(goalMax)) return ""
    return reading > goalMax ? "wet" : "dry"
  }

  return (
    <div className="dl-table-block">
      <h4>Moisture readings</h4>
      <div className="dl-table-scroll">
        <table className="dl-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Material / Surface</th>
              <th>Moisture (% WME)</th>
              <th>Drying Status</th>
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
                <td>
                  <input
                    className="dl-wide"
                    list={DRY_LOG_LISTS.material}
                    value={row.material}
                    placeholder="e.g. Drywall"
                    aria-label="Material or surface"
                    onChange={(event) => update(row.id, { material: event.target.value })}
                  />
                </td>
                <td>
                  <input
                    className={`dl-num ${wetness(row.moisture)}`}
                    inputMode="decimal"
                    value={row.moisture}
                    aria-label="Moisture percent WME"
                    onChange={(event) => update(row.id, { moisture: event.target.value })}
                  />
                </td>
                <td>
                  <PickOrType
                    value={row.status}
                    options={dryingStatuses}
                    label="Drying status"
                    onChange={(status) => update(row.id, { status })}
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
        onClick={() => onChange([...rows, blankMoistureRow(rows[rows.length - 1])])}
      >
        <Plus size={14} /> Add Row
      </button>
    </div>
  )
}
