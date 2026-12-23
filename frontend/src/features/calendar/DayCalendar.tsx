import { MapPin } from "lucide-react"
import { dayOfMonth, minutesOf, monthShort, weekdayName } from "@/lib/calendarDates"
import type { CalendarEvent } from "@/types/calendar"

const hourLabel = (hour: number) => `${hour % 12 || 12}:00 ${hour >= 12 ? "PM" : "AM"}`

export function DayCalendar({
  events,
  cursor,
  onSelect,
}: {
  events: CalendarEvent[]
  /** The day to show */
  cursor: string
  onSelect: (event: CalendarEvent) => void
}) {
  const dayEvents = events
    .filter((event) => event.date === cursor)
    .sort((a, b) => minutesOf(a.start) - minutesOf(b.start))
  const hourOf = (event: CalendarEvent) => {
    const minutes = minutesOf(event.start)
    return Number.isNaN(minutes) ? 8 : Math.floor(minutes / 60)
  }
  // Working hours, widened to fit any earlier or later event.
  const first = Math.min(7, ...dayEvents.map(hourOf))
  const last = Math.max(18, ...dayEvents.map(hourOf))
  const hours = Array.from({ length: last - first + 1 }, (_, index) => first + index)
  return (
    <div className="day-view">
      <div className="day-sidebar">
        <strong>{weekdayName(cursor)}</strong>
        <span>
          {monthShort(cursor)} {dayOfMonth(cursor)}
        </span>
        <small>
          {dayEvents.length} scheduled event{dayEvents.length === 1 ? "" : "s"}
        </small>
      </div>
      <div className="day-agenda">
        {hours.map((hour) => (
          <div className="agenda-row" key={hour}>
            <span>{hourLabel(hour)}</span>
            <div>
              {dayEvents
                .filter((event) => hourOf(event) === hour)
                .map((event) => (
                  <button
                    className={`agenda-event ${event.type.toLowerCase().replace("-", "")}`}
                    key={event.id}
                    onClick={() => onSelect(event)}
                  >
                    <strong>
                      {event.start} – {event.end} · {event.title}
                    </strong>
                    <span>
                      {event.jobId} · {event.client}
                    </span>
                    <small>
                      <MapPin size={12} />
                      {event.address}
                    </small>
                  </button>
                ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
