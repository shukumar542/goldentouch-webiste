import type { ReactNode } from "react"

export function EmptyTab({
  icon,
  title,
  text,
  actionLabel = "Open module",
  onAction,
}: {
  icon: ReactNode
  title: string
  text: string
  actionLabel?: string
  /** Without it the button is not shown. */
  onAction?: () => void
}) {
  return (
    <div className="tab-placeholder">
      <div>{icon}</div>
      <h3>{title}</h3>
      <p>{text}</p>
      {onAction && (
        <button className="button secondary" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  )
}
