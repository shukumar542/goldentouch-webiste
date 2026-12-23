import { useState } from "react"
import { Eye, FilePlus2, FileSignature, PenLine } from "lucide-react"
import { TemplateEditor } from "@/features/documents/TemplateEditor"
import { TemplatePreview } from "@/features/documents/TemplatePreview"
import type { DocumentTemplate } from "@/types/document"
import type { Job } from "@/types/job"

export function TemplatesView({
  templates,
  jobs,
  canEdit,
  onSave,
}: {
  templates: DocumentTemplate[]
  jobs: Job[]
  /** Only admins create and edit templates. */
  canEdit: boolean
  onSave: (template: Pick<DocumentTemplate, "id" | "name" | "body">) => Promise<boolean>
}) {
  const [previewing, setPreviewing] = useState<DocumentTemplate | null>(null)
  const [editing, setEditing] = useState<Pick<DocumentTemplate, "id" | "name" | "body"> | null>(null)
  return (
    <>
      {canEdit && (
        <div className="template-toolbar">
          <button
            className="button secondary"
            onClick={() => setEditing({ id: "", name: "", body: "" })}
          >
            <FilePlus2 size={14} /> New template
          </button>
        </div>
      )}
      {templates.length === 0 && (
        <p className="calendar-empty">No templates yet.</p>
      )}
      <div className="template-grid">
        {templates.map((template) => (
          <article className="template-card" key={template.id}>
            <div className="template-icon">
              <FileSignature size={21} />
            </div>
            <h3>{template.name}</h3>
            <p>{template.body}</p>
            <div>
              <span>{template.fields} mapped fields</span>
              <span>Updated {template.updated}</span>
            </div>
            <div className="template-actions">
              <button
                className="button secondary"
                onClick={() => setPreviewing(template)}
              >
                <Eye size={14} /> Preview
              </button>
              {canEdit && (
                <button
                  className="button secondary"
                  onClick={() => setEditing(template)}
                >
                  <PenLine size={14} /> Edit template
                </button>
              )}
            </div>
          </article>
        ))}
      </div>
      {previewing && (
        <TemplatePreview
          template={previewing}
          jobs={jobs}
          onClose={() => setPreviewing(null)}
          onEdit={
            canEdit
              ? () => {
                  setEditing(previewing)
                  setPreviewing(null)
                }
              : undefined
          }
        />
      )}
      {editing && (
        <TemplateEditor
          template={editing}
          onClose={() => setEditing(null)}
          onSave={async (template) => {
            if (await onSave(template)) setEditing(null)
          }}
        />
      )}
    </>
  )
}
