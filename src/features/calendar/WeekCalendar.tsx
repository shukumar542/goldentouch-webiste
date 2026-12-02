import type { CalendarEvent } from "@/types/calendar"

export function WeekCalendar({
  events,
  onSelect,
}: {
  events: CalendarEvent[]
  onSelect: (event: CalendarEvent) => void
}) {
  return (
    <div className="week-view">
      <div className="week-times">
        {["8 AM", "10 AM", "12 PM", "2 PM", "4 PM"].map((time) => (
          <span key={time}>{time}</span>
        ))}
      </div>
      {[16, 17, 18, 19, 20, 21, 22].map((date) => (
        <div className="week-column" key={date}>
          <div>
            <strong>
              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][date - 16]}
            </strong>
            <span>{date}</span>
          </div>
          {events
            .filter((event) => event.date === date)
            .map((event, index) => (
              <button
                style={{ top: `${62 + index * 100}px` }}
                className={`week-event ${event.type.toLowerCase().replace("-", "")}`}
                key={event.id}
                onClick={() => onSelect(event)}
              >
                <strong>{event.start}</strong>
                <span>{event.title}</span>
                <small>{event.jobId}</small>
              </button>
            ))}
        </div>
      ))}
    </div>
  )
}
