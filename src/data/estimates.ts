import { clientExtras } from "@/data/clients"
import { seedJobs } from "@/data/jobs"
import type { Estimate, EstimateStatus } from "@/types/estimate"

const estimateStatuses: EstimateStatus[] = [
  "Draft",
  "Sent to Client/Insurance",
  "Pending Payment",
  "Partially Paid",
  "Pending Payment",
  "Partially Paid",
  "Partially Paid",
  "Sent to Client/Insurance",
  "Partially Paid",
  "Pending Payment",
  "Partially Paid",
  "Paid in Full",
]

export const seedEstimates: Estimate[] = seedJobs.map((job, index) => ({
  id: `EST-25-${String(184 + index)}`,
  jobId: job.id,
  client: job.client,
  date: `Jun ${Math.max(2, 15 - index)}, 2025`,
  scope: job.description,
  amount: job.estimate,
  paid: job.paid,
  recipient: index % 2 === 0 ? job.client : clientExtras[index][2],
  status: estimateStatuses[index],
  updated: job.updated,
}))
