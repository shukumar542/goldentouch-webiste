import { dayOfMonth, minutesOf, today, weekdayName, weekOf } from "@/lib/calendarDates"
import type { CalendarEvent } from "@/types/calendar"

export function WeekCalendar({
  events,
  cursor,
  onSelect,
  onOpenDay,
}: {
  events: CalendarEvent[]
  /** Any day in the week to show */
  cursor: string
  onSelect: (event: CalendarEvent) => void
  onOpenDay: (day: string) => void
}) {
  const now = today()
  return (
    <div className="week-view">
      {weekOf(cursor).map((day) => (
        <div className={`week-column ${day === now ? "today" : ""}`} key={day}>
          <button className="week-column-head" onClick={() => onOpenDay(day)}>
            <strong>{weekdayName(day, "short")}</strong>
            <span>{dayOfMonth(day)}</span>
          </button>
          <div className="week-events">
            {events
              .filter((event) => event.date === day)
              .sort((a, b) => minutesOf(a.start) - minutesOf(b.start))
              .map((event) => (
                <button
                  className={`week-event ${event.type.toLowerCase().replace("-", "")}`}
                  key={event.id}
                  onClick={() => onSelect(event)}
                >
                  <strong>
                    {event.start} – {event.end}
                  </strong>
                  <span>{event.title}</span>
                  <small>{event.jobId}</small>
                </button>
              ))}
          </div>
        </div>
      ))}
    </div>
  )
}
