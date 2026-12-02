import type { CalendarEvent } from "@/types/calendar"

export function CrewCalendar({
  events,
  onSelect,
}: {
  events: CalendarEvent[]
  onSelect: (event: CalendarEvent) => void
}) {
  const crews = [
    "Marcus Reed",
    "Elena Torres",
    "J. Foster",
    "D. Cole",
    "A. Grant",
  ]
  return (
    <div className="crew-view">
      <div className="crew-head">
        <span>Team member</span>
        {[17, 18, 19, 20, 21].map((date) => (
          <strong key={date}>Jun {date}</strong>
        ))}
      </div>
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
          {[17, 18, 19, 20, 21].map((date) => (
            <div key={date}>
              {events
                .filter(
                  (event) =>
                    event.date === date &&
                    `${event.manager}, ${event.technicians}`.includes(crew),
                )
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
