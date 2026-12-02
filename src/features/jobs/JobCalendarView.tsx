import { ChevronLeft, ChevronRight } from "lucide-react"
import type { Job } from "@/types/job"

export function JobCalendarView({
  jobs,
  month,
  onMonth,
  onOpen,
}: {
  jobs: Job[]
  month: string
  onMonth: (value: string) => void
  onOpen: (job: Job) => void
}) {
  const days = Array.from({ length: 35 }, (_, index) => index - 1)
  return (
    <div className="calendar-view">
      <div className="calendar-head">
        <div>
          <button className="icon-button" onClick={() => onMonth("May 2025")}>
            <ChevronLeft size={18} />
          </button>
          <strong>{month}</strong>
          <button className="icon-button" onClick={() => onMonth("July 2025")}>
            <ChevronRight size={18} />
          </button>
        </div>
        <button
          className="button secondary"
          onClick={() => onMonth("June 2025")}
        >
          Today
        </button>
      </div>
      <div className="calendar-grid">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
          <div className="weekday" key={day}>
            {day}
          </div>
        ))}
        {days.map((day, index) => (
          <div
            className={`calendar-day ${day < 1 || day > 30 ? "muted" : ""}`}
            key={index}
          >
            <span>{day < 1 ? 31 + day : day > 30 ? day - 30 : day}</span>
            {day > 0 &&
              day <= 30 &&
              jobs
                .filter(
                  (job) =>
                    Number(job.scheduled.match(/Jun (\d+)/)?.[1]) === day,
                )
                .slice(0, 2)
                .map((job) => (
                  <button
                    className={`calendar-event ${job.type.toLowerCase()}`}
                    key={job.id}
                    onClick={() => onOpen(job)}
                  >
                    {job.id} · {job.client.split(" ")[0]}
                  </button>
                ))}
          </div>
        ))}
      </div>
    </div>
  )
}
