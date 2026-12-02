import { MapPin } from "lucide-react"
import type { CalendarEvent } from "@/types/calendar"

export function DayCalendar({
  events,
  onSelect,
}: {
  events: CalendarEvent[]
  onSelect: (event: CalendarEvent) => void
}) {
  const dayEvents = events.filter((event) => event.date === 18)
  return (
    <div className="day-view">
      <div className="day-sidebar">
        <strong>Wednesday</strong>
        <span>June 18</span>
        <small>{dayEvents.length} scheduled events</small>
      </div>
      <div className="day-agenda">
        {["8:00 AM", "10:00 AM", "12:00 PM", "2:00 PM", "4:00 PM"].map(
          (time) => (
            <div className="agenda-row" key={time}>
              <span>{time}</span>
              <div>
                {dayEvents
                  .filter((event) => event.start.startsWith(time.split(":")[0]))
                  .map((event) => (
                    <button
                      className={`agenda-event ${event.type.toLowerCase().replace("-", "")}`}
                      key={event.id}
                      onClick={() => onSelect(event)}
                    >
                      <strong>{event.title}</strong>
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
          ),
        )}
      </div>
    </div>
  )
}
