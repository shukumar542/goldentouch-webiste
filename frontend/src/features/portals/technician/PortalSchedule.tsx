import { ChevronRight, MapPin } from "lucide-react"
import { PortalHeading } from "@/features/portals/shared/PortalHeading"
import { dayOfMonth, minutesOf, monthShort, today } from "@/lib/calendarDates"
import type { CalendarEvent } from "@/types/calendar"

export function PortalSchedule({
  events,
  onOpen,
}: {
  events: CalendarEvent[]
  onOpen: (event: CalendarEvent) => void
}) {
  const now = today()
  const upcoming = events
    .filter((event) => event.date >= now)
    .sort(
      (a, b) =>
        a.date.localeCompare(b.date) || minutesOf(a.start) - minutesOf(b.start),
    )
  return (
    <>
      <PortalHeading
        eyebrow="My calendar"
        title="Upcoming schedule"
        description="Only events assigned to you are shown."
      />
      <div className="portal-agenda">
        {upcoming.length === 0 && (
          <p className="portal-empty">No upcoming events are scheduled for you.</p>
        )}
        {upcoming.map((event) => (
          <article key={event.id} onClick={() => onOpen(event)}>
            <div className="agenda-date">
              <strong>{monthShort(event.date)}</strong>
              <span>{dayOfMonth(event.date)}</span>
            </div>
            <div>
              <span>
                {event.date === now ? "Today · " : ""}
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
