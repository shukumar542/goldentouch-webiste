import { useState } from "react"
import { Check, X } from "lucide-react"
import type { CalendarEvent } from "@/types/calendar"
import type { Client } from "@/types/client"
import type { Job } from "@/types/job"

export function EventModal({
  event,
  jobs,
  clients,
  isNew,
  onClose,
  onSave,
}: {
  event: CalendarEvent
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
    if (!draft.title || !draft.date)
      return setError("Event title and date are required.")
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
              {isNew ? "New schedule item" : draft.id}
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
              Date in June
              <input
                type="number"
                min="1"
                max="30"
                value={draft.date}
                onChange={(event) =>
                  setDraft({ ...draft, date: Number(event.target.value) })
                }
              />
            </label>
            <label>
              Start and end
              <input
                value={`${draft.start} – ${draft.end}`}
                onChange={(event) => {
                  const [start, end] = event.target.value.split(" – ")
                  setDraft({ ...draft, start, end: end || draft.end })
                }}
              />
            </label>
            <label>
              Project manager
              <input
                value={draft.manager}
                onChange={(event) =>
                  setDraft({ ...draft, manager: event.target.value })
                }
              />
            </label>
            <label>
              Technicians
              <input
                value={draft.technicians}
                onChange={(event) =>
                  setDraft({ ...draft, technicians: event.target.value })
                }
              />
            </label>
            <label>
              Subcontractors
              <input
                value={draft.subcontractors}
                onChange={(event) =>
                  setDraft({ ...draft, subcontractors: event.target.value })
                }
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
              checked={draft.notification === "Simulated sent"}
              onChange={(event) =>
                setDraft({
                  ...draft,
                  notification: event.target.checked
                    ? "Simulated sent"
                    : "Not sent",
                })
              }
            />
            <span>Simulate email notification to assigned team members</span>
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
