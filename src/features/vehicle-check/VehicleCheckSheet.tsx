import { useState } from "react"
import {
  AlertTriangle,
  Check,
  Download,
  ListPlus,
  Plus,
  Trash2,
  X,
} from "lucide-react"
import { ManageListsDialog } from "@/features/vehicle-check/ManageListsDialog"
import type { VehicleChecksState } from "@/features/vehicle-check/useVehicleChecks"
import { downloadExcel, isoToDate } from "@/lib/excel"
import type {
  CheckFrequency,
  VehicleCheckEntry,
  VehicleCheckItem,
} from "@/types/vehicleCheck"

const groups: { frequency: CheckFrequency; title: string }[] = [
  { frequency: "Daily", title: "Daily check" },
  { frequency: "Weekly", title: "Weekly check" },
  { frequency: "Monthly", title: "Monthly check" },
]

const ALL = "all"

const shortDate = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  })

const issuesOf = (entry: VehicleCheckEntry, items: VehicleCheckItem[]) =>
  items.filter((item) => entry.results[item.id] === "issue")

/**
 * The client's VEHICLE CHECK.xlsx as an editable spreadsheet: one row per
 * check, daily / weekly / monthly columns, click a cell to tick it.
 */
export function VehicleCheckSheet({
  state,
  canManageLists,
  canDeleteRows,
  defaultCheckedBy,
  notify,
}: {
  state: VehicleChecksState
  /** Admin only: add vehicles, people and new check columns. */
  canManageLists: boolean
  canDeleteRows: boolean
  defaultCheckedBy?: string
  notify: (message: string) => void
}) {
  const { vehicles, people, items, entries } = state
  const [vehicleFilter, setVehicleFilter] = useState(ALL)
  const [personFilter, setPersonFilter] = useState(ALL)
  const [issuesOnly, setIssuesOnly] = useState(false)
  const [listsOpen, setListsOpen] = useState(false)

  const columns = groups.map((group) => ({
    ...group,
    items: items.filter((item) => item.frequency === group.frequency),
  }))
  const orderedItems = columns.flatMap((group) => group.items)

  const filtered = entries.filter(
    (entry) =>
      (vehicleFilter === ALL || entry.vehicle === vehicleFilter) &&
      (personFilter === ALL || entry.checkedBy === personFilter) &&
      (!issuesOnly || issuesOf(entry, items).length > 0),
  )
  const withIssues = entries.filter((entry) => issuesOf(entry, items).length)

  const exportExcel = () => {
    const label = (item: VehicleCheckItem) => `${item.frequency}: ${item.label}`
    const resultText = { ok: "OK", issue: "PROBLEM" } as const
    void downloadExcel(
      "vehicle-checks.xlsx",
      [
        { header: "Date", width: 12, format: "mmm d, yyyy" },
        { header: "Vehicle", width: 16 },
        { header: "Person checking", width: 16 },
        ...orderedItems
          .filter((item) => item.frequency !== "Monthly")
          .map((item) => ({ header: label(item), width: 18 })),
        { header: "Monthly: Last service date", width: 18, format: "mmm d, yyyy" },
        ...orderedItems
          .filter((item) => item.frequency === "Monthly")
          .map((item) => ({ header: label(item), width: 20 })),
        { header: "Notes", width: 50 },
      ],
      filtered.map((entry) => [
        isoToDate(entry.date),
        entry.vehicle,
        entry.checkedBy,
        ...orderedItems
          .filter((item) => item.frequency !== "Monthly")
          .map((item) => {
            const result = entry.results[item.id]
            return result ? resultText[result] : ""
          }),
        entry.lastServiceDate ? isoToDate(entry.lastServiceDate) : null,
        ...orderedItems
          .filter((item) => item.frequency === "Monthly")
          .map((item) => {
            const result = entry.results[item.id]
            return result ? resultText[result] : ""
          }),
        entry.notes,
      ]),
    )
      .then(() => notify("Excel file downloaded"))
      .catch(() => notify("Could not create the Excel file. Please try again."))
  }

  const checkCell = (entry: VehicleCheckEntry, item: VehicleCheckItem) => {
    const result = entry.results[item.id]
    const status =
      result === "ok" ? "OK" : result === "issue" ? "Problem" : "Not checked"
    return (
      <td key={item.id} className="vc-check-cell">
        <button
          className={`vc-check ${result ?? ""}`}
          aria-label={`${item.label}: ${status}. Click to change.`}
          title={`${item.label}: ${status}`}
          onClick={() => state.toggleResult(entry.id, item.id)}
        >
          {result === "ok" && <Check size={14} strokeWidth={3} />}
          {result === "issue" && <X size={14} strokeWidth={3} />}
        </button>
      </td>
    )
  }

  return (
    <div className="sheet-page">
      {withIssues.length > 0 && (
        <div className="vc-alert">
          <AlertTriangle size={17} />
          <div>
            <strong>
              {withIssues.length} check{withIssues.length > 1 ? "s" : ""} found a
              problem
            </strong>
            <span>
              {withIssues
                .slice(0, 3)
                .map(
                  (entry) =>
                    `${entry.vehicle || "Vehicle"} (${shortDate(entry.date)}): ${issuesOf(entry, items)
                      .map((item) => item.label)
                      .join(", ")}`,
                )
                .join(" · ")}
            </span>
          </div>
          <button className="text-button" onClick={() => setIssuesOnly(!issuesOnly)}>
            {issuesOnly ? "Show all" : "Show only problems"}
          </button>
        </div>
      )}

      <section className="sheet-panel">
        <div className="sheet-panel-head">
          <div>
            <h2>Vehicle check sheet</h2>
            <p className="vc-legend">
              Click a box to change it:
              <span className="vc-check" /> not checked
              <span className="vc-check ok"><Check size={11} strokeWidth={3} /></span> OK
              <span className="vc-check issue"><X size={11} strokeWidth={3} /></span> problem
            </p>
          </div>
          <div className="sheet-filters">
            <select value={vehicleFilter} onChange={(event) => setVehicleFilter(event.target.value)}>
              <option value={ALL}>All vehicles</option>
              {vehicles.map((vehicle) => (
                <option key={vehicle}>{vehicle}</option>
              ))}
            </select>
            <select value={personFilter} onChange={(event) => setPersonFilter(event.target.value)}>
              <option value={ALL}>All people</option>
              {people.map((person) => (
                <option key={person}>{person}</option>
              ))}
            </select>
            {canManageLists && (
              <button className="button secondary" onClick={() => setListsOpen(true)}>
                <ListPlus size={15} /> Manage lists
              </button>
            )}
            <button className="button secondary" disabled={!filtered.length} onClick={exportExcel}>
              <Download size={15} /> Download Excel
            </button>
            <button
              className="button primary"
              onClick={() => {
                state.addEntry(defaultCheckedBy)
                setVehicleFilter(ALL)
                setPersonFilter(ALL)
                setIssuesOnly(false)
              }}
            >
              <Plus size={15} /> Add check
            </button>
          </div>
        </div>

        <div className="sheet-scroll">
          <table className="sheet-table vc-table">
            <thead>
              <tr className="vc-group-row">
                <th rowSpan={2}>Date</th>
                <th rowSpan={2}>Vehicle</th>
                <th rowSpan={2}>Person checking</th>
                {columns.map((group) => (
                  <th
                    key={group.frequency}
                    colSpan={group.items.length + (group.frequency === "Monthly" ? 1 : 0)}
                    className={`vc-group ${group.frequency.toLowerCase()}`}
                  >
                    {group.title}
                  </th>
                ))}
                <th rowSpan={2}>Notes</th>
                {canDeleteRows && <th rowSpan={2} aria-label="Actions" />}
              </tr>
              <tr className="vc-item-row">
                {columns.map((group) => [
                  group.frequency === "Monthly" && (
                    <th key="last-service" className="vc-item">Last service date</th>
                  ),
                  ...group.items.map((item) => (
                    <th key={item.id} className="vc-item">
                      {item.label}
                    </th>
                  )),
                ])}
              </tr>
            </thead>
            <tbody>
              {filtered.map((entry) => (
                <tr key={entry.id} className={issuesOf(entry, items).length ? "has-issue" : ""}>
                  <td>
                    <input
                      type="date"
                      value={entry.date}
                      onChange={(event) => state.updateEntry(entry.id, { date: event.target.value })}
                    />
                  </td>
                  <td>
                    <select
                      value={entry.vehicle}
                      onChange={(event) => state.updateEntry(entry.id, { vehicle: event.target.value })}
                    >
                      <option value="">Select vehicle</option>
                      {vehicles.map((vehicle) => (
                        <option key={vehicle}>{vehicle}</option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <select
                      value={entry.checkedBy}
                      onChange={(event) => state.updateEntry(entry.id, { checkedBy: event.target.value })}
                    >
                      <option value="">Select person</option>
                      {people.map((person) => (
                        <option key={person}>{person}</option>
                      ))}
                    </select>
                  </td>
                  {columns.map((group) => [
                    group.frequency === "Monthly" && (
                      <td key="last-service">
                        <input
                          type="date"
                          value={entry.lastServiceDate}
                          onChange={(event) =>
                            state.updateEntry(entry.id, { lastServiceDate: event.target.value })
                          }
                        />
                      </td>
                    ),
                    ...group.items.map((item) => checkCell(entry, item)),
                  ])}
                  <td>
                    <input
                      className="vc-notes"
                      value={entry.notes}
                      placeholder="Add a note"
                      onChange={(event) => state.updateEntry(entry.id, { notes: event.target.value })}
                    />
                  </td>
                  {canDeleteRows && (
                    <td>
                      <button
                        className="cell-icon"
                        aria-label="Delete this check"
                        onClick={() => {
                          if (window.confirm("Delete this vehicle check row?")) {
                            state.deleteEntry(entry.id)
                            notify("Vehicle check deleted")
                          }
                        }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          {!filtered.length && (
            <div className="empty-module">
              <AlertTriangle size={24} />
              <h3>No vehicle checks match</h3>
              <p>Change the filters or add a new check.</p>
            </div>
          )}
        </div>
      </section>

      {listsOpen && (
        <ManageListsDialog
          vehicles={vehicles}
          people={people}
          items={items}
          onAddVehicle={(name) => {
            state.addVehicle(name)
            notify(`${name} added to vehicles`)
          }}
          onAddPerson={(name) => {
            state.addPerson(name)
            notify(`${name} added to people`)
          }}
          onAddItem={(label, frequency) => {
            state.addItem(label, frequency)
            notify(`"${label}" added to ${frequency.toLowerCase()} checks`)
          }}
          onClose={() => setListsOpen(false)}
        />
      )}
    </div>
  )
}
