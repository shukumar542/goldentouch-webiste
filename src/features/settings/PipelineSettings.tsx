import { useState } from "react"
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  GripVertical,
  Plus,
  Trash2,
  X,
} from "lucide-react"
import { SettingsTitle } from "@/features/settings/SettingsTitle"
import type { Job } from "@/types/job"

export function PipelineSettings({
  stages,
  jobs,
  onChange,
  notify,
}: {
  stages: string[]
  jobs: Job[]
  onChange: (stages: string[]) => void
  notify: (message: string) => void
}) {
  const [newStage, setNewStage] = useState("")
  const [error, setError] = useState("")
  const move = (index: number, direction: number) => {
    const next = [...stages]
    const target = index + direction
    if (target < 0 || target >= next.length) return
    ;[next[index], next[target]] = [next[target], next[index]]
    onChange(next)
    notify("Pipeline stage order updated")
  }
  const remove = (stage: string) => {
    const assigned = jobs.filter((job) => job.stage === stage).length
    if (assigned) {
      setError(
        `${stage} cannot be deleted while ${assigned} job${
          assigned === 1 ? " is" : "s are"
        } assigned to it.`,
      )
      return
    }
    setError("")
    onChange(stages.filter((item) => item !== stage))
    notify("Pipeline stage deleted")
  }
  const rename = (index: number, value: string) => {
    if (!value.trim()) return
    onChange(
      stages.map((stage, stageIndex) => (stageIndex === index ? value : stage)),
    )
  }
  return (
    <>
      <SettingsTitle
        title="Job pipeline configuration"
        text="Rename, reorder, add, or safely remove workflow stages."
      />
      {error && (
        <div className="settings-error">
          <AlertTriangle size={15} />
          {error}
          <button onClick={() => setError("")}>
            <X size={14} />
          </button>
        </div>
      )}
      <div className="pipeline-list">
        {stages.map((stage, index) => {
          const count = jobs.filter((job) => job.stage === stage).length
          return (
            <div key={`${stage}-${index}`}>
              <GripVertical size={16} />
              <span>{index + 1}</span>
              <input
                value={stage}
                onChange={(event) => rename(index, event.target.value)}
              />
              <em>{count} jobs</em>
              <button disabled={index === 0} onClick={() => move(index, -1)}>
                <ChevronUp size={15} />
              </button>
              <button
                disabled={index === stages.length - 1}
                onClick={() => move(index, 1)}
              >
                <ChevronDown size={15} />
              </button>
              <button className="delete" onClick={() => remove(stage)}>
                <Trash2 size={15} />
              </button>
            </div>
          )
        })}
      </div>
      <div className="add-stage">
        <input
          value={newStage}
          onChange={(event) => setNewStage(event.target.value)}
          placeholder="New stage name"
        />
        <button
          className="button primary"
          disabled={!newStage.trim() || stages.includes(newStage.trim())}
          onClick={() => {
            onChange([...stages, newStage.trim()])
            setNewStage("")
            notify("New pipeline stage added")
          }}
        >
          <Plus size={15} /> Add Stage
        </button>
      </div>
    </>
  )
}
