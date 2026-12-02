import type { Cell } from "write-excel-file/browser"

export type ExcelColumn = {
  header: string
  /** Column width in characters. */
  width?: number
  /** Excel number format, e.g. "$#,##0.00" or "yyyy-mm-dd". */
  format?: string
}

/** Builds a real .xlsx file in the browser and downloads it. */
export async function downloadExcel(
  fileName: string,
  columns: ExcelColumn[],
  rows: (string | number | Date | null)[][],
) {
  // Loaded on demand so the Excel writer is not part of the main bundle.
  const { default: writeExcelFile } = await import("write-excel-file/browser")
  const header: Cell[] = columns.map((column) => ({
    value: column.header,
    fontWeight: "bold",
    backgroundColor: "#F4E7C8",
  }))
  const body: Cell[][] = rows.map((row) =>
    row.map((value, index) => {
      if (value === null || value === "") return null
      const format = columns[index]?.format
      return format ? { value, format } : value
    }),
  )
  await writeExcelFile([header, ...body], {
    columns: columns.map((column) => ({ width: column.width ?? 16 })),
    stickyRowsCount: 1,
  }).toFile(fileName)
}

/** Turns an ISO `YYYY-MM-DD` string into a Date (local time) for Excel cells. */
export const isoToDate = (iso: string) => {
  const [year, month, day] = iso.split("-").map(Number)
  return new Date(year, month - 1, day)
}
