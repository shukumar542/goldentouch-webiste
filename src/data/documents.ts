import type { VaultDocument } from "@/types/document"

export const templateContent: Record<string, string> = {
  "Authorization of Work":
    "I, {{Client_Name}}, authorize Golden Touch Restoration Specialist to perform restoration services at {{Property_Address}} in connection with claim {{Claim_Number}}.",
  "Service Agreement":
    "This Service Agreement is between Golden Touch Restoration Specialist and {{Client_Name}} for work at {{Property_Address}}. The current estimate is {{Estimate_Total}}.",
  "Direction to Pay":
    "{{Client_Name}} directs the insurance carrier to issue applicable claim payments for claim {{Claim_Number}} to Golden Touch Restoration Specialist.",
  "Completion Certificate":
    "{{Client_Name}} acknowledges that the agreed restoration services at {{Property_Address}} have been completed to the documented scope.",
}

export const seedDocuments: VaultDocument[] = [
  {
    id: "DOC-310",
    name: "Authorization of Work — Sarah Mitchell",
    client: "Sarah Mitchell",
    jobId: "GTR-1048",
    template: "Authorization of Work",
    created: "Jun 16, 2025",
    sent: "Jun 16, 2025",
    recipient: "sarah.mitchell@example.com",
    status: "Viewed",
    content:
      "I, Sarah Mitchell, authorize Golden Touch Restoration Specialist to perform restoration services at 4821 Brookhaven Dr, Atlanta, GA in connection with claim SF-884219-GA.",
    updated: "Today, 10:14 AM",
  },
  {
    id: "DOC-309",
    name: "Service Agreement — Monica Hayes",
    client: "Monica Hayes",
    jobId: "GTR-1046",
    template: "Service Agreement",
    created: "Jun 15, 2025",
    sent: "Jun 15, 2025",
    recipient: "monica.hayes@example.com",
    status: "Sent",
    content:
      "This Service Agreement is between Golden Touch Restoration Specialist and Monica Hayes for work at 832 Ponce De Leon Pl, Decatur, GA. The current estimate is $76,400.",
    updated: "Yesterday, 4:22 PM",
  },
  {
    id: "DOC-308",
    name: "Direction to Pay — Robert Kim",
    client: "Robert Kim",
    jobId: "GTR-1045",
    template: "Direction to Pay",
    created: "Jun 14, 2025",
    sent: "Jun 14, 2025",
    recipient: "robert.kim@example.com",
    status: "Signed & Completed",
    content:
      "Robert Kim directs the insurance carrier to issue applicable claim payments for claim USAA-729104 to Golden Touch Restoration Specialist.",
    updated: "Jun 15, 9:03 AM",
  },
  {
    id: "DOC-307",
    name: "Completion Certificate — George Bennett",
    client: "George Bennett",
    jobId: "GTR-1037",
    template: "Completion Certificate",
    created: "Jun 11, 2025",
    sent: "Jun 11, 2025",
    recipient: "george.bennett@example.com",
    status: "Signed",
    content:
      "George Bennett acknowledges that the agreed restoration services at 445 Cherokee Ave SE, Atlanta, GA have been completed to the documented scope.",
    updated: "Jun 11, 4:44 PM",
  },
  {
    id: "DOC-306",
    name: "Service Agreement — James Wilson",
    client: "James Wilson",
    jobId: "GTR-1043",
    template: "Service Agreement",
    created: "Jun 10, 2025",
    sent: "",
    recipient: "james.wilson@example.com",
    status: "Draft",
    content:
      "This Service Agreement is between Golden Touch Restoration Specialist and James Wilson for work at 764 Willow Bend Ct, Roswell, GA. The current estimate is $42,750.",
    updated: "Jun 10, 2:20 PM",
  },
]

export const documentTemplates = [
  { name: "Authorization of Work", fields: 3, updated: "Jun 12, 2025" },
  { name: "Service Agreement", fields: 4, updated: "Jun 10, 2025" },
  { name: "Direction to Pay", fields: 3, updated: "Jun 8, 2025" },
  { name: "Completion Certificate", fields: 2, updated: "Jun 4, 2025" },
]
