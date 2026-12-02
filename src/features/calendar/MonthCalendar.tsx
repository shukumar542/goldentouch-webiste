import type { CalendarEvent } from "@/types/calendar"

export function MonthCalendar({
  events,
  onSelect,
}: {
  events: CalendarEvent[]
  onSelect: (event: CalendarEvent) => void
}) {
  const days = Array.from({ length: 35 }, (_, index) => index - 1)
  return (
    <div className="work-month-grid">
      {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
        <div className="weekday" key={day}>
          {day}
        </div>
      ))}
      {days.map((day, index) => (
        <div
          className={`work-day ${day < 1 || day > 30 ? "muted" : ""}`}
          key={index}
        >
          <span>{day < 1 ? 31 + day : day > 30 ? day - 30 : day}</span>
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
