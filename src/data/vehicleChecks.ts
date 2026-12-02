import type { VehicleCheckEntry, VehicleCheckItem } from "@/types/vehicleCheck"

// Lists below come from the client's "VEHICLE CHECK.xlsx" dropdowns and columns.

export const seedVehicles = [
  "Dump Truck",
  "Pick Up Truck",
  "Regular Van",
  "Sprinter Van",
  "Regular SUV",
  "Box Truck",
]

export const seedCheckPeople = [
  "Javaughn",
  "Peter",
  "Chris",
  "Taniesha",
  "Vick",
  "Mark",
  "Martel",
  "Others",
]

export const seedCheckItems: VehicleCheckItem[] = [
  { id: "fuel", label: "Fuel level", frequency: "Daily" },
  { id: "tyres", label: "Tyre pressure and condition", frequency: "Daily" },
  { id: "lights", label: "Lights (headlights, brake lights, turn signals)", frequency: "Daily" },
  { id: "brakes", label: "Brake performance", frequency: "Daily" },
  { id: "wipers", label: "Wipers and washers", frequency: "Daily" },
  { id: "engine", label: "Engine bay", frequency: "Weekly" },
  { id: "battery", label: "Battery", frequency: "Weekly" },
  { id: "cleaning", label: "Cleaning", frequency: "Weekly" },
  { id: "glass", label: "Glass checking", frequency: "Weekly" },
  { id: "spare", label: "Spare tyre available", frequency: "Weekly" },
  { id: "mechanical", label: "Mechanical checks (brakes, hoses)", frequency: "Monthly" },
]

const dailyOk = { fuel: "ok", tyres: "ok", lights: "ok", brakes: "ok", wipers: "ok" } as const
const weeklyOk = { engine: "ok", battery: "ok", cleaning: "ok", glass: "ok", spare: "ok" } as const

export const seedVehicleChecks: VehicleCheckEntry[] = [
  { id: "VC-1009", date: "2025-06-13", vehicle: "Box Truck", checkedBy: "Peter", results: { ...dailyOk, brakes: "issue" }, lastServiceDate: "", notes: "Brake pedal feels soft. Truck parked until inspected." },
  { id: "VC-1008", date: "2025-06-13", vehicle: "Pick Up Truck", checkedBy: "Javaughn", results: { ...dailyOk }, lastServiceDate: "", notes: "" },
  { id: "VC-1007", date: "2025-06-12", vehicle: "Sprinter Van", checkedBy: "Chris", results: { ...dailyOk, ...weeklyOk }, lastServiceDate: "", notes: "Weekly check done." },
  { id: "VC-1006", date: "2025-06-12", vehicle: "Regular Van", checkedBy: "Taniesha", results: { ...dailyOk, tyres: "issue" }, lastServiceDate: "", notes: "Rear left tyre low. Refilled, needs re-check tomorrow." },
  { id: "VC-1005", date: "2025-06-11", vehicle: "Dump Truck", checkedBy: "Mark", results: { ...dailyOk, ...weeklyOk, mechanical: "ok" }, lastServiceDate: "2025-05-28", notes: "Monthly check complete." },
  { id: "VC-1004", date: "2025-06-11", vehicle: "Regular SUV", checkedBy: "Vick", results: { ...dailyOk }, lastServiceDate: "", notes: "" },
  { id: "VC-1003", date: "2025-06-10", vehicle: "Pick Up Truck", checkedBy: "Martel", results: { fuel: "ok", tyres: "ok" }, lastServiceDate: "", notes: "" },
]
