import type { AuditEntry, CustomFieldDefinition } from "@/types/settings"

export const seedCustomFields: CustomFieldDefinition[] = [
  {
    id: "cf-loss-date",
    label: "Date of Loss",
    type: "Date",
    required: true,
    recordType: "Job",
  },
  {
    id: "cf-source",
    label: "Referral Source",
    type: "Dropdown",
    required: false,
    recordType: "Job",
  },
  {
    id: "cf-cat",
    label: "Damage Category",
    type: "Text",
    required: false,
    recordType: "Job",
  },
]

export const seedAuditEntries: AuditEntry[] = [
  {
    id: "AUD-1008",
    action: "Document signed and completed",
    user: "Robert Kim",
    timestamp: "Jun 15, 2025 at 9:03 AM",
    record: "GTR-1045",
    type: "E-Sign",
  },
  {
    id: "AUD-1007",
    action: "Property photos uploaded",
    user: "Jamie Foster",
    timestamp: "Jun 15, 2025 at 8:42 AM",
    record: "GTR-1048",
    type: "Photo",
  },
  {
    id: "AUD-1006",
    action: "Estimate sent to insurance adjuster",
    user: "Elena Torres",
    timestamp: "Jun 14, 2025 at 4:22 PM",
    record: "GTR-1046",
    type: "Estimate",
  },
  {
    id: "AUD-1005",
    action: "Subcontractor payment tier marked paid",
    user: "Marcus Reed",
    timestamp: "Jun 13, 2025 at 2:18 PM",
    record: "GTR-1040",
    type: "Payment",
  },
  {
    id: "AUD-1004",
    action: "Job moved to In Progress",
    user: "Elena Torres",
    timestamp: "Jun 12, 2025 at 10:14 AM",
    record: "GTR-1043",
    type: "Stage change",
  },
  {
    id: "AUD-1003",
    action: "Inspection schedule updated",
    user: "Marcus Reed",
    timestamp: "Jun 11, 2025 at 3:08 PM",
    record: "GTR-1047",
    type: "Schedule",
  },
]
