import { useState } from "react"
import { ExternalLink, Pencil } from "lucide-react"

/**
 * Spreadsheet cell for the manually typed job number. Once set, the job number
 * is a link that opens the job (when the viewer is allowed to open it).
 */
export function JobNumberCell({
  value,
  listId,
  canOpen,
  onOpen,
  onCommit,
}: {
  value: string
  /** id of the <datalist> with valid job numbers. */
  listId: string
  canOpen: boolean
  onOpen: () => void
  /** Returns false when the job number is rejected; the cell then reverts. */
  onCommit: (value: string) => boolean
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(value)

  const commit = () => {
    const next = draft.trim().toUpperCase()
    return next === value || onCommit(next)
  }

  if (!editing && value)
    return (
      <span className="job-number-cell">
        {canOpen ? (
          <button className="job-link" onClick={onOpen} title="Open job">
            {value} <ExternalLink size={11} />
          </button>
        ) : (
          <span>{value}</span>
        )}
        <button
          className="cell-icon"
          aria-label={`Change job number ${value}`}
          onClick={() => {
            setDraft(value)
            setEditing(true)
          }}
        >
          <Pencil size={11} />
        </button>
      </span>
    )

  return (
    <input
      className="job-number-input"
      list={listId}
      value={draft}
      placeholder="Add job #"
      autoFocus={editing}
      onFocus={() => setEditing(true)}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={() => {
        if (!commit()) setDraft(value)
        setEditing(false)
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter") event.currentTarget.blur()
        if (event.key === "Escape") {
          setDraft(value)
          setEditing(false)
        }
      }}
    />
  )
}
