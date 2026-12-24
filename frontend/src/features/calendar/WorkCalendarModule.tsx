import { useState } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { PageHeader } from "@/components/ui/PageHeader"
import { CrewCalendar } from "@/features/calendar/CrewCalendar"
import { DayCalendar } from "@/features/calendar/DayCalendar"
import { EventDrawer } from "@/features/calendar/EventDrawer"
import { EventModal } from "@/features/calendar/EventModal"
import { MonthCalendar } from "@/features/calendar/MonthCalendar"
import { WeekCalendar } from "@/features/calendar/WeekCalendar"
import {
  addDays,
  addMonths,
  longDate,
  monthLabel,
  today,
  weekLabel,
} from "@/lib/calendarDates"
import type { CalendarEvent } from "@/types/calendar"
import type { Client } from "@/types/client"
import type { Job } from "@/types/job"
import type { PeopleOptions } from "@/types/people"
import { useQueryTab } from "@/lib/router"

const CALENDAR_VIEWS = ["Month", "Week", "Day", "Crew Assignment"] as const

export function WorkCalendarModule({
  events,
  jobs,
  clients,
  query,
  people,
  onSave,
  notify,
  onNotify,
}: {
  events: CalendarEvent[]
  jobs: Job[]
  clients: Client[]
  query: string
  people: PeopleOptions
  onSave: (event: CalendarEvent, isNew: boolean) => void
  notify: (message: string) => void
  /** Sends in-app notifications to the event's technicians. */
  onNotify?: (eventId: string) => void
}) {
  const [view, setView] = useQueryTab("view", CALENDAR_VIEWS, "Month")
  const [cursor, setCursor] = useState(today)
  const [editing, setEditing] = useState<CalendarEvent | null>(null)
  const [selected, setSelected] = useState<CalendarEvent | null>(null)
  const filtered = events.filter((event) =>
    [event.title, event.jobId, event.client, event.address].some((value) =>
      value.toLowerCase().includes(query.toLowerCase()),
    ),
  )
  const blank: CalendarEvent = {
    id: "",
    title: "",
    jobId: jobs[0]?.id ?? "",
    client: jobs[0]?.client ?? "",
    address: jobs[0]?.address ?? "",
    scope: jobs[0]?.description ?? "",
    date: view === "Month" ? today() : cursor,
    start: "9:00 AM",
    end: "11:00 AM",
    manager: jobs[0]?.manager ?? "",
    technicians: jobs[0]?.technicians ?? "",
    subcontractors: jobs[0]?.subcontractor ?? "",
    adjuster:
      clients.find((client) => client.name === jobs[0]?.client)?.adjuster || "",
    notes: "",
    type: "Inspection",
    notification: "Not sent",
  }
  const move = (step: number) =>
    setCursor((day) =>
      view === "Month"
        ? addMonths(day, step)
        : view === "Day"
          ? addDays(day, step)
          : addDays(day, step * 7),
    )
  const openDay = (day: string) => {
    setCursor(day)
    setView("Day")
  }
  const heading =
    view === "Month"
      ? monthLabel(cursor)
      : view === "Day"
        ? longDate(cursor)
        : weekLabel(cursor)
  return (
    <>
      <PageHeader
        eyebrow="Crew operations"
        title="Work Calendar"
        description="Coordinate inspections, restoration work, follow-ups, crews, and subcontractors."
        label="New Event"
        onAction={() => (jobs.length ? setEditing(blank) : notify("Create a job first, then schedule its work"))}
      />
      <section className="calendar-module">
        <div className="calendar-module-head">
          <div className="calendar-date-nav">
            <button aria-label="Previous" onClick={() => move(-1)}>
              <ChevronLeft size={17} />
            </button>
            <strong>{heading}</strong>
            <button aria-label="Next" onClick={() => move(1)}>
              <ChevronRight size={17} />
            </button>
            <button className="today-button" onClick={() => setCursor(today())}>
              Today
            </button>
          </div>
          <div className="view-switcher">
            {CALENDAR_VIEWS.map((item) => (
              <button
                className={view === item ? "active" : ""}
                key={item}
                onClick={() => setView(item)}
              >
                {item}
              </button>
            ))}
          </div>
        </div>
        {view === "Month" && (
          <MonthCalendar
            events={filtered}
            cursor={cursor}
            onSelect={setSelected}
            onOpenDay={openDay}
          />
        )}
        {view === "Week" && (
          <WeekCalendar
            events={filtered}
            cursor={cursor}
            onSelect={setSelected}
            onOpenDay={openDay}
          />
        )}
        {view === "Day" && (
          <DayCalendar events={filtered} cursor={cursor} onSelect={setSelected} />
        )}
        {view === "Crew Assignment" && (
          <CrewCalendar events={filtered} cursor={cursor} onSelect={setSelected} />
        )}
      </section>
      {editing && (
        <EventModal
          event={editing}
          jobs={jobs}
          clients={clients}
          isNew={!events.some((item) => item.id === editing.id)}
          people={people}
          onClose={() => setEditing(null)}
          onSave={(event, isNew) => {
            onSave(event, isNew)
            setEditing(null)
          }}
        />
      )}
      {selected && (
        <EventDrawer
          event={selected}
          onClose={() => setSelected(null)}
          onEdit={() => {
            setEditing(selected)
            setSelected(null)
          }}
          onNotify={() => {
            if (onNotify) onNotify(selected.id)
            else notify("Notifications are not available")
          }}
        />
      )}
    </>
  )
}
