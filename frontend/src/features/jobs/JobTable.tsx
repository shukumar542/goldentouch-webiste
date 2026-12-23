import { useState } from "react"
import { Download, X } from "lucide-react"
import { Pagination, usePagination } from "@/components/ui/Pagination"
import { formatCurrency } from "@/lib/format"
import type { Job, Stage } from "@/types/job"

export function JobTable({
  stages,
  jobs,
  onOpen,
  onMove,
  onExportSelected,
}: {
  stages: string[]
  jobs: Job[]
  onOpen: (job: Job) => void
  onMove: (id: string, stage: Stage) => void
  /** Exports the ticked jobs to Excel. */
  onExportSelected: (jobs: Job[]) => void
}) {
  const [selected, setSelected] = useState<string[]>([])
  const paging = usePagination(jobs, 15)
  // Only rows still in the (filtered) list count as selected.
  const chosen = jobs.filter((job) => selected.includes(job.id))
  const pageIds = paging.rows.map((job) => job.id)
  const allOnPage = pageIds.length > 0 && pageIds.every((id) => selected.includes(id))
  const toggle = (id: string) =>
    setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]))
  const moveSelected = (stage: Stage) => {
    chosen.filter((job) => job.stage !== stage).forEach((job) => onMove(job.id, stage))
    setSelected([])
  }
  return (
    <div className="table-wrap">
      {chosen.length > 0 && (
        <div className="bulk-bar">
          <strong>
            {chosen.length} job{chosen.length === 1 ? "" : "s"} selected
          </strong>
          <select
            aria-label="Move selected jobs to stage"
            value=""
            onChange={(event) => event.target.value && moveSelected(event.target.value)}
          >
            <option value="">Move to stage…</option>
            {stages.map((stage) => (
              <option key={stage}>{stage}</option>
            ))}
          </select>
          <button className="button secondary" onClick={() => onExportSelected(chosen)}>
            <Download size={14} /> Export selected
          </button>
          <button className="button quiet" onClick={() => setSelected([])}>
            <X size={14} /> Clear
          </button>
        </div>
      )}
      <table>
        <thead>
          <tr>
            <th>
              <input
                type="checkbox"
                aria-label="Select all jobs on this page"
                checked={allOnPage}
                onChange={() =>
                  setSelected((current) =>
                    allOnPage
                      ? current.filter((id) => !pageIds.includes(id))
                      : [...new Set([...current, ...pageIds])],
                  )
                }
              />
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
          {paging.rows.map((job) => (
            <tr key={job.id} onClick={() => onOpen(job)}>
              <td onClick={(event) => event.stopPropagation()}>
                <input
                  type="checkbox"
                  aria-label={`Select ${job.id}`}
                  checked={selected.includes(job.id)}
                  onChange={() => toggle(job.id)}
                />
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
      <Pagination
        page={paging.page}
        pages={paging.pages}
        from={paging.from}
        to={paging.to}
        total={paging.total}
        onPage={paging.setPage}
      />
    </div>
  )
}
