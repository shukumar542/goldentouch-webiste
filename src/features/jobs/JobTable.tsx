import { ChevronLeft, ChevronRight } from "lucide-react"
import { formatCurrency } from "@/lib/format"
import type { Job, Stage } from "@/types/job"

export function JobTable({
  stages,
  jobs,
  onOpen,
  onMove,
}: {
  stages: string[]
  jobs: Job[]
  onOpen: (job: Job) => void
  onMove: (id: string, stage: Stage) => void
}) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>
              <input type="checkbox" aria-label="Select all jobs" />
            </th>
            <th>Job</th>
            <th>Client & property</th>
            <th>Type</th>
            <th>Claim / carrier</th>
            <th>Stage</th>
            <th>Estimate</th>
            <th>Subcontractor</th>
            <th>Scheduled</th>
          </tr>
        </thead>
        <tbody>
          {jobs.map((job) => (
            <tr key={job.id} onClick={() => onOpen(job)}>
              <td onClick={(event) => event.stopPropagation()}>
                <input type="checkbox" aria-label={`Select ${job.id}`} />
              </td>
              <td>
                <strong className="linkish">{job.id}</strong>
              </td>
              <td>
                <strong>{job.client}</strong>
                <small>{job.address}</small>
              </td>
              <td>
                <span className={`type-badge ${job.type.toLowerCase()}`}>
                  {job.type}
                </span>
              </td>
              <td>
                <strong>{job.claim}</strong>
                <small>{job.carrier}</small>
              </td>
              <td onClick={(event) => event.stopPropagation()}>
                <select
                  className="inline-select"
                  value={job.stage}
                  onChange={(event) =>
                    onMove(job.id, event.target.value as Stage)
                  }
                >
                  {stages.map((stage) => (
                    <option key={stage}>{stage}</option>
                  ))}
                </select>
              </td>
              <td>
                <strong>{formatCurrency(job.estimate)}</strong>
                <small>
                  {job.paid
                    ? `${formatCurrency(job.paid)} collected`
                    : "Unpaid"}
                </small>
              </td>
              <td>
                <strong>{job.subcontractor}</strong>
                <small>{job.subStatus}</small>
              </td>
              <td>{job.scheduled}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="pagination">
        <span>
          Showing 1–{jobs.length} of {jobs.length}
        </span>
        <div>
          <button disabled>
            <ChevronLeft size={16} />
          </button>
          <button className="active">1</button>
          <button disabled>
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </div>
  )
}
