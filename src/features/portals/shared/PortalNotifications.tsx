import { Bell } from "lucide-react"
import { PortalHeading } from "@/features/portals/shared/PortalHeading"

export function PortalNotifications({ items }: { items: string[][] }) {
  return (
    <>
      <PortalHeading
        eyebrow="Activity center"
        title="Notifications"
        description="Assignment and schedule updates relevant to your role."
      />
      <div className="portal-notifications">
        {items.map(([title, text, time]) => (
          <article key={title + time}>
            <div>
              <Bell size={16} />
            </div>
            <span>
              <strong>{title}</strong>
              <p>{text}</p>
              <small>{time}</small>
            </span>
          </article>
        ))}
      </div>
    </>
  )
}
