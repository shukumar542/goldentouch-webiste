import { ChevronRight, MapPin } from "lucide-react"
import { PortalHeading } from "@/features/portals/shared/PortalHeading"
import type { CalendarEvent } from "@/types/calendar"

export function PortalSchedule({
  events,
  onOpen,
}: {
  events: CalendarEvent[]
  onOpen: (event: CalendarEvent) => void
}) {
  return (
    <>
      <PortalHeading
        eyebrow="My calendar"
        title="Upcoming schedule"
        description="Only events assigned to you are shown."
      />
      <div className="portal-agenda">
        {events.map((event) => (
          <article key={event.id} onClick={() => onOpen(event)}>
            <div className="agenda-date">
              <strong>JUN</strong>
              <span>{event.date}</span>
            </div>
            <div>
              <span>
                {event.start} – {event.end}
              </span>
              <h3>{event.title}</h3>
              <p>
                {event.jobId} · {event.client}
              </p>
              <small>
                <MapPin size={12} />
                {event.address}
              </small>
            </div>
            <ChevronRight size={17} />
          </article>
        ))}
      </div>
    </>
  )
}
