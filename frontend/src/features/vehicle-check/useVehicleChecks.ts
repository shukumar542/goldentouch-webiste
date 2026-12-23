import { useCallback, useEffect, useState } from "react"
import { api, errorMessage } from "@/api/client"
import type { CheckFrequency, CheckResult, VehicleCheckEntry, VehicleCheckItem } from "@/types/vehicleCheck"

/** Clicking a check cell cycles: not checked → OK → problem → not checked. */
const nextResult = (current: CheckResult | undefined): CheckResult | undefined =>
  current === undefined ? "ok" : current === "ok" ? "issue" : undefined

type SheetData = { vehicles: string[]; people: string[]; items: VehicleCheckItem[]; entries: VehicleCheckEntry[] }

/**
 * Vehicle check spreadsheet, backed by /vehicle-checks. Changes show at once
 * and are saved in the background; a failed save reloads the sheet.
 * Problems ("issue") notify every admin on the server.
 */
export function useVehicleChecks({
  enabled,
  onIssue,
  onError,
}: {
  enabled: boolean
  /** Called when a cell is marked as a problem (used for the confirmation toast). */
  onIssue: (entry: VehicleCheckEntry, item: VehicleCheckItem) => void
  onError?: (message: string) => void
}) {
  const [vehicles, setVehicles] = useState<string[]>([])
  const [people, setPeople] = useState<string[]>([])
  const [items, setItems] = useState<VehicleCheckItem[]>([])
  const [entries, setEntries] = useState<VehicleCheckEntry[]>([])

  const reload = useCallback(async () => {
    const data = await api.get<SheetData>("/vehicle-checks")
    setVehicles(data.vehicles)
    setPeople(data.people)
    setItems(data.items)
    setEntries(data.entries)
  }, [])

  useEffect(() => {
    if (enabled) reload().catch((error) => onError?.(errorMessage(error)))
  }, [enabled, reload]) // eslint-disable-line react-hooks/exhaustive-deps

  const fail = (error: unknown) => {
    onError?.(errorMessage(error))
    reload().catch(() => undefined)
  }

  const addEntry = (checkedBy = "") =>
    api
      .post<VehicleCheckEntry>("/vehicle-checks", people.includes(checkedBy) ? { checkedBy } : {})
      .then((entry) => setEntries((current) => [entry, ...current]))
      .catch(fail)

  const updateEntry = (id: string, patch: Partial<VehicleCheckEntry>) => {
    setEntries((current) => current.map((entry) => (entry.id === id ? { ...entry, ...patch } : entry)))
    const { date, vehicle, checkedBy, lastServiceDate, notes } = patch
    const body = Object.fromEntries(Object.entries({ date, vehicle, checkedBy, lastServiceDate, notes }).filter(([, v]) => v !== undefined))
    if (Object.keys(body).length) api.patch(`/vehicle-checks/${id}`, body).catch(fail)
  }

  const toggleResult = (entryId: string, itemId: string) => {
    const entry = entries.find((candidate) => candidate.id === entryId)
    const item = items.find((candidate) => candidate.id === itemId)
    if (!entry || !item) return
    const result = nextResult(entry.results[itemId])
    const results = { ...entry.results }
    if (result) results[itemId] = result
    else delete results[itemId]
    setEntries((current) => current.map((e) => (e.id === entryId ? { ...e, results } : e)))
    api.put(`/vehicle-checks/${entryId}/results/${itemId}`, { result: result ?? null }).then(() => {
      if (result === "issue") onIssue(entry, item)
    }, fail)
  }

  const deleteEntry = (id: string) => {
    setEntries((current) => current.filter((entry) => entry.id !== id))
    api.del(`/vehicle-checks/${id}`).catch(fail)
  }

  const addVehicle = (name: string) => api.post("/vehicle-checks/vehicles", { name }).then(() => setVehicles((c) => [...c, name]), fail)
  const addPerson = (name: string) => api.post("/vehicle-checks/people", { name }).then(() => setPeople((c) => [...c, name]), fail)
  const addItem = (label: string, frequency: CheckFrequency) =>
    api.post<VehicleCheckItem>("/vehicle-checks/items", { label, frequency }).then((item) => setItems((c) => [...c, item]), fail)

  return { vehicles, people, items, entries, addEntry, updateEntry, toggleResult, deleteEntry, addVehicle, addPerson, addItem }
}

export type VehicleChecksState = ReturnType<typeof useVehicleChecks>
