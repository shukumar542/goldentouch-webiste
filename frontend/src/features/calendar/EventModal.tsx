import { useState } from "react"
import { Check, X } from "lucide-react"
import { PersonSelect } from "@/components/ui/PersonSelect"
import { TechnicianPicker } from "@/components/ui/TechnicianPicker"
import { from24h, minutesOf, to24h } from "@/lib/calendarDates"
import type { PeopleOptions } from "@/types/people"
import type { CalendarEvent } from "@/types/calendar"
import type { Client } from "@/types/client"
import type { Job } from "@/types/job"

export function EventModal({
  event,
  jobs,
  clients,
  isNew,
  people,
  onClose,
  onSave,
}: {
  event: CalendarEvent
  people: PeopleOptions
  jobs: Job[]
  clients: Client[]
  isNew: boolean
  onClose: () => void
  onSave: (event: CalendarEvent, isNew: boolean) => void
}) {
  const [draft, setDraft] = useState(event)
  const [error, setError] = useState("")
  const updateJob = (id: string) => {
    const job = jobs.find((item) => item.id === id)!
    const client = clients.find((item) => item.name === job.client)
    setDraft((current) => ({
      ...current,
      jobId: id,
      client: job.client,
      address: job.address,
      scope: job.description,
      manager: job.manager,
      technicians: job.technicians,
      subcontractors: job.subcontractor,
      adjuster: client?.adjuster || "",
    }))
  }
  const save = () => {
    if (!draft.title.trim() || !draft.date)
      return setError("Event title and date are required.")
    if (!draft.jobId) return setError("Choose the job this event belongs to.")
    if (!draft.start || !draft.end) return setError("Start and end times are required.")
    if (minutesOf(draft.end) <= minutesOf(draft.start))
      return setError("The end time must be after the start time.")
    onSave(draft, isNew)
  }
  return (
    <div className="modal-layer">
      <button
        className="modal-scrim"
        aria-label="Close event"
        onClick={onClose}
      />
      <div className="modal event-modal">
        <div className="modal-head">
          <div>
            <span className="eyebrow">
              {isNew ? "New schedule item" : `Scheduled work · ${draft.jobId}`}
            </span>
            <h2>{isNew ? "Create calendar event" : "Edit calendar event"}</h2>
            <p>Assignments and property details stay connected to the job.</p>
          </div>
          <button className="icon-button" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <div className="modal-body">
          {error && <div className="form-alert">{error}</div>}
          <div className="form-grid">
            <label className="span-2">
              Event title *
              <input
                value={draft.title}
                onChange={(event) =>
                  setDraft({ ...draft, title: event.target.value })
                }
              />
            </label>
            <label>
              Linked job
              <select
                value={draft.jobId}
                onChange={(event) => updateJob(event.target.value)}
              >
                {!draft.jobId && <option value="">Choose a job</option>}
                {jobs.map((job) => (
                  <option value={job.id} key={job.id}>
                    {job.id} · {job.client}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Event type
              <select
                value={draft.type}
                onChange={(event) =>
                  setDraft({
                    ...draft,
                    type: event.target.value as CalendarEvent["type"],
                  })
                }
              >
                <option>Inspection</option>
                <option>Restoration</option>
                <option>Follow-up</option>
                <option>Other</option>
              </select>
            </label>
            <label>
              Date *
              <input
                type="date"
                value={draft.date}
                onChange={(event) =>
                  setDraft({ ...draft, date: event.target.value })
                }
              />
            </label>
            <div className="event-time-pair">
              <label>
                Start *
                <input
                  type="time"
                  step={900}
                  value={to24h(draft.start)}
                  onChange={(event) =>
                    setDraft({ ...draft, start: from24h(event.target.value) })
                  }
                />
              </label>
              <label>
                End *
                <input
                  type="time"
                  step={900}
                  value={to24h(draft.end)}
                  onChange={(event) =>
                    setDraft({ ...draft, end: from24h(event.target.value) })
                  }
                />
              </label>
            </div>
            <label>
              Project manager
              <PersonSelect
                value={draft.manager}
                options={people.managers}
                onChange={(manager) => setDraft({ ...draft, manager })}
              />
            </label>
            <div className="span-2 picker-field">
              <span>Technicians</span>
              <TechnicianPicker
                value={draft.technicians}
                options={people.technicians}
                onChange={(technicians) => setDraft({ ...draft, technicians })}
              />
            </div>
            <label>
              Subcontractors
              <PersonSelect
                value={draft.subcontractors.split(",")[0]?.trim() ?? ""}
                options={people.subcontractors}
                onChange={(subcontractors) => setDraft({ ...draft, subcontractors })}
              />
            </label>
            <label>
              Adjuster
              <input
                value={draft.adjuster}
                onChange={(event) =>
                  setDraft({ ...draft, adjuster: event.target.value })
                }
              />
            </label>
            <label className="span-2">
              Event notes
              <textarea
                rows={3}
                value={draft.notes}
                onChange={(event) =>
                  setDraft({ ...draft, notes: event.target.value })
                }
              />
            </label>
          </div>
          <label className="notification-option">
            <input
              type="checkbox"
              checked={draft.notification === "Sent in app"}
              onChange={(event) =>
                setDraft({
                  ...draft,
                  notification: event.target.checked
                    ? "Sent in app"
                    : "Not sent",
                })
              }
            />
            <span>Notify the assigned technicians in the app</span>
          </label>
        </div>
        <div className="modal-footer">
          <button className="button secondary" onClick={onClose}>
            Cancel
          </button>
          <span />
          <button className="button primary" onClick={save}>
            <Check size={15} /> {isNew ? "Create Event" : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  )
}
