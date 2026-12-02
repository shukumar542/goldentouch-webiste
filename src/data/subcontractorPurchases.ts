import type {
  SubcontractorPurchase,
  SubcontractorReceipt,
} from "@/types/subcontractorSheet"

/** [item, quantity, unit price, job number ("" = not linked)] */
type SeedLine = [string, number, number, string]

type SeedReceipt = {
  id: string
  subcontractorId: string
  purchaseDate: string
  store: string
  lines: SeedLine[]
}

// Four months of receipts. Peak Roofing (the demo subcontractor login) has 12,
// so its spreadsheet shows how old and new receipts build up in one place.
const seedReceiptData: SeedReceipt[] = [
  // Peak Roofing — SUB-101
  { id: "RC-1001", subcontractorId: "SUB-101", purchaseDate: "2025-03-04", store: "ABC Supply", lines: [["Architectural shingles (bundle)", 30, 38.5, "GTR-1038"], ["Roof underlayment roll", 4, 89, "GTR-1038"]] },
  { id: "RC-1002", subcontractorId: "SUB-101", purchaseDate: "2025-03-11", store: "Home Depot", lines: [["Roofing nails 50 lb", 2, 64.97, "GTR-1038"], ["Drip edge 10 ft", 12, 8.48, "GTR-1038"]] },
  { id: "RC-1003", subcontractorId: "SUB-101", purchaseDate: "2025-03-26", store: "QuikTrip", lines: [["Vehicle fuel", 1, 86.4, ""]] },
  { id: "RC-1004", subcontractorId: "SUB-101", purchaseDate: "2025-04-02", store: "Lowe's", lines: [["Roof sealant tube", 10, 9.98, "GTR-1042"], ["Pipe boot flashing", 3, 14.25, "GTR-1042"]] },
  { id: "RC-1005", subcontractorId: "SUB-101", purchaseDate: "2025-04-09", store: "ABC Supply", lines: [["Ridge cap shingles (bundle)", 6, 52.75, "GTR-1042"], ["Ice & water shield roll", 3, 118, "GTR-1042"]] },
  { id: "RC-1006", subcontractorId: "SUB-101", purchaseDate: "2025-04-22", store: "Home Depot", lines: [["Tarp 20 x 30 ft", 4, 42.98, "GTR-1042"], ["Bungee cords (pack)", 2, 12.97, ""]] },
  { id: "RC-1007", subcontractorId: "SUB-101", purchaseDate: "2025-05-06", store: "Beacon Roofing Supply", lines: [["Architectural shingles (bundle)", 24, 39.25, "GTR-1047"], ["Starter strip shingles", 4, 46.5, "GTR-1047"]] },
  { id: "RC-1008", subcontractorId: "SUB-101", purchaseDate: "2025-05-14", store: "QuikTrip", lines: [["Vehicle fuel", 1, 91.2, ""]] },
  { id: "RC-1009", subcontractorId: "SUB-101", purchaseDate: "2025-05-20", store: "Lowe's", lines: [["Plywood sheathing 7/16 in", 14, 24.98, "GTR-1047"], ["Construction screws 5 lb", 2, 29.98, "GTR-1047"]] },
  { id: "RC-1010", subcontractorId: "SUB-101", purchaseDate: "2025-06-03", store: "ABC Supply", lines: [["Roof vent", 4, 27.5, "GTR-1047"], ["Step flashing (box)", 1, 74, "GTR-1047"]] },
  { id: "RC-1011", subcontractorId: "SUB-101", purchaseDate: "2025-06-10", store: "Home Depot", lines: [["Safety harness kit", 1, 149, ""], ["Roof brackets (pair)", 4, 17.98, ""]] },
  { id: "RC-1012", subcontractorId: "SUB-101", purchaseDate: "2025-06-13", store: "QuikTrip", lines: [["Vehicle fuel", 1, 88.65, ""]] },

  // Southeast Demo Co. — SUB-102
  { id: "RC-2001", subcontractorId: "SUB-102", purchaseDate: "2025-04-15", store: "Home Depot", lines: [["Contractor bags (box)", 6, 24.97, "GTR-1041"], ["Pry bar 36 in", 2, 34.98, ""]] },
  { id: "RC-2002", subcontractorId: "SUB-102", purchaseDate: "2025-05-28", store: "Waste Management", lines: [["Dumpster rental 20 yd", 1, 525, "GTR-1046"]] },
  { id: "RC-2003", subcontractorId: "SUB-102", purchaseDate: "2025-06-09", store: "Lowe's", lines: [["Reciprocating saw blades", 3, 21.98, "GTR-1046"], ["Dust masks N95 (box)", 2, 27.48, "GTR-1046"]] },

  // EnviroSafe ATL — SUB-103
  { id: "RC-3001", subcontractorId: "SUB-103", purchaseDate: "2025-04-08", store: "Grainger", lines: [["HEPA filter", 4, 68.4, "GTR-1040"], ["Tyvek suits (case)", 1, 112, "GTR-1040"]] },
  { id: "RC-3002", subcontractorId: "SUB-103", purchaseDate: "2025-05-30", store: "Sherwin-Williams", lines: [["Mold-resistant primer 5 gal", 2, 164.99, "GTR-1044"]] },
  { id: "RC-3003", subcontractorId: "SUB-103", purchaseDate: "2025-06-11", store: "Grainger", lines: [["Antimicrobial spray 1 gal", 6, 38.75, "GTR-1044"], ["Poly sheeting roll", 2, 54.2, "GTR-1044"]] },

  // BlueLine Plumbing — SUB-104
  { id: "RC-4001", subcontractorId: "SUB-104", purchaseDate: "2025-03-19", store: "Ferguson", lines: [["PEX pipe 1/2 in x 100 ft", 2, 48.6, "GTR-1037"], ["PEX crimp rings (bag)", 1, 19.95, "GTR-1037"]] },
  { id: "RC-4002", subcontractorId: "SUB-104", purchaseDate: "2025-06-05", store: "Home Depot", lines: [["Shut-off valve", 6, 12.48, "GTR-1043"], ["Water heater flex line", 2, 16.97, "GTR-1043"]] },

  // Ace Flooring — SUB-105
  { id: "RC-5001", subcontractorId: "SUB-105", purchaseDate: "2025-05-02", store: "Floor & Decor", lines: [["Luxury vinyl plank (box)", 22, 45.99, "GTR-1039"], ["Underlayment roll", 3, 32.5, "GTR-1039"]] },
  { id: "RC-5002", subcontractorId: "SUB-105", purchaseDate: "2025-06-12", store: "Floor & Decor", lines: [["Luxury vinyl plank (box)", 18, 45.99, "GTR-1045"], ["Transition strip", 4, 21.98, "GTR-1045"]] },
]

const fileNameFor = (receipt: SeedReceipt) =>
  `${receipt.store.replace(/[^A-Za-z0-9]+/g, "-")}-${receipt.purchaseDate}.jpg`

export const seedSubcontractorReceipts: SubcontractorReceipt[] =
  seedReceiptData.map((receipt) => ({
    id: receipt.id,
    subcontractorId: receipt.subcontractorId,
    fileName: fileNameFor(receipt),
    store: receipt.store,
    purchaseDate: receipt.purchaseDate,
    status: "Read",
  }))

export const seedSubcontractorPurchases: SubcontractorPurchase[] =
  seedReceiptData.flatMap((receipt) =>
    receipt.lines.map(([item, quantity, unitPrice, jobId], index) => ({
      id: `${receipt.id}-${index + 1}`,
      receiptId: receipt.id,
      subcontractorId: receipt.subcontractorId,
      item,
      quantity,
      unitPrice,
      jobId,
    })),
  )
