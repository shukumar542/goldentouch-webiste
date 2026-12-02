import { Plus } from "lucide-react"

export function ModuleHeader({
  eyebrow,
  title,
  description,
  action,
  actionLabel,
}: {
  eyebrow: string
  title: string
  description: string
  action: () => void
  actionLabel: string
}) {
  return (
    <div className="page-heading">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      <button className="button primary" onClick={action}>
        <Plus size={16} /> {actionLabel}
      </button>
    </div>
  )
}
