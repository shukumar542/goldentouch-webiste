import { useState } from "react"
import {
  seedCheckItems,
  seedCheckPeople,
  seedVehicleChecks,
  seedVehicles,
} from "@/data/vehicleChecks"
import type {
  CheckFrequency,
  CheckResult,
  VehicleCheckEntry,
  VehicleCheckItem,
} from "@/types/vehicleCheck"

/** Clicking a check cell cycles: not checked → OK → problem → not checked. */
const nextResult = (current: CheckResult | undefined): CheckResult | undefined =>
  current === undefined ? "ok" : current === "ok" ? "issue" : undefined

/** State and actions for the vehicle check spreadsheet. */
export function useVehicleChecks({
  onIssue,
}: {
  /** Called when a cell is marked as a problem (used to notify the admin). */
  onIssue: (entry: VehicleCheckEntry, item: VehicleCheckItem) => void
}) {
  const [vehicles, setVehicles] = useState(seedVehicles)
  const [people, setPeople] = useState(seedCheckPeople)
  const [items, setItems] = useState<VehicleCheckItem[]>(seedCheckItems)
  const [entries, setEntries] = useState<VehicleCheckEntry[]>(seedVehicleChecks)

  const addEntry = (checkedBy = "") =>
    setEntries((current) => [
      {
        id: `VC-${Date.now()}`,
        date: new Date().toISOString().slice(0, 10),
        vehicle: "",
        checkedBy,
        results: {},
        lastServiceDate: "",
        notes: "",
      },
      ...current,
    ])

  const updateEntry = (id: string, patch: Partial<VehicleCheckEntry>) =>
    setEntries((current) =>
      current.map((entry) => (entry.id === id ? { ...entry, ...patch } : entry)),
    )

  const toggleResult = (entryId: string, itemId: string) => {
    const entry = entries.find((candidate) => candidate.id === entryId)
    const item = items.find((candidate) => candidate.id === itemId)
    if (!entry || !item) return
    const result = nextResult(entry.results[itemId])
    const results = { ...entry.results }
    if (result) results[itemId] = result
    else delete results[itemId]
    updateEntry(entryId, { results })
    if (result === "issue") onIssue(entry, item)
  }

  const deleteEntry = (id: string) =>
    setEntries((current) => current.filter((entry) => entry.id !== id))

  const addUnique = (list: string[], value: string) =>
    list.some((existing) => existing.toLowerCase() === value.toLowerCase())
      ? list
      : [...list, value]

  const addVehicle = (name: string) => setVehicles((current) => addUnique(current, name))
  const addPerson = (name: string) => setPeople((current) => addUnique(current, name))
  const addItem = (label: string, frequency: CheckFrequency) =>
    setItems((current) => [
      ...current,
      { id: `item-${Date.now()}`, label, frequency },
    ])

  return {
    vehicles,
    people,
    items,
    entries,
    addEntry,
    updateEntry,
    toggleResult,
    deleteEntry,
    addVehicle,
    addPerson,
    addItem,
  }
}

export type VehicleChecksState = ReturnType<typeof useVehicleChecks>
