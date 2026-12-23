import { BRAND_LOGO_URL } from "@/constants/brand"
import { downloadBlob } from "@/lib/dryLogReport"
import { formatCurrencyPrecise } from "@/lib/format"
import type { Estimate } from "@/types/estimate"
import type { Job } from "@/types/job"

// jsPDF is large, so it loads only when the download is clicked.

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

/** Builds the estimate as a US Letter PDF and downloads it ("EST-25-184.pdf"). */
export async function downloadEstimatePdf(
  estimate: Estimate,
  job?: Pick<Job, "address" | "claim" | "carrier">,
) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ])
  const doc = new jsPDF({ unit: "pt", format: "letter" })
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  const margin = 48
  const lastY = () =>
    (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY

  // Brand header
  let y = margin
  let textX = margin
  try {
    doc.addImage(await loadImage(BRAND_LOGO_URL), margin, y, 60, 60)
    textX = margin + 72
  } catch {
    /* logo missing: header still prints without it */
  }
  doc.setTextColor(...NAVY)
  doc.setFont("helvetica", "bold").setFontSize(17).text("GOLDEN TOUCH RESTORATION", textX, y + 26)
  doc.setTextColor(...GOLD).setFontSize(10).text("Restoration Specialist", textX, y + 42)
  doc.setTextColor(...NAVY).setFontSize(22).text("ESTIMATE", pageWidth - margin, y + 26, { align: "right" })
  doc.setTextColor(90).setFont("helvetica", "normal").setFontSize(10)
  doc.text(estimate.id, pageWidth - margin, y + 42, { align: "right" })
  y += 72
  doc.setDrawColor(...GOLD).setLineWidth(1.5).line(margin, y, pageWidth - margin, y)

  // Details
  autoTable(doc, {
    startY: y + 14,
    body: [
      ["Prepared for", estimate.client, "Estimate date", estimate.date],
      ["Property", job?.address || "—", "Linked job", estimate.jobId],
      ["Claim number", job?.claim || "—", "Insurance carrier", job?.carrier || "—"],
      ["Recipient", estimate.recipient || "—", "Status", estimate.status],
    ],
    theme: "plain",
    styles: { fontSize: 9.5, cellPadding: { top: 4, bottom: 4, left: 0, right: 8 }, textColor: 40 },
    columnStyles: {
      0: { fontStyle: "bold", textColor: 110, cellWidth: 90 },
      2: { fontStyle: "bold", textColor: 110, cellWidth: 100 },
    },
    margin: { left: margin, right: margin },
  })

  // Scope of work
  y = lastY() + 22
  doc.setTextColor(...NAVY).setFont("helvetica", "bold").setFontSize(11).text("Scope of work", margin, y)
  doc.setTextColor(50).setFont("helvetica", "normal").setFontSize(10)
  const scope = doc.splitTextToSize(estimate.scope || "—", pageWidth - margin * 2)
  doc.text(scope, margin, y + 16)
  y += 16 + scope.length * 13

  // Line items
  if (estimate.lineItems?.length) {
    autoTable(doc, {
      startY: y + 8,
      head: [["Item", "Qty", "Unit", "Unit price", "Total"]],
      body: estimate.lineItems.map((item) => [
        item.description,
        String(item.quantity),
        item.unit || "",
        formatCurrencyPrecise(item.unitPrice),
        formatCurrencyPrecise(item.quantity * item.unitPrice),
      ]),
      theme: "grid",
      headStyles: { fillColor: [244, 246, 249], textColor: 60, fontSize: 9 },
      styles: { fontSize: 9, cellPadding: 6, lineColor: [225, 228, 233] },
      columnStyles: { 1: { halign: "right", cellWidth: 45 }, 2: { cellWidth: 55 }, 3: { halign: "right", cellWidth: 85 }, 4: { halign: "right", cellWidth: 90 } },
      margin: { left: margin, right: margin },
    })
    y = lastY() + 6
  }

  // Totals
  const balance = Math.max(estimate.amount - estimate.paid, 0)
  autoTable(doc, {
    startY: y + 14,
    head: [["", "Amount"]],
    body: [
      ["Total estimate", formatCurrencyPrecise(estimate.amount)],
      ["Paid to date", formatCurrencyPrecise(estimate.paid)],
      ["Balance due", formatCurrencyPrecise(balance)],
    ],
    theme: "grid",
    headStyles: { fillColor: NAVY, textColor: 255, fontSize: 9.5 },
    styles: { fontSize: 10, cellPadding: 7, lineColor: [225, 228, 233] },
    columnStyles: { 1: { halign: "right", cellWidth: 140 } },
    didParseCell: (cell) => {
      if (cell.section === "body" && cell.row.index === 2) {
        cell.cell.styles.fontStyle = "bold"
        cell.cell.styles.fillColor = [251, 243, 223]
      }
    },
    margin: { left: pageWidth / 2, right: margin },
  })

  // Footer on every page
  const pages = doc.getNumberOfPages()
  for (let page = 1; page <= pages; page += 1) {
    doc.setPage(page)
    doc.setDrawColor(225).setLineWidth(0.5).line(margin, pageHeight - 40, pageWidth - margin, pageHeight - 40)
    doc.setTextColor(140).setFontSize(8)
    doc.text(`Golden Touch Restoration · ${estimate.id}`, margin, pageHeight - 26)
    doc.text(`Page ${page} of ${pages}`, pageWidth - margin, pageHeight - 26, { align: "right" })
  }

  downloadBlob(doc.output("blob"), `${estimate.id}.pdf`)
}
