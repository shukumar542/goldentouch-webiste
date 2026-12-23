import { useRef, useState } from "react"
import { Check, Plus, X } from "lucide-react"
import { TEMPLATE_FIELDS, type DocumentTemplate } from "@/types/document"

type Draft = Pick<DocumentTemplate, "id" | "name" | "body">

export function TemplateEditor({
  template,
  onClose,
  onSave,
}: {
  template: Draft
  onClose: () => void
  onSave: (template: Draft) => Promise<void>
}) {
  const [draft, setDraft] = useState(template)
  const [error, setError] = useState("")
  const [saving, setSaving] = useState(false)
  const bodyRef = useRef<HTMLTextAreaElement>(null)
  const isNew = !template.id

  /** Puts {{Field}} where the cursor is in the text. */
  const insertField = (field: string) => {
    const area = bodyRef.current
    const token = `{{${field}}}`
    const start = area?.selectionStart ?? draft.body.length
    const end = area?.selectionEnd ?? draft.body.length
    const body = draft.body.slice(0, start) + token + draft.body.slice(end)
    setDraft({ ...draft, body })
    requestAnimationFrame(() => {
      area?.focus()
      area?.setSelectionRange(start + token.length, start + token.length)
    })
  }

  const save = async () => {
    if (!draft.name.trim()) return setError("Template name is required.")
    if (!draft.body.trim()) return setError("Template text is required.")
    const unknown = (draft.body.match(/\{\{(\w+)\}\}/g) ?? [])
      .map((match) => match.slice(2, -2))
      .filter((field) => !(TEMPLATE_FIELDS as readonly string[]).includes(field))
    if (unknown.length)
      return setError(`Unknown field: ${[...new Set(unknown)].map((f) => `{{${f}}}`).join(", ")}`)
    setError("")
    setSaving(true)
    await onSave({ ...draft, name: draft.name.trim(), body: draft.body.trim() })
    setSaving(false)
  }

  return (
    <div className="modal-layer">
      <button
        className="modal-scrim"
        aria-label="Close template editor"
        onClick={onClose}
      />
      <div className="modal template-editor-modal">
        <div className="modal-head">
          <div>
            <span className="eyebrow">Document template</span>
            <h2>{isNew ? "New template" : "Edit template"}</h2>
            <p>Fields are filled from the job when a document is generated.</p>
          </div>
          <button className="icon-button" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <div className="modal-body">
          {error && <div className="form-alert">{error}</div>}
          <div className="form-grid">
            <label className="span-2">
              Template name *
              <input
                value={draft.name}
                onChange={(event) => setDraft({ ...draft, name: event.target.value })}
              />
            </label>
            <div className="span-2 template-field-buttons">
              <span>Insert field</span>
              {TEMPLATE_FIELDS.map((field) => (
                <button
                  type="button"
                  className="button quiet"
                  key={field}
                  onClick={() => insertField(field)}
                >
                  <Plus size={12} /> {field.replaceAll("_", " ")}
                </button>
              ))}
            </div>
            <label className="span-2">
              Template text *
              <textarea
                ref={bodyRef}
                rows={10}
                value={draft.body}
                onChange={(event) => setDraft({ ...draft, body: event.target.value })}
              />
            </label>
          </div>
          {!isNew && (
            <p className="settings-note">
              Documents already generated from this template keep their own text.
            </p>
          )}
        </div>
        <div className="modal-footer">
          <button className="button secondary" onClick={onClose}>
            Cancel
          </button>
          <span />
          <button className="button primary" onClick={save} disabled={saving}>
            <Check size={15} /> {saving ? "Saving…" : isNew ? "Create template" : "Save template"}
          </button>
        </div>
      </div>
    </div>
  )
}
