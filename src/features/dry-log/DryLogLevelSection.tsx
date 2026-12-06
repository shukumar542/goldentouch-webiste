import { useState } from "react"
import { Layers, Plus, Trash2 } from "lucide-react"
import { DRY_LOG_LISTS } from "@/features/dry-log/DryLogDatalists"
import { DryLogRoomCard } from "@/features/dry-log/DryLogRoomCard"
import { blankRoom } from "@/lib/dryLog"
import type { DryLogLevel } from "@/types/dryLog"

/** A level (Basement, 1st Floor…) with any number of rooms. */
export function DryLogLevelSection({
  level,
  goalMax,
  onChange,
  onRemove,
}: {
  level: DryLogLevel
  goalMax: number
  onChange: (level: DryLogLevel) => void
  onRemove: () => void
}) {
  // Rooms added during this session open straight away; existing ones start collapsed.
  const [newRoomIds, setNewRoomIds] = useState<string[]>([])

  const addRoom = () => {
    const room = blankRoom("")
    setNewRoomIds((ids) => [...ids, room.id])
    onChange({ ...level, rooms: [...level.rooms, room] })
  }

  return (
    <section className="dl-level">
      <header>
        <Layers size={17} />
        <input
          className="dl-level-name"
          list={DRY_LOG_LISTS.level}
          value={level.name}
          placeholder="Level name, e.g. Basement"
          aria-label="Level name"
          autoFocus={!level.name}
          onChange={(event) => onChange({ ...level, name: event.target.value })}
        />
        <span className="dl-level-count">
          {level.rooms.length} room{level.rooms.length === 1 ? "" : "s"}
        </span>
        <button className="button secondary" onClick={addRoom}>
          <Plus size={14} /> Add Room
        </button>
        <button
          className="cell-icon"
          aria-label={`Remove level ${level.name}`}
          onClick={() => {
            if (window.confirm(`Remove "${level.name || "this level"}" with all its rooms and readings?`))
              onRemove()
          }}
        >
          <Trash2 size={14} />
        </button>
      </header>
      {level.rooms.length === 0 && (
        <p className="dl-empty-note">No rooms yet. Use “Add Room” to add the first one.</p>
      )}
      {level.rooms.map((room, index) => (
        <DryLogRoomCard
          key={room.id}
          room={room}
          number={index + 1}
          goalMax={goalMax}
          defaultOpen={newRoomIds.includes(room.id)}
          onChange={(updated) =>
            onChange({ ...level, rooms: level.rooms.map((item) => (item.id === room.id ? updated : item)) })
          }
          onRemove={() => onChange({ ...level, rooms: level.rooms.filter((item) => item.id !== room.id) })}
        />
      ))}
    </section>
  )
}
