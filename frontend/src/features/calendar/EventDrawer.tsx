import { CalendarDays, Clock3, MapPin, PenLine, Send, X } from "lucide-react"
import { InfoSection } from "@/components/ui/InfoSection"
import { longDate } from "@/lib/calendarDates"
import type { CalendarEvent } from "@/types/calendar"

export function EventDrawer({
  event,
  onClose,
  onEdit,
  onNotify,
}: {
  event: CalendarEvent
  onClose: () => void
  onEdit: () => void
  onNotify: () => void
}) {
  return (
    <div className="drawer-layer">
      <button
        className="drawer-scrim"
        aria-label="Close event"
        onClick={onClose}
      />
      <aside className="drawer event-drawer">
        <div className="drawer-head">
          <div>
            <span
              className={`event-type-chip ${event.type.toLowerCase().replace("-", "")}`}
            >
              {event.type}
            </span>
            <h2>{event.title}</h2>
            <p>
              {event.jobId} · {event.client}
            </p>
          </div>
          <button className="icon-button" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <div className="event-hero">
          <div>
            <CalendarDays size={18} />
            <span>{longDate(event.date)}</span>
          </div>
          <div>
            <Clock3 size={18} />
            <span>
              {event.start} – {event.end}
            </span>
          </div>
          <div>
            <MapPin size={18} />
            <span>{event.address}</span>
          </div>
        </div>
        <div className="drawer-content">
          <InfoSection
            title="Schedule details"
            rows={[
              ["Client", event.client],
              ["Job scope", event.scope],
              ["Project manager", event.manager],
              ["Technicians", event.technicians],
              ["Subcontractors", event.subcontractors],
              ["Adjuster", event.adjuster],
              ["Notification", event.notification],
              ["Notes", event.notes || "No notes"],
            ]}
          />
        </div>
        <div className="drawer-footer">
          <button className="button secondary" onClick={onNotify}>
            <Send size={14} /> Notify Team
          </button>
          <button className="button primary" onClick={onEdit}>
            <PenLine size={14} /> Edit Event
          </button>
        </div>
      </aside>
    </div>
  )
}
