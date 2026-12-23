import type { Client } from "../../generated/prisma/client.js"
import { money } from "../../utils/format.js"

export function toClientDto(client: Client & { _count?: { jobs: number } }) {
  return {
    id: client.id,
    code: client.code,
    name: client.name,
    phone: client.phone,
    alternatePhone: client.alternatePhone,
    email: client.email,
    address: client.address,
    billingAddress: client.billingAddress,
    carrier: client.carrier,
    policyNumber: client.policyNumber,
    claimNumber: client.claimNumber,
    deductible: money(client.deductible),
    coverage: money(client.coverage),
    adjusterName: client.adjusterName,
    adjusterPhone: client.adjusterPhone,
    adjusterEmail: client.adjusterEmail,
    notes: client.notes,
    customFields: (client.customFields ?? {}) as Record<string, string>,
    ...(client._count && { jobCount: client._count.jobs }),
    createdAt: client.createdAt,
    updatedAt: client.updatedAt,
  }
}
