import { BRAND_LOGO_URL } from "@/constants/brand"
import { longDate, today } from "@/lib/calendarDates"
import { downloadBlob } from "@/lib/dryLogReport"
import { formatCurrency } from "@/lib/format"
import type { Job } from "@/types/job"
import type { AuditEntry } from "@/types/settings"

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

/** One-page job summary (details, money, team, recent activity) as a US Letter PDF. */
export async function downloadJobSummaryPdf(job: Job, activity: AuditEntry[] = []) {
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

  let y = margin
  let textX = margin
  try {
    doc.addImage(await loadImage(BRAND_LOGO_URL), margin, y, 52, 52)
    textX = margin + 64
  } catch {
    /* logo missing: header still prints without it */
  }
  doc.setTextColor(...NAVY).setFont("helvetica", "bold").setFontSize(16)
  doc.text("GOLDEN TOUCH RESTORATION", textX, y + 22)
  doc.setTextColor(...GOLD).setFontSize(10).text("Job summary", textX, y + 38)
  doc.setTextColor(...NAVY).setFontSize(18).text(job.id, pageWidth - margin, y + 22, { align: "right" })
  doc.setTextColor(110).setFont("helvetica", "normal").setFontSize(9)
  doc.text(`Prepared ${longDate(today())}`, pageWidth - margin, y + 38, { align: "right" })
  y += 64
  doc.setDrawColor(...GOLD).setLineWidth(1.5).line(margin, y, pageWidth - margin, y)

  const section = (title: string, rows: string[][], startY: number) => {
    doc.setTextColor(...NAVY).setFont("helvetica", "bold").setFontSize(11).text(title, margin, startY)
    autoTable(doc, {
      startY: startY + 6,
      body: rows,
      theme: "plain",
      styles: { fontSize: 9.5, cellPadding: { top: 3.5, bottom: 3.5, left: 0, right: 8 }, textColor: 40 },
      columnStyles: {
        0: { fontStyle: "bold", textColor: 110, cellWidth: 110 },
        2: { fontStyle: "bold", textColor: 110, cellWidth: 110 },
      },
      margin: { left: margin, right: margin },
    })
    return lastY() + 20
  }

  y = section(
    "Client and property",
    [
      ["Client", job.client, "Phone", job.phone || "—"],
      ["Property", job.address, "Job type", job.type],
      ["Claim number", job.claim || "—", "Carrier", job.carrier || "—"],
      ["Stage", job.stage, "Priority", job.priority],
      ["Scheduled", job.scheduled, "Days in stage", String(job.days)],
    ],
    y + 24,
  )
  y = section(
    "Money",
    [
      ["Estimate", formatCurrency(job.estimate), "Collected", formatCurrency(job.paid)],
      ["Outstanding", formatCurrency(Math.max(job.estimate - job.paid, 0)), "Subcontractor balance", formatCurrency(job.subOutstanding)],
    ],
    y,
  )
  y = section(
    "Team",
    [
      ["Project manager", job.manager || "Unassigned", "Technicians", job.technicians || "Unassigned"],
      ["Subcontractor", job.subcontractor || "Unassigned", "Sub status", job.subStatus || "—"],
    ],
    y,
  )

  doc.setTextColor(...NAVY).setFont("helvetica", "bold").setFontSize(11).text("Scope", margin, y)
  doc.setTextColor(50).setFont("helvetica", "normal").setFontSize(10)
  const scope = doc.splitTextToSize(job.description || "—", pageWidth - margin * 2)
  doc.text(scope, margin, y + 15)
  y += 15 + scope.length * 13 + 14

  if (activity.length) {
    doc.setTextColor(...NAVY).setFont("helvetica", "bold").setFontSize(11).text("Recent activity", margin, y)
    autoTable(doc, {
      startY: y + 6,
      head: [["When", "Action", "By"]],
      body: activity.slice(0, 12).map((entry) => [entry.timestamp, entry.action, entry.user]),
      theme: "grid",
      headStyles: { fillColor: NAVY, textColor: 255, fontSize: 9 },
      styles: { fontSize: 8.5, cellPadding: 5, lineColor: [225, 228, 233] },
      margin: { left: margin, right: margin },
    })
  }

  const pages = doc.getNumberOfPages()
  for (let page = 1; page <= pages; page += 1) {
    doc.setPage(page)
    doc.setTextColor(140).setFontSize(8)
    doc.text(`Golden Touch Restoration · ${job.id}`, margin, pageHeight - 26)
    doc.text(`Page ${page} of ${pages}`, pageWidth - margin, pageHeight - 26, { align: "right" })
  }
  downloadBlob(doc.output("blob"), `${job.id}-summary.pdf`)
}
