import { useState } from "react"
import {
  CheckCircle2,
  Droplets,
  FileText,
  History,
  Plus,
  Save,
} from "lucide-react"
import { levelSuggestions } from "@/constants/dryLog"
import { DryLogDatalists } from "@/features/dry-log/DryLogDatalists"
import { DryLogHistoryDialog } from "@/features/dry-log/DryLogHistoryDialog"
import { DryLogInfoForm } from "@/features/dry-log/DryLogInfoForm"
import { DryLogLevelSection } from "@/features/dry-log/DryLogLevelSection"
import { DryLogReportModal } from "@/features/dry-log/DryLogReportModal"
import type { DryLogsState } from "@/features/dry-log/useDryLogs"
import { blankLevel, countReadings } from "@/lib/dryLog"
import { buildReport } from "@/lib/dryLogReport"
import type { Client } from "@/types/client"
import type { DryLogContent, DryLogVersion } from "@/types/dryLog"
import type { Job } from "@/types/job"

const timeLabel = (iso: string) =>
  new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })

/**
 * The dry log for one job: client info, levels → rooms → reading tables,
 * auto-save, version history and the generated report.
 */
export function DryLogWorkspace({
  job,
  client,
  dryLogs,
  userName,
  onAudit,
  notify,
}: {
  job: Job
  client: Client | undefined
  dryLogs: DryLogsState
  userName: string
  onAudit: (action: string) => void
  notify: (message: string) => void
}) {
  const log = dryLogs.logs[job.id]
  const [historyOpen, setHistoryOpen] = useState(false)
  const [preview, setPreview] = useState<{ content: DryLogContent; caption: string } | null>(null)

  if (!log)
    return (
      <div className="dl-start">
        <Droplets size={28} />
        <h3>No dry log for this job yet</h3>
        <p>
          Start the daily drying log. Client details are filled in from this job, and you can
          edit them.
        </p>
        <button
          className="button primary"
          onClick={() => {
            dryLogs.create(job, client, userName)
            onAudit("Dry log started")
            notify("Dry log started")
          }}
        >
          <Plus size={15} /> Start Dry Log
        </button>
      </div>
    )

  const { content } = log
  const goalMax = parseFloat(content.info.goalMax)
  const counts = countReadings(content)
  const change = (next: DryLogContent) => dryLogs.updateContent(job.id, next, userName)

  const addLevel = () => {
    const used = new Set(content.levels.map((level) => level.name))
    const suggestion = levelSuggestions.find((name) => !used.has(name)) ?? ""
    change({ ...content, levels: [...content.levels, blankLevel(suggestion)] })
  }

  const saveVersion = (note: string) => {
    const saved = dryLogs.saveVersion(job.id, userName, note)
    if (saved) onAudit(`Dry log version saved (${note})`)
    return saved
  }

  const generateReport = () => {
    saveVersion("Report generated")
    setPreview({ content, caption: "Current dry log" })
  }

  return (
    <div className="dl-workspace">
      <DryLogDatalists />
      <div className="dl-toolbar">
        <div className="dl-save-state">
          <CheckCircle2 size={15} />
          <span>
            {dryLogs.storageOk ? "All changes saved" : "Not saved yet, retrying (check your connection)"} ·{" "}
            {timeLabel(log.updatedAt)} by {log.updatedBy}
          </span>
        </div>
        <span className="dl-counts">
          {counts.levels} levels · {counts.rooms} rooms · {counts.readings} readings
        </span>
        <div className="dl-toolbar-actions">
          <button className="button secondary" onClick={() => setHistoryOpen(true)}>
            <History size={15} /> History ({log.versions.length})
          </button>
          <button
            className="button secondary"
            onClick={() => notify(saveVersion("Saved manually") ? "Version saved" : "No changes since the last version")}
          >
            <Save size={15} /> Save version
          </button>
          <button className="button primary" onClick={generateReport}>
            <FileText size={15} /> Generate Dry Log Report
          </button>
        </div>
      </div>

      <DryLogInfoForm info={content.info} onChange={(info) => change({ ...content, info })} />

      <div className="dl-levels-head">
        <h3>Levels & rooms</h3>
        <button className="button primary" onClick={addLevel}>
          <Plus size={15} /> Add Level
        </button>
      </div>
      {content.levels.length === 0 && (
        <p className="dl-empty-note">
          Add the first level (for example Basement or 1st Floor), then add rooms to it.
        </p>
      )}
      {content.levels.map((level) => (
        <DryLogLevelSection
          key={level.id}
          level={level}
          goalMax={goalMax}
          onChange={(updated) =>
            change({ ...content, levels: content.levels.map((item) => (item.id === level.id ? updated : item)) })
          }
          onRemove={() => change({ ...content, levels: content.levels.filter((item) => item.id !== level.id) })}
        />
      ))}
      {content.levels.length > 0 && (
        <button className="button secondary dl-add-level-bottom" onClick={addLevel}>
          <Plus size={15} /> Add Level
        </button>
      )}

      {historyOpen && (
        <DryLogHistoryDialog
          versions={log.versions}
          onView={(version: DryLogVersion) => {
            setHistoryOpen(false)
            setPreview({ content: version.content, caption: `Version saved ${timeLabel(version.savedAt)}` })
          }}
          onRestore={(version) => {
            dryLogs.restoreVersion(job.id, version.id, userName)
            onAudit("Dry log version restored")
            setHistoryOpen(false)
            notify("Version restored")
          }}
          onClose={() => setHistoryOpen(false)}
        />
      )}
      {preview && (
        <DryLogReportModal
          report={buildReport(preview.content)}
          caption={preview.caption}
          emailTo={client?.adjusterEmail ?? ""}
          emailEnabled={dryLogs.emailEnabled}
          onEmail={async (mail, pdf, fileName) => {
            const result = await dryLogs.emailReport(job.id, mail, pdf, fileName)
            if (result === "sent") onAudit("Dry log report emailed")
            return result
          }}
          onClose={() => setPreview(null)}
          notify={notify}
        />
      )}
    </div>
  )
}
