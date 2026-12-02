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
    estimates: number
    paid: number
    signatures: number
    subOutstanding: number
  }
}) {
  const cards = [
    {
      label: "Total active jobs",
      value: metrics.active.toString().padStart(2, "0"),
      note: "Across 8 pipeline stages",
      icon: ClipboardList,
      tone: "blue",
    },
    {
      label: "Estimates pending",
      value: formatCurrency(metrics.estimates),
      note: "3 require follow-up",
      icon: FileText,
      tone: "gold",
    },
    {
      label: "Paid this month",
      value: formatCurrency(metrics.paid),
      note: "Across active & closed jobs",
      icon: CircleDollarSign,
      tone: "green",
    },
    {
      label: "Pending e-sign",
      value: metrics.signatures.toString().padStart(2, "0"),
      note: "2 viewed by recipients",
      icon: FileSignature,
      tone: "purple",
    },
    {
      label: "Subcontractor balance",
      value: formatCurrency(metrics.subOutstanding),
      note: "5 open payment tiers",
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
