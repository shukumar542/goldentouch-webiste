import { useState } from "react"
import { Check, Plus, Trash2, X } from "lucide-react"
import { SettingsTitle } from "@/features/settings/SettingsTitle"
import type { CustomFieldDefinition } from "@/types/settings"

export function CustomFieldsSettings({
  fields,
  onChange,
  notify,
}: {
  fields: CustomFieldDefinition[]
  onChange: (fields: CustomFieldDefinition[]) => void
  notify: (message: string) => void
}) {
  const [adding, setAdding] = useState(false)
  const [draft, setDraft] = useState<CustomFieldDefinition>({
    id: "",
    label: "",
    type: "Text",
    required: false,
    recordType: "Job",
  })
  return (
    <>
      <SettingsTitle
        title="Custom fields"
        text="Add structured data to job, client, and estimate records."
        action={
          <button className="button primary" onClick={() => setAdding(true)}>
            <Plus size={15} /> New Field
          </button>
        }
      />
      <div className="custom-field-table">
        <div className="custom-field-head">
          <span>Field label</span>
          <span>Type</span>
          <span>Record</span>
          <span>Required</span>
          <span />
        </div>
        {fields.map((field) => (
          <div key={field.id}>
            <strong>{field.label}</strong>
            <span>{field.type}</span>
            <span>{field.recordType}</span>
            <label className="mini-toggle">
              <input
                type="checkbox"
                checked={field.required}
                onChange={(event) =>
                  onChange(
                    fields.map((item) =>
                      item.id === field.id
                        ? { ...item, required: event.target.checked }
                        : item,
                    ),
                  )
                }
              />
              <i />
            </label>
            <button
              onClick={() => {
                onChange(fields.filter((item) => item.id !== field.id))
                notify("Custom field removed")
              }}
            >
              <Trash2 size={14} />
            </button>
          </div>
        ))}
      </div>
      {adding && (
        <div className="settings-dialog">
          <div>
            <h3>Create custom field</h3>
            <button onClick={() => setAdding(false)}>
              <X size={17} />
            </button>
          </div>
          <label>
            Field label
            <input
              value={draft.label}
              onChange={(event) =>
                setDraft({ ...draft, label: event.target.value })
              }
            />
          </label>
          <label>
            Field type
            <select
              value={draft.type}
              onChange={(event) =>
                setDraft({
                  ...draft,
                  type: event.target.value as CustomFieldDefinition["type"],
                })
              }
            >
              <option>Text</option>
              <option>Number</option>
              <option>Date</option>
              <option>Dropdown</option>
            </select>
          </label>
          <label>
            Applicable record
            <select
              value={draft.recordType}
              onChange={(event) =>
                setDraft({
                  ...draft,
                  recordType: event.target
                    .value as CustomFieldDefinition["recordType"],
                })
              }
            >
              <option>Job</option>
              <option>Client</option>
              <option>Estimate</option>
            </select>
          </label>
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={draft.required}
              onChange={(event) =>
                setDraft({ ...draft, required: event.target.checked })
              }
            />{" "}
            Required field
          </label>
          <button
            className="button primary"
            disabled={!draft.label.trim()}
            onClick={() => {
              onChange([
                ...fields,
                {
                  ...draft,
                  id: `cf-${draft.label.toLowerCase().replaceAll(" ", "-")}-${Date.now()}`,
                },
              ])
              setAdding(false)
              setDraft({
                id: "",
                label: "",
                type: "Text",
                required: false,
                recordType: "Job",
              })
              notify("Custom field added to relevant forms")
            }}
          >
            <Check size={15} /> Create Field
          </button>
        </div>
      )}
    </>
  )
}
