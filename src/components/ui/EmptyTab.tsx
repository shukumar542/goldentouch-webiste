import type { ReactNode } from "react"

export function EmptyTab({
  icon,
  title,
  text,
}: {
  icon: ReactNode
  title: string
  text: string
}) {
  return (
    <div className="tab-placeholder">
      <div>{icon}</div>
      <h3>{title}</h3>
      <p>{text}</p>
      <button className="button secondary">Open module</button>
    </div>
  )
}
