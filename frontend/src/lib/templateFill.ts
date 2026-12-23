import { formatCurrency } from "@/lib/format"
import type { Job } from "@/types/job"

/** The values a template placeholder gets from a job (same rules as the server). */
export const templateValues = (job: Pick<Job, "client" | "address" | "claim" | "estimate">) => ({
  Client_Name: job.client,
  Property_Address: job.address,
  Claim_Number: job.claim,
  Estimate_Total: formatCurrency(job.estimate),
})

/** Replaces {{Field}} placeholders; unknown ones stay as they are. */
export const fillTemplate = (body: string, values: Record<string, string>) =>
  body.replace(/\{\{(\w+)\}\}/g, (match, key: string) => values[key] || match)

/** Splits text into plain parts and {{Field}} parts, for highlighting. */
export const templateParts = (body: string) =>
  body.split(/(\{\{\w+\}\})/g).filter(Boolean).map((text) => ({
    text,
    field: /^\{\{\w+\}\}$/.test(text) ? text.slice(2, -2) : null,
  }))
