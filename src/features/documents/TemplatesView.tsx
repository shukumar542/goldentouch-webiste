import { Eye, FileSignature, MoreHorizontal, PenLine } from "lucide-react"
import { documentTemplates, templateContent } from "@/data/documents"

export function TemplatesView({
  notify,
}: {
  notify: (message: string) => void
}) {
  return (
    <div className="template-grid">
      {documentTemplates.map((template) => (
        <article className="template-card" key={template.name}>
          <div className="template-icon">
            <FileSignature size={21} />
          </div>
          <button className="card-menu">
            <MoreHorizontal size={16} />
          </button>
          <h3>{template.name}</h3>
          <p>{templateContent[template.name]}</p>
          <div>
            <span>{template.fields} mapped fields</span>
            <span>Updated {template.updated}</span>
          </div>
          <div className="template-actions">
            <button
              className="button secondary"
              onClick={() =>
                notify(`${template.name} preview opened in prototype`)
              }
            >
              <Eye size={14} /> Preview
            </button>
            <button
              className="button secondary"
              onClick={() =>
                notify("Template field mapping saved in prototype")
              }
            >
              <PenLine size={14} /> Map fields
            </button>
          </div>
        </article>
      ))}
    </div>
  )
}
