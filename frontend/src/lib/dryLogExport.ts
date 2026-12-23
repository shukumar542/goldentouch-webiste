import {
  ENV_HEADERS,
  MOISTURE_HEADERS,
  REPORT_COMPANY,
  type ReportModel,
  downloadBlob,
} from "@/lib/dryLogReport"

// The PDF and Word libraries are large, so they load only when an export is clicked.

const GOLD: [number, number, number] = [189, 139, 45]
const NAVY: [number, number, number] = [22, 33, 53]

const loadImage = async (url: string) => {
  const blob = await (await fetch(url)).blob()
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = reject
    reader.readAsDataURL(blob)
  })
}

/** Builds a real PDF (US Letter) of the dry log report and downloads it. */
export async function exportDryLogPdf(report: ReportModel) {
  downloadBlob(await buildDryLogPdf(report), `${report.fileBase}.pdf`)
}

/** Builds the dry log report PDF (US Letter) without downloading it, e.g. to email it. */
export async function buildDryLogPdf(report: ReportModel) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ])
  const doc = new jsPDF({ unit: "pt", format: "letter" })
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  const margin = 40
  const lastY = () => (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY

  // Header
  let y = margin
  if (REPORT_COMPANY.logoUrl) {
    try {
      doc.addImage(await loadImage(REPORT_COMPANY.logoUrl), margin, y, 64, 64)
    } catch {
      /* logo missing: header still prints without it */
    }
  }
  const textX = REPORT_COMPANY.logoUrl ? margin + 76 : margin
  doc.setTextColor(...NAVY)
  doc.setFont("helvetica", "bold").setFontSize(17).text(REPORT_COMPANY.name, textX, y + 24)
  doc.setTextColor(...GOLD).setFontSize(12).text(REPORT_COMPANY.title, textX, y + 41)
  doc.setTextColor(100).setFont("helvetica", "normal").setFontSize(9).text(REPORT_COMPANY.subtitle, textX, y + 55)
  y += 70
  doc.setDrawColor(...GOLD).setLineWidth(1.5).line(margin, y, pageWidth - margin, y)

  // Client details, two pairs per row
  const pairs = report.details
  const detailRows: string[][] = []
  for (let i = 0; i < pairs.length; i += 2)
    detailRows.push([pairs[i][0], pairs[i][1], pairs[i + 1]?.[0] ?? "", pairs[i + 1]?.[1] ?? ""])
  autoTable(doc, {
    startY: y + 10,
    body: detailRows,
    theme: "plain",
    styles: { fontSize: 9, cellPadding: 3, textColor: 40 },
    columnStyles: { 0: { fontStyle: "bold", cellWidth: 95 }, 2: { fontStyle: "bold", cellWidth: 95 } },
    margin: { left: margin, right: margin },
  })
  y = lastY() + 14

  const tableStyle = {
    theme: "grid" as const,
    styles: { fontSize: 8, cellPadding: 3.5, lineColor: 210, lineWidth: 0.5, textColor: 40 },
    headStyles: { fillColor: [244, 231, 200] as [number, number, number], textColor: NAVY, fontStyle: "bold" as const },
    margin: { left: margin, right: margin },
  }

  for (const level of report.levels) {
    if (y > pageHeight - 140) {
      doc.addPage()
      y = margin
    }
    doc.setFillColor(...NAVY).rect(margin, y, pageWidth - margin * 2, 20, "F")
    doc.setTextColor(255).setFont("helvetica", "bold").setFontSize(10).text(level.heading, margin + 8, y + 13.5)
    y += 30
    for (const room of level.rooms) {
      // Keep a room's title and both tables on one page when they fit on a page.
      const rowHeight = 17
      const needed =
        30 + (room.environment.length + room.moisture.length + 4) * rowHeight + (room.equipment ? 12 : 0)
      const fitsOnOnePage = needed < pageHeight - margin * 2 - 30
      if ((fitsOnOnePage && y + needed > pageHeight - 50) || y > pageHeight - 160) {
        doc.addPage()
        y = margin
      }
      doc.setTextColor(...NAVY).setFont("helvetica", "bold").setFontSize(11).text(room.title, margin, y + 8)
      y += 14
      if (room.equipment) {
        doc.setTextColor(90).setFont("helvetica", "normal").setFontSize(8.5).text(`Equipment Installed: ${room.equipment}`, margin, y + 6)
        y += 12
      }
      autoTable(doc, { ...tableStyle, startY: y + 2, head: [ENV_HEADERS], body: room.environment.length ? room.environment : [["No environmental readings", "", "", "", "", "", ""]] })
      autoTable(doc, { ...tableStyle, startY: lastY() + 6, head: [MOISTURE_HEADERS], body: room.moisture.length ? room.moisture : [["No moisture readings", "", "", ""]] })
      y = lastY() + 18
    }
  }

  // Footer with page numbers
  const pages = doc.getNumberOfPages()
  for (let page = 1; page <= pages; page++) {
    doc.setPage(page)
    doc.setTextColor(140).setFont("helvetica", "normal").setFontSize(7.5)
    doc.text(`${REPORT_COMPANY.name} — ${REPORT_COMPANY.title}`, margin, pageHeight - 20)
    doc.text(`Page ${page} of ${pages}`, pageWidth - margin, pageHeight - 20, { align: "right" })
  }
  return doc.output("blob")
}

