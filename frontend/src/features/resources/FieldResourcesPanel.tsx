import { Wrench } from "lucide-react"
import { ResourcesCostsTab } from "@/features/resources/ResourcesCostsTab"
import type { JobResourceRecord } from "@/types/resources"

export function FieldResourcesPanel({
  record,
  onSave,
}: {
  record: JobResourceRecord
  onSave: (record: JobResourceRecord, action: string) => void
}) {
  return (
    <div className="field-resources">
      <div className="field-resources-head">
        <div>
          <Wrench size={17} />
          <span>
            <strong>Equipment, materials & vehicles</strong>
            <small>Costs and receipt details are restricted.</small>
          </span>
        </div>
      </div>
      <ResourcesCostsTab
        record={{ ...record, receipts: [] }}
        role="Technician / Field Team"
        onSave={onSave}
      />
    </div>
  )
}
