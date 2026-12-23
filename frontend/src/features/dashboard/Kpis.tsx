import {
  CircleDollarSign,
  ClipboardList,
  FileSignature,
  FileText,
  HardHat,
} from "lucide-react"
import { formatCurrency } from "@/lib/format"

export function Kpis({
  metrics,
}: {
  metrics: {
    active: number
    stages: number
    estimates: number
    awaitingApproval: number
    paid: number
    jobCount: number
    signatures: number
    viewed: number
    subOutstanding: number
    openTiers: number
  }
}) {
  const cards = [
    {
      label: "Total active jobs",
      value: metrics.active.toString().padStart(2, "0"),
      note: `Across ${metrics.stages} pipeline stages`,
      icon: ClipboardList,
      tone: "blue",
    },
    {
      label: "Estimates pending",
      value: formatCurrency(metrics.estimates),
      note: `${metrics.awaitingApproval} awaiting client or insurance`,
      icon: FileText,
      tone: "gold",
    },
    {
      label: "Payments received",
      value: formatCurrency(metrics.paid),
      note: `Across ${metrics.jobCount} active & closed jobs`,
      icon: CircleDollarSign,
      tone: "green",
    },
    {
      label: "Pending e-sign",
      value: metrics.signatures.toString().padStart(2, "0"),
      note: `${metrics.viewed} viewed by recipients`,
      icon: FileSignature,
      tone: "purple",
    },
    {
      label: "Subcontractor balance",
      value: formatCurrency(metrics.subOutstanding),
      note: `${metrics.openTiers} open payment tier${metrics.openTiers === 1 ? "" : "s"}`,
      icon: HardHat,
      tone: "orange",
    },
  ]
  return (
    <div className="kpi-grid">
      {cards.map(({ label, value, note, icon: Icon, tone }) => (
        <article className="kpi-card" key={label}>
          <div className={`kpi-icon ${tone}`}>
            <Icon size={19} />
          </div>
          <span>{label}</span>
          <strong>{value}</strong>
          <small>{note}</small>
        </article>
      ))}
    </div>
  )
}
