/**
 * Cheque reading in the browser with tesseract.js (OCR). The engine, worker and English
 * language data are served from this site (/ocr/, copied by scripts/copy-ocr-assets.mjs),
 * so the cheque image never leaves the user's computer for reading. The result is a
 * suggestion: the user always reviews and corrects it before the payment is saved.
 */
export type ChequeReading = {
  amount: number | null
  chequeNumber: string
  /** "YYYY-MM-DD" */
  chequeDate: string
  payer: string
  /** Everything the OCR read, shown to help the user check the values. */
  text: string
}

/** Images the browser can decode; PDFs and HEIC photos are attached without reading. */
export const canReadCheque = (file: File) => ["image/jpeg", "image/png", "image/webp", "image/gif", "image/bmp"].includes(file.type)

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"]
const pad = (value: number) => String(value).padStart(2, "0")

const validDate = (year: number, month: number, day: number) => {
  if (year < 100) year += 2000
  if (year < 2000 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) return ""
  return `${year}-${pad(month)}-${pad(day)}`
}

function findDate(text: string) {
  const numeric = /\b(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})\b/.exec(text)
  if (numeric) {
    const date = validDate(Number(numeric[3]), Number(numeric[1]), Number(numeric[2]))
    if (date) return date
  }
  const iso = /\b(20\d{2})-(\d{2})-(\d{2})\b/.exec(text)
  if (iso) return validDate(Number(iso[1]), Number(iso[2]), Number(iso[3]))
  const named = /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2}),?\s+(\d{4})\b/i.exec(text)
  if (named) return validDate(Number(named[3]), MONTHS.indexOf(named[1]!.toLowerCase()) + 1, Number(named[2]))
  return ""
}

const toNumber = (raw: string) => {
  const value = Number(raw.replace(/[,\s]/g, ""))
  return Number.isFinite(value) && value > 0 && value < 10_000_000_000 ? value : null
}

/**
 * The cheque amount: a "$" amount wins (cheques print "$***10,000.00"); otherwise an amount
 * next to the word AMOUNT; otherwise the largest money-looking number with cents.
 */
function findAmount(text: string) {
  const dollar = [...text.matchAll(/\$\s*[*\s]*((?:\d{1,3}(?:[,\s]\d{3})+|\d+)\.\d{2})\b/g)]
    .map((match) => toNumber(match[1]!))
    .filter((value): value is number => value !== null)
  if (dollar.length) return Math.max(...dollar)
  const labelled = /amount[^\d\n]{0,12}((?:\d{1,3}(?:,\d{3})+|\d+)\.\d{2})/i.exec(text)
  if (labelled) return toNumber(labelled[1]!)
  const any = [...text.matchAll(/\b((?:\d{1,3}(?:,\d{3})+|\d+)\.\d{2})\b/g)]
    .map((match) => toNumber(match[1]!))
    .filter((value): value is number => value !== null)
  return any.length ? Math.max(...any) : null
}

function findChequeNumber(text: string) {
  const labelled = /che(?:ck|que)\s*(?:no\.?|number|num\.?|#)\s*[:#]?\s*(\d{3,12})\b/i.exec(text)
  if (labelled) return labelled[1]!
  // A bare "No. 004521", but not a claim, policy, loan or account number.
  for (const match of text.matchAll(/(\w+)?\s*\bno\.\s*[:#]?\s*(\d{3,12})\b/gi)) {
    if (!/^(claim|policy|loan|account|acct|routing|file|ref|reference|invoice)$/i.test(match[1] ?? "")) return match[2]!
  }
  return ""
}

const PAYER_WORDS =
  /(insurance|mutual|assurance|casualty|indemnity|underwriters|state farm|allstate|geico|progressive|farmers|nationwide|usaa|liberty|travelers|chubb|hartford|erie|amica|safeco|citizens)/i

function findPayer(text: string) {
  const line = text
    .split("\n")
    .map((row) => row.trim())
    .find((row) => PAYER_WORDS.test(row) && !/pay to the order/i.test(row))
  if (!line) return ""
  // The cheque number or date is often printed on the same line as the company name.
  const name = line.replace(/\b(che(?:ck|que)\b|no\.|date\b|\$|\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}).*$/i, "")
  return name.replace(/[^\w&.,'\- ]+/g, "").replace(/\s+/g, " ").replace(/[\s,.-]+$/, "").trim().slice(0, 120)
}

/** Pulls the payment details out of the text the OCR read from a cheque. */
export function parseCheque(text: string): ChequeReading {
  return { amount: findAmount(text), chequeNumber: findChequeNumber(text), chequeDate: findDate(text), payer: findPayer(text), text }
}

/** Reads a cheque image. `onProgress` gets 0–1 while the engine loads and reads. */
export async function readCheque(file: File, onProgress?: (progress: number) => void): Promise<ChequeReading> {
  const { createWorker, OEM } = await import("tesseract.js")
  const worker = await createWorker("eng", OEM.LSTM_ONLY, {
    workerPath: "/ocr/worker.min.js",
    corePath: "/ocr",
    langPath: "/ocr",
    gzip: true,
    workerBlobURL: false,
    logger: (message) => {
      if (message.status === "recognizing text") onProgress?.(0.3 + message.progress * 0.7)
      else if (typeof message.progress === "number") onProgress?.(Math.min(0.3, message.progress * 0.3))
    },
  })
  try {
    const { data } = await worker.recognize(file)
    return parseCheque(data.text)
  } finally {
    await worker.terminate()
  }
}