/** Builds a real Word (.docx) document of the dry log report and downloads it. */
export async function exportDryLogDocx(report: ReportModel) {
  const {
    AlignmentType,
    BorderStyle,
    Document,
    ImageRun,
    Packer,
    Paragraph,
    ShadingType,
    Table,
    TableCell,
    TableRow,
    TextRun,
    WidthType,
  } = await import("docx")

  const border = { style: BorderStyle.SINGLE, size: 4, color: "D2D6DC" }
  const borders = { top: border, bottom: border, left: border, right: border }
  const cell = (text: string, header = false) =>
    new TableCell({
      borders,
      shading: header ? { type: ShadingType.CLEAR, color: "auto", fill: "F4E7C8" } : undefined,
      margins: { top: 50, bottom: 50, left: 80, right: 80 },
      children: [new Paragraph({ children: [new TextRun({ text, bold: header, size: 17 })] })],
    })
  const table = (headers: string[], rows: string[][]) =>
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({ tableHeader: true, children: headers.map((h) => cell(h, true)) }),
        ...rows.map((row) => new TableRow({ children: row.map((value) => cell(value)) })),
      ],
    })
  const text = (value: string, options: { bold?: boolean; size?: number; color?: string } = {}) =>
    new TextRun({ text: value, bold: options.bold, size: options.size, color: options.color })

  let logo: Uint8Array | null = null
  if (REPORT_COMPANY.logoUrl) {
    try {
      logo = new Uint8Array(await (await fetch(REPORT_COMPANY.logoUrl)).arrayBuffer())
    } catch {
      /* logo missing: header still prints without it */
    }
  }

  const children: (InstanceType<typeof Paragraph> | InstanceType<typeof Table>)[] = [
    ...(logo
      ? [new Paragraph({ spacing: { after: 80 }, children: [new ImageRun({ type: "jpg", data: logo, transformation: { width: 64, height: 64 } })] })]
      : []),
    new Paragraph({ alignment: AlignmentType.LEFT, children: [text(REPORT_COMPANY.name, { bold: true, size: 34, color: "162135" })] }),
    new Paragraph({ children: [text(REPORT_COMPANY.title, { bold: true, size: 24, color: "BD8B2D" })] }),
    new Paragraph({ spacing: { after: 200 }, children: [text(REPORT_COMPANY.subtitle, { size: 18, color: "666666" })] }),
    ...report.details.map(
      ([label, value]) => new Paragraph({ children: [text(`${label}: `, { bold: true, size: 19 }), text(value, { size: 19 })] }),
    ),
  ]
  for (const level of report.levels) {
    children.push(
      new Paragraph({
        spacing: { before: 360, after: 120 },
        shading: { type: ShadingType.CLEAR, color: "auto", fill: "162135" },
        children: [text(` ${level.heading}`, { bold: true, size: 21, color: "FFFFFF" })],
      }),
    )
    for (const room of level.rooms) {
      children.push(new Paragraph({ spacing: { before: 200 }, children: [text(room.title, { bold: true, size: 22, color: "162135" })] }))
      if (room.equipment)
        children.push(new Paragraph({ spacing: { after: 80 }, children: [text(`Equipment Installed: ${room.equipment}`, { size: 18, color: "555555" })] }))
      children.push(table(ENV_HEADERS, room.environment.length ? room.environment : [["No environmental readings", "", "", "", "", "", ""]]))
      children.push(new Paragraph({ spacing: { after: 80 }, children: [] }))
      children.push(table(MOISTURE_HEADERS, room.moisture.length ? room.moisture : [["No moisture readings", "", "", ""]]))
    }
  }
  const doc = new Document({
    creator: "Golden Touch Restoration",
    title: `${REPORT_COMPANY.title} — ${report.details[0][1]}`,
    sections: [{ properties: { page: { margin: { top: 720, bottom: 720, left: 720, right: 720 } } }, children }],
  })
  downloadBlob(await Packer.toBlob(doc), `${report.fileBase}.docx`)
}
