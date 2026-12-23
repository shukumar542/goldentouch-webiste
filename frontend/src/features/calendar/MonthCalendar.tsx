import { dayOfMonth, monthGrid, sameMonth, today } from "@/lib/calendarDates"
import type { CalendarEvent } from "@/types/calendar"

export function MonthCalendar({
  events,
  cursor,
  onSelect,
  onOpenDay,
}: {
  events: CalendarEvent[]
  /** Any day in the month to show */
  cursor: string
  onSelect: (event: CalendarEvent) => void
  onOpenDay: (day: string) => void
}) {
  const now = today()
  return (
    <div className="work-month-grid">
      {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
        <div className="weekday" key={day}>
          {day}
        </div>
      ))}
      {monthGrid(cursor).map((day) => (
        <div
          className={`work-day ${sameMonth(day, cursor) ? "" : "muted"} ${day === now ? "today" : ""}`}
          key={day}
        >
          <button className="work-day-number" onClick={() => onOpenDay(day)}>
            {dayOfMonth(day)}
          </button>
          {events
            .filter((event) => event.date === day)
            .map((event) => (
              <button
                className={`work-event ${event.type.toLowerCase().replace("-", "")}`}
                key={event.id}
                onClick={() => onSelect(event)}
              >
                <strong>
                  {event.start} · {event.title}
                </strong>
                <small>{event.client}</small>
              </button>
            ))}
        </div>
      ))}
    </div>
  )
}
