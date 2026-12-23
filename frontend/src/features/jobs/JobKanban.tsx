import { MoreHorizontal, Plus } from "lucide-react"
import { JobCard } from "@/features/jobs/JobCard"
import type { Job, Stage } from "@/types/job"

export function JobKanban({
  stages,
  jobs,
  hideEmptyStages = false,
  onOpen,
  onMove,
}: {
  stages: string[]
  jobs: Job[]
  /** While searching or filtering, show only columns that have matching jobs. */
  hideEmptyStages?: boolean
  onOpen: (job: Job) => void
  onMove: (id: string, stage: Stage) => void
}) {
  return (
    <div className="kanban">
      {stages.map((stage, index) => {
        const stageJobs = jobs.filter((job) => job.stage === stage)
        if (hideEmptyStages && stageJobs.length === 0) return null
        return (
          <section
            className="kanban-column"
            key={stage}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) =>
              onMove(event.dataTransfer.getData("jobId"), stage)
            }
          >
            <div className="column-head">
              <span className={`stage-dot s${index}`} />
              <strong>{stage}</strong>
              <em>{stageJobs.length}</em>
              <MoreHorizontal size={17} />
            </div>
            <div className="column-body">
              {stageJobs.map((job) => (
                <JobCard key={job.id} job={job} onOpen={() => onOpen(job)} />
              ))}
              {!stageJobs.length && (
                <div className="empty-drop">
                  <Plus size={18} />
                  Drop job here
                </div>
              )}
            </div>
          </section>
        )
      })}
    </div>
  )
}
