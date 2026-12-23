import { useEffect } from "react"
import { Bell } from "lucide-react"
import { PortalHeading } from "@/features/portals/shared/PortalHeading"
import type { AppNotification } from "@/types/notification"

export function PortalNotifications({
  notifications,
  onRead,
}: {
  notifications: AppNotification[]
  /** Marks everything as read once the page has been opened. */
  onRead: () => void
}) {
  const hasUnread = notifications.some((item) => !item.read)
  useEffect(() => {
    if (hasUnread) onRead()
  }, [hasUnread]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <PortalHeading
        eyebrow="Activity center"
        title="Notifications"
        description="Assignment and schedule updates relevant to your role."
      />
      <div className="portal-notifications">
        {notifications.length === 0 && (
          <p className="portal-empty">No notifications yet.</p>
        )}
        {notifications.map((item) => (
          <article key={item.id} className={item.read ? "" : "unread"}>
            <div>
              <Bell size={16} />
            </div>
            <span>
              <strong>{item.title}</strong>
              <p>{item.message}</p>
              <small>{item.time}</small>
            </span>
          </article>
        ))}
      </div>
    </>
  )
}
