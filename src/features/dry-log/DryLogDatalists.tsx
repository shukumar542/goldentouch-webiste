import {
  equipmentSuggestions,
  levelSuggestions,
  materialSuggestions,
  roomSuggestions,
} from "@/constants/dryLog"

/** ids of the shared <datalist> suggestion lists used by dry log text inputs. */
export const DRY_LOG_LISTS = {
  material: "dl-list-material",
  level: "dl-list-level",
  room: "dl-list-room",
  equipment: "dl-list-equipment",
}

const lists: [string, string[]][] = [
  [DRY_LOG_LISTS.material, materialSuggestions],
  [DRY_LOG_LISTS.level, levelSuggestions],
  [DRY_LOG_LISTS.room, roomSuggestions],
  [DRY_LOG_LISTS.equipment, equipmentSuggestions],
]

/** Renders the pick lists once; inputs use them via `list=` and still accept free text. */
export function DryLogDatalists() {
  return (
    <>
      {lists.map(([id, options]) => (
        <datalist id={id} key={id}>
          {options.map((option) => (
            <option key={option} value={option} />
          ))}
        </datalist>
      ))}
    </>
  )
}
