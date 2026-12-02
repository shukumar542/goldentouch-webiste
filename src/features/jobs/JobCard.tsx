import { Clock3, GripVertical, MoreHorizontal } from "lucide-react"
import { formatCurrency } from "@/lib/format"
import type { Job } from "@/types/job"

export function JobCard({ job, onOpen }: { job: Job; onOpen: () => void }) {
  return (
    <article
      className="job-card"
      draggable
      onDragStart={(event) => event.dataTransfer.setData("jobId", job.id)}
      onClick={onOpen}
    >
      <div className="card-top">
        <span className={`type-badge ${job.type.toLowerCase()}`}>
          {job.type}
        </span>
        <button
          className="card-menu"
          onClick={(event) => event.stopPropagation()}
        >
          <MoreHorizontal size={17} />
        </button>
      </div>
      <div className="job-id">
        <GripVertical size={14} />
        {job.id}
      </div>
      <h3>{job.client}</h3>
      <p className="address">{job.address}</p>
      <div className="card-detail">
        <span>Claim</span>
        <strong>{job.claim}</strong>
      </div>
      <div className="card-detail">
        <span>Estimate</span>
        <strong>{formatCurrency(job.estimate)}</strong>
      </div>
      <div className="sub-row">
        <div className="mini-avatar">
          {job.subcontractor === "Unassigned"
            ? "—"
            : job.subcontractor
                .split(" ")
                .map((word) => word[0])
                .join("")
                .slice(0, 2)}
        </div>
        <div>
          <span>{job.subcontractor}</span>
          <small>{job.subStatus}</small>
        </div>
      </div>
      <div className="card-footer">
        <span className={`priority ${job.priority.toLowerCase()}`}>
          {job.priority}
        </span>
        <span>
          <Clock3 size={13} /> {job.days}d in stage
        </span>
      </div>
    </article>
  )
}
