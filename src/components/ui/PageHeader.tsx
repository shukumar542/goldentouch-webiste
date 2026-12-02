import type { ReactNode } from "react"
import { Plus } from "lucide-react"

export function PageHeader({
  eyebrow,
  title,
  description,
  label,
  onAction,
  icon = <Plus size={16} />,
}: {
  eyebrow: string
  title: string
  description: string
  label: string
  onAction: () => void
  icon?: ReactNode
}) {
  return (
    <div className="page-heading">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      <button className="button primary" onClick={onAction}>
        {icon}
        {label}
      </button>
    </div>
  )
}
