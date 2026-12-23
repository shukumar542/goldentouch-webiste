import { minutesOf, shortDate, today, weekdayName, weekOf } from "@/lib/calendarDates"
import type { CalendarEvent } from "@/types/calendar"

export function CrewCalendar({
  events,
  cursor,
  onSelect,
}: {
  events: CalendarEvent[]
  /** Any day in the work week to show */
  cursor: string
  onSelect: (event: CalendarEvent) => void
}) {
  const days = weekOf(cursor, 5) // Monday to Friday
  const now = today()
  const weekEvents = events.filter((event) => days.includes(event.date))
  // Everyone on this week's events: managers first, then technicians.
  const crews = [
    ...new Set(
      weekEvents.flatMap((event) => [
        event.manager,
        ...event.technicians.split(",").map((name) => name.trim()),
      ]),
    ),
  ].filter(Boolean)
  const onEvent = (event: CalendarEvent, crew: string) =>
    event.manager === crew ||
    event.technicians.split(",").some((name) => name.trim() === crew)
  return (
    <div className="crew-view">
      <div className="crew-head">
        <span>Team member</span>
        {days.map((day) => (
          <strong className={day === now ? "today" : ""} key={day}>
            {weekdayName(day, "short")} {shortDate(day)}
          </strong>
        ))}
      </div>
      {crews.length === 0 && (
        <p className="calendar-empty">No crew assignments this week.</p>
      )}
      {crews.map((crew) => (
        <div className="crew-row" key={crew}>
          <div className="crew-person">
            <div className="client-avatar">
              {crew
                .split(" ")
                .map((word) => word[0])
                .join("")}
            </div>
            <span>{crew}</span>
          </div>
          {days.map((day) => (
            <div key={day}>
              {weekEvents
                .filter((event) => event.date === day && onEvent(event, crew))
                .sort((a, b) => minutesOf(a.start) - minutesOf(b.start))
                .map((event) => (
                  <button
                    className={`crew-event ${event.type.toLowerCase().replace("-", "")}`}
                    key={event.id}
                    onClick={() => onSelect(event)}
                  >
                    {event.jobId}
                    <span>{event.start}</span>
                  </button>
                ))}
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}
