import { useState } from "react"
import { AlertTriangle, Bell } from "lucide-react"
import type { AppNotification } from "@/types/notification"

/** Header bell with a dropdown list of in-app notifications. */
export function NotificationsMenu({
  notifications,
  onOpen,
}: {
  notifications: AppNotification[]
  /** Called when the list is opened, so notifications can be marked as read. */
  onOpen: () => void
}) {
  const [open, setOpen] = useState(false)
  const unread = notifications.filter((item) => !item.read).length
  return (
    <div className="notifications-menu">
      <button
        className="icon-button notification"
        aria-label={unread ? `${unread} unread notifications` : "Notifications"}
        onClick={() => {
          if (!open) onOpen()
          setOpen(!open)
        }}
      >
        <Bell size={19} />
        {unread > 0 && <span className="notification-count">{unread}</span>}
      </button>
      {open && (
        <div className="notifications-popover">
          <header>Notifications</header>
          {notifications.length === 0 && (
            <p className="notifications-empty">No notifications yet.</p>
          )}
          {notifications.map((item) => (
            <article key={item.id} className={item.read ? "" : "unread"}>
              <AlertTriangle size={15} />
              <div>
                <strong>{item.title}</strong>
                <p>{item.message}</p>
                <small>{item.time}</small>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
