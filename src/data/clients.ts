import { seedJobs } from "@/data/jobs"
import type { Client } from "@/types/client"

export const clientExtras = [
  ["sarah.mitchell@example.com", "HO-44-884219", "Dana Collins"],
  ["daniel.brooks@example.com", "HO-72-392104", "Evan Shaw"],
  ["monica.hayes@example.com", "HO-19-1047832", "Lauren Whitaker"],
  ["robert.kim@example.com", "USAA-729104-P", "Michael Grant"],
  ["patricia.owens@example.com", "FARM-660421-P", "Kendra Lewis"],
  ["james.wilson@example.com", "TRV-992814-P", "Anthony Price"],
  ["linda.martinez@example.com", "PROG-551209-P", "Rachel Scott"],
  ["kevin.patel@example.com", "AMF-718245-P", "Nina Brooks"],
  ["angela.carter@example.com", "HO-44-881240", "Dana Collins"],
  ["thomas.reed@example.com", "HO-72-390872", "Evan Shaw"],
  ["nicole.evans@example.com", "USAA-727190-P", "Michael Grant"],
  ["george.bennett@example.com", "HO-19-1042119", "Lauren Whitaker"],
]

export const seedClients: Client[] = seedJobs.map((job, index) => ({
  id: `CL-${String(2401 + index)}`,
  name: job.client,
  phone: job.phone,
  alternatePhone: "",
  email: clientExtras[index][0],
  address: job.address,
  billingAddress: job.address,
  carrier: job.carrier,
  policy: clientExtras[index][1],
  claim: job.claim,
  deductible: index % 3 === 0 ? 2500 : 1000,
  coverage: index % 2 === 0 ? 350000 : 500000,
  adjuster: clientExtras[index][2],
  adjusterPhone: `(404) 555-${String(1100 + index).slice(-4)}`,
  adjusterEmail: `${clientExtras[index][2].toLowerCase().replace(" ", ".")}@claims.example.com`,
  notes: "Primary claim details verified with carrier.",
  lastActivity: job.updated,
}))
