import { useState } from "react"
import { FileClock } from "lucide-react"
import { SettingsTitle } from "@/features/settings/SettingsTitle"
import type { AuditEntry } from "@/types/settings"

export function AuditHistory({ entries }: { entries: AuditEntry[] }) {
  const [type, setType] = useState("All activity")
  const filtered = entries.filter(
    (entry) => type === "All activity" || entry.type === type,
  )
  return (
    <>
      <SettingsTitle
        title="Activity and audit history"
        text="Every change across connected records, newest first (latest 200)."
        action={
          <select
            className="audit-filter"
            value={type}
            onChange={(event) => setType(event.target.value)}
          >
            <option>All activity</option>
            {[...new Set(entries.map((entry) => entry.type))].map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        }
      />
      <div className="audit-list">
        {filtered.map((entry) => (
          <article key={entry.id}>
            <div>
              <FileClock size={15} />
            </div>
            <span>
              <strong>{entry.action}</strong>
              <small>
                {entry.user} · {entry.timestamp}
              </small>
            </span>
            <em>{entry.record}</em>
            <i>{entry.type}</i>
          </article>
        ))}
      </div>
    </>
  )
}
