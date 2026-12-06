import { useState } from "react"
import { ChevronDown, ChevronRight, Trash2 } from "lucide-react"
import { DRY_LOG_LISTS } from "@/features/dry-log/DryLogDatalists"
import { EnvironmentTable } from "@/features/dry-log/EnvironmentTable"
import { MoistureTable } from "@/features/dry-log/MoistureTable"
import type { DryLogRoom } from "@/types/dryLog"

/** One room: name, equipment installed, and its two reading tables. Collapsible. */
export function DryLogRoomCard({
  room,
  number,
  goalMax,
  defaultOpen,
  onChange,
  onRemove,
}: {
  room: DryLogRoom
  number: number
  goalMax: number
  defaultOpen: boolean
  onChange: (room: DryLogRoom) => void
  onRemove: () => void
}) {
  const [open, setOpen] = useState(defaultOpen)
  const latest = room.moisture[room.moisture.length - 1]
  const latestValue = latest ? parseFloat(latest.moisture) : NaN

  return (
    <article className={`dl-room ${open ? "open" : ""}`}>
      <header>
        <button
          className="dl-room-toggle"
          aria-expanded={open}
          aria-label={open ? `Collapse ${room.name}` : `Expand ${room.name}`}
          onClick={() => setOpen(!open)}
        >
          {open ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
        </button>
        <span className="dl-room-number">Room {number}</span>
        <input
          className="dl-room-name"
          list={DRY_LOG_LISTS.room}
          value={room.name}
          placeholder="Room name"
          aria-label="Room name"
          autoFocus={defaultOpen && !room.name}
          onChange={(event) => onChange({ ...room, name: event.target.value })}
        />
        <span className="dl-room-meta">
          {room.environment.length + room.moisture.length} readings
          {!Number.isNaN(latestValue) && (
            <em className={latestValue > goalMax ? "wet" : "dry"}>
              latest {latest.moisture}% WME
            </em>
          )}
        </span>
        <button
          className="cell-icon"
          aria-label={`Remove room ${room.name}`}
          onClick={() => {
            if (window.confirm(`Remove "${room.name || "this room"}" and all its readings?`)) onRemove()
          }}
        >
          <Trash2 size={14} />
        </button>
      </header>
      {open && (
        <div className="dl-room-body">
          <label className="dl-field">
            <span>Equipment Installed</span>
            <input
              list={DRY_LOG_LISTS.equipment}
              value={room.equipment}
              placeholder="e.g. 1 LGR Dehumidifier, 2 Air Movers"
              onChange={(event) => onChange({ ...room, equipment: event.target.value })}
            />
          </label>
          <EnvironmentTable
            rows={room.environment}
            onChange={(environment) => onChange({ ...room, environment })}
          />
          <MoistureTable
            rows={room.moisture}
            goalMax={goalMax}
            onChange={(moisture) => onChange({ ...room, moisture })}
          />
        </div>
      )}
    </article>
  )
}
