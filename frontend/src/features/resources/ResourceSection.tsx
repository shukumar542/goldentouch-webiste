import type { ReactNode } from "react"

export function ResourceSection({
  number,
  icon,
  title,
  description,
  badge,
  action,
  children,
}: {
  number: string
  icon: ReactNode
  title: string
  description: string
  badge?: string
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="resource-section">
      <header>
        <div className="resource-section-number">{icon}</div>
        <div>
          <h3>
            {number} · {title}
          </h3>
          <p>{description}</p>
        </div>
        {badge && <em>{badge}</em>}
        {action}
      </header>
      <div className="resource-section-body">{children}</div>
    </section>
  )
}
