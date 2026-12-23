import { ChevronLeft, ChevronRight } from "lucide-react"
import {
  addMonths,
  dayFromDisplay,
  dayOfMonth,
  monthGrid,
  monthLabel,
  sameMonth,
  today,
} from "@/lib/calendarDates"
import type { Job } from "@/types/job"

export function JobCalendarView({
  jobs,
  month,
  onMonth,
  onOpen,
}: {
  jobs: Job[]
  /** Any day in the month to show, "YYYY-MM-DD" */
  month: string
  onMonth: (value: string) => void
  onOpen: (job: Job) => void
}) {
  const now = today()
  const byDay = new Map<string, Job[]>()
  for (const job of jobs) {
    const day = dayFromDisplay(job.scheduled)
    if (day) byDay.set(day, [...(byDay.get(day) ?? []), job])
  }
  return (
    <div className="calendar-view">
      <div className="calendar-head">
        <div>
          <button
            className="icon-button"
            aria-label="Previous month"
            onClick={() => onMonth(addMonths(month, -1))}
          >
            <ChevronLeft size={18} />
          </button>
          <strong>{monthLabel(month)}</strong>
          <button
            className="icon-button"
            aria-label="Next month"
            onClick={() => onMonth(addMonths(month, 1))}
          >
            <ChevronRight size={18} />
          </button>
        </div>
        <button className="button secondary" onClick={() => onMonth(today())}>
          Today
        </button>
      </div>
      <div className="calendar-grid">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
          <div className="weekday" key={day}>
            {day}
          </div>
        ))}
        {monthGrid(month).map((day) => {
          const dayJobs = byDay.get(day) ?? []
          return (
            <div
              className={`calendar-day ${sameMonth(day, month) ? "" : "muted"} ${day === now ? "today" : ""}`}
              key={day}
            >
              <span>{dayOfMonth(day)}</span>
              {dayJobs.slice(0, 2).map((job) => (
                <button
                  className={`calendar-event ${job.type.toLowerCase()}`}
                  key={job.id}
                  onClick={() => onOpen(job)}
                >
                  {job.id} · {job.client.split(" ")[0]}
                </button>
              ))}
              {dayJobs.length > 2 && (
                <small className="calendar-more">+{dayJobs.length - 2} more</small>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
