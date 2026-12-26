import type { Cell } from "write-excel-file/browser"

export type ExcelColumn = {
  header: string
  /** Column width in characters. */
  width?: number
  /** Excel number format, e.g. "$#,##0.00" or "yyyy-mm-dd". */
  format?: string
}

type ExcelRow = (string | number | Date | null)[]

const headerRow = (columns: ExcelColumn[]): Cell[] =>
  columns.map((column) => ({ value: column.header, fontWeight: "bold", backgroundColor: "#F4E7C8" }))

const bodyRows = (columns: ExcelColumn[], rows: ExcelRow[]): Cell[][] =>
  rows.map((row) =>
    row.map((value, index) => {
      if (value === null || value === "") return null
      const format = columns[index]?.format
      return format ? { value, format } : value
    }),
  )

/** Builds a real .xlsx file in the browser and downloads it. */
export async function downloadExcel(fileName: string, columns: ExcelColumn[], rows: ExcelRow[]) {
  // Loaded on demand so the Excel writer is not part of the main bundle.
  const { default: writeExcelFile } = await import("write-excel-file/browser")
  await writeExcelFile([headerRow(columns), ...bodyRows(columns, rows)], {
    columns: columns.map((column) => ({ width: column.width ?? 16 })),
    stickyRowsCount: 1,
  }).toFile(fileName)
}

/** Like downloadExcel, with one worksheet per entry. */
export async function downloadExcelSheets(fileName: string, sheets: { name: string; columns: ExcelColumn[]; rows: ExcelRow[] }[]) {
  const { default: writeExcelFile } = await import("write-excel-file/browser")
  await writeExcelFile(
    sheets.map((sheet) => ({
      sheet: sheet.name,
      data: [headerRow(sheet.columns), ...bodyRows(sheet.columns, sheet.rows)],
      columns: sheet.columns.map((column) => ({ width: column.width ?? 16 })),
      stickyRowsCount: 1,
    })),
  ).toFile(fileName)
}

/** Turns an ISO `YYYY-MM-DD` string into a Date (local time) for Excel cells. */
export const isoToDate = (iso: string) => {
  const [year, month, day] = iso.split("-").map(Number)
  return new Date(year, month - 1, day)
}
