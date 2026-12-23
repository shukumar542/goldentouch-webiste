/**
 * SIMULATED receipt reading (OCR). No OCR provider is connected yet, so this
 * returns believable lines for the subcontractor's trade, deterministic per file
 * name. Replace the body with a real document-AI call (e.g. AWS Textract
 * AnalyzeExpense) and keep the return shape.
 */
export type ReadReceiptResult = {
  store: string
  purchaseDate: string
  lines: { item: string; quantity: number; unitPrice: number }[]
}

type Catalog = { stores: string[]; items: [string, number][] }

const catalogs: Record<string, Catalog> = {
  roof: {
    stores: ["ABC Supply", "Beacon Roofing Supply", "Home Depot"],
    items: [["Architectural shingles (bundle)", 38.5], ["Roof underlayment roll", 89], ["Roofing nails 50 lb", 64.97], ["Drip edge 10 ft", 8.48], ["Roof sealant tube", 9.98]],
  },
  demo: {
    stores: ["Home Depot", "Lowe's"],
    items: [["Contractor bags (box)", 24.97], ["Reciprocating saw blades", 21.98], ["Dust masks N95 (box)", 27.48], ["Pry bar 36 in", 34.98]],
  },
  mold: {
    stores: ["Grainger", "Sherwin-Williams"],
    items: [["HEPA filter", 68.4], ["Antimicrobial spray 1 gal", 38.75], ["Poly sheeting roll", 54.2], ["Tyvek suits (case)", 112]],
  },
  plumb: {
    stores: ["Ferguson", "Home Depot"],
    items: [["PEX pipe 1/2 in x 100 ft", 48.6], ["Shut-off valve", 12.48], ["PEX crimp rings (bag)", 19.95], ["Water heater flex line", 16.97]],
  },
  floor: {
    stores: ["Floor & Decor", "Lowe's"],
    items: [["Luxury vinyl plank (box)", 45.99], ["Underlayment roll", 32.5], ["Transition strip", 21.98], ["Flooring adhesive 4 gal", 89.97]],
  },
  general: {
    stores: ["Home Depot", "Lowe's"],
    items: [["Utility knife blades", 9.97], ["Duct tape", 7.98], ["Work gloves (pack)", 14.97], ["Extension cord 50 ft", 39.98]],
  },
}

const catalogFor = (trade: string) => {
  const t = trade.toLowerCase()
  if (t.includes("roof")) return catalogs.roof!
  if (t.includes("demo")) return catalogs.demo!
  if (t.includes("mold")) return catalogs.mold!
  if (t.includes("plumb")) return catalogs.plumb!
  if (t.includes("floor")) return catalogs.floor!
  return catalogs.general!
}

const hash = (text: string) => [...text].reduce((value, char) => (value * 31 + char.charCodeAt(0)) >>> 0, 7)

export async function readReceipt(fileName: string, trade: string, today: string): Promise<ReadReceiptResult> {
  const catalog = catalogFor(trade)
  const seed = hash(fileName)
  const lines = Array.from({ length: 1 + (seed % 3) }, (_, index) => {
    const [item, unitPrice] = catalog.items[(seed + index * 7) % catalog.items.length]!
    return { item, unitPrice, quantity: 1 + ((seed >> (index + 2)) % 6) }
  })
  return { store: catalog.stores[seed % catalog.stores.length]!, purchaseDate: today, lines }
}
