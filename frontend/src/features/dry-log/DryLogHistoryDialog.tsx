import { Eye, RotateCcw, X } from "lucide-react"
import { countReadings } from "@/lib/dryLog"
import type { DryLogVersion } from "@/types/dryLog"

const formatStamp = (iso: string) =>
  new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  })

/** Saved versions of the dry log, newest first: view any as a report, or restore it. */
export function DryLogHistoryDialog({
  versions,
  onView,
  onRestore,
  onClose,
}: {
  versions: DryLogVersion[]
  onView: (version: DryLogVersion) => void
  onRestore: (version: DryLogVersion) => void
  onClose: () => void
}) {
  return (
    <div className="modal-layer">
      <button className="modal-scrim" aria-label="Close history" onClick={onClose} />
      <div className="modal dl-history-modal">
        <div className="modal-head">
          <div>
            <span className="eyebrow">Version history</span>
            <h2>Dry log history</h2>
            <p>A version is saved when you click “Save version” or generate a report.</p>
          </div>
          <button className="icon-button" aria-label="Close" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <div className="modal-body dl-history-body">
          {versions.length === 0 && (
            <p className="dl-empty-note">No saved versions yet.</p>
          )}
          {versions.map((version, index) => {
            const counts = countReadings(version.content)
            return (
              <article key={version.id}>
                <div>
                  <strong>
                    {formatStamp(version.savedAt)}
                    {index === 0 && <em>Latest</em>}
                  </strong>
                  <span>
                    {version.note} · by {version.savedBy}
                  </span>
                  <small>
                    {counts.levels} levels · {counts.rooms} rooms · {counts.readings} readings
                  </small>
                </div>
                <button className="button secondary" onClick={() => onView(version)}>
                  <Eye size={14} /> View report
                </button>
                <button
                  className="button quiet"
                  onClick={() => {
                    if (window.confirm("Restore this version? The current dry log is kept in history first."))
                      onRestore(version)
                  }}
                >
                  <RotateCcw size={14} /> Restore
                </button>
              </article>
            )
          })}
        </div>
      </div>
    </div>
  )
}
