import { type FormEvent, type ReactNode, useState } from "react"
import { Plus, X } from "lucide-react"
import type { CheckFrequency, VehicleCheckItem } from "@/types/vehicleCheck"

const frequencies: CheckFrequency[] = ["Daily", "Weekly", "Monthly"]

function AddRow({
  placeholder,
  onAdd,
  children,
}: {
  placeholder: string
  onAdd: (value: string) => void
  children?: ReactNode
}) {
  const [value, setValue] = useState("")
  const submit = (event: FormEvent) => {
    event.preventDefault()
    const trimmed = value.trim()
    if (!trimmed) return
    onAdd(trimmed)
    setValue("")
  }
  return (
    <form className="list-add" onSubmit={submit}>
      <input
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder={placeholder}
      />
      {children}
      <button className="button secondary" type="submit" disabled={!value.trim()}>
        <Plus size={14} /> Add
      </button>
    </form>
  )
}

/** Admin-only: add vehicles, people and new check items (columns). */
export function ManageListsDialog({
  vehicles,
  people,
  items,
  onAddVehicle,
  onAddPerson,
  onAddItem,
  onClose,
}: {
  vehicles: string[]
  people: string[]
  items: VehicleCheckItem[]
  onAddVehicle: (name: string) => void
  onAddPerson: (name: string) => void
  onAddItem: (label: string, frequency: CheckFrequency) => void
  onClose: () => void
}) {
  const [frequency, setFrequency] = useState<CheckFrequency>("Daily")
  return (
    <div className="modal-layer">
      <button className="modal-scrim" aria-label="Close" onClick={onClose} />
      <div className="modal lists-modal">
        <div className="modal-head">
          <div>
            <span className="eyebrow">Admin only</span>
            <h2>Manage vehicle check lists</h2>
            <p>New entries appear in the dropdowns and columns right away.</p>
          </div>
          <button className="icon-button" aria-label="Close" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <div className="modal-body lists-body">
          <section>
            <h3>Vehicles</h3>
            <div className="chip-list">
              {vehicles.map((vehicle) => (
                <span key={vehicle}>{vehicle}</span>
              ))}
            </div>
            <AddRow placeholder="New vehicle, e.g. Tow Truck" onAdd={onAddVehicle} />
          </section>
          <section>
            <h3>People checking</h3>
            <div className="chip-list">
              {people.map((person) => (
                <span key={person}>{person}</span>
              ))}
            </div>
            <AddRow placeholder="New person's name" onAdd={onAddPerson} />
          </section>
          <section>
            <h3>Check items (columns)</h3>
            {frequencies.map((group) => (
              <div className="chip-group" key={group}>
                <small>{group}</small>
                <div className="chip-list">
                  {items
                    .filter((item) => item.frequency === group)
                    .map((item) => (
                      <span key={item.id}>{item.label}</span>
                    ))}
                </div>
              </div>
            ))}
            <AddRow
              placeholder="New check item, e.g. Horn"
              onAdd={(label) => onAddItem(label, frequency)}
            >
              <select
                value={frequency}
                onChange={(event) =>
                  setFrequency(event.target.value as CheckFrequency)
                }
              >
                {frequencies.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
            </AddRow>
          </section>
        </div>
      </div>
    </div>
  )
}
