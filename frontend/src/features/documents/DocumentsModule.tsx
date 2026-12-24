import { useState } from "react"
import {
  ChevronRight,
  FileCheck2,
  FilePlus2,
  FileText,
  Filter,
} from "lucide-react"
import { PageHeader } from "@/components/ui/PageHeader"
import { DocumentDrawer } from "@/features/documents/DocumentDrawer"
import { DocumentStatusBadge } from "@/features/documents/DocumentStatusBadge"
import { GenerateDocument } from "@/features/documents/GenerateDocument"
import { SigningPortal } from "@/features/documents/SigningPortal"
import { TemplatesView } from "@/features/documents/TemplatesView"
import type { Client } from "@/types/client"
import type { DocumentStatus, DocumentTemplate, VaultDocument } from "@/types/document"
import type { Job } from "@/types/job"
import { useQueryTab } from "@/lib/router"

export function DocumentsModule({
  documents,
  jobs,
  clients,
  query,
  onSave,
  onStatus,
  templates,
  canEditTemplates,
  onSaveTemplate,
  notify,
}: {
  documents: VaultDocument[]
  templates: DocumentTemplate[]
  canEditTemplates: boolean
  onSaveTemplate: (template: Pick<DocumentTemplate, "id" | "name" | "body">) => Promise<boolean>
  jobs: Job[]
  clients: Client[]
  query: string
  /** Resolves to the saved document, or null when saving failed. */
  onSave: (document: VaultDocument) => Promise<VaultDocument | null>
  /** Resolves to true once the server accepted the change. */
  onStatus: (id: string, status: DocumentStatus) => Promise<boolean>
  notify: (message: string) => void
}) {
  const [tab, setTab] = useQueryTab("tab", ["Documents", "Templates"], "Documents")
  const [status, setStatus] = useState<DocumentStatus | "All statuses">(
    "All statuses",
  )
  const [generating, setGenerating] = useState(false)
  const [selected, setSelected] = useState<VaultDocument | null>(null)
  const [signing, setSigning] = useState<VaultDocument | null>(null)
  const filtered = documents.filter(
    (document) =>
      [document.name, document.client, document.jobId, document.template].some(
        (value) => value.toLowerCase().includes(query.toLowerCase()),
      ) &&
      (status === "All statuses" || document.status === status),
  )
  return (
    <>
      <PageHeader
        eyebrow="Records & approvals"
        title="Document Vault & E-Sign"
        description="Generate populated documents, manage templates, and collect client signatures."
        label="Generate Document"
        onAction={() =>
          jobs.length && templates.length
            ? setGenerating(true)
            : notify("A job and a document template are needed first")
        }
        icon={<FilePlus2 size={16} />}
      />
      <div className="module-tabs">
        <button
          className={tab === "Documents" ? "active" : ""}
          onClick={() => setTab("Documents")}
        >
          <FileText size={15} /> Documents
        </button>
        <button
          className={tab === "Templates" ? "active" : ""}
          onClick={() => setTab("Templates")}
        >
          <FileCheck2 size={15} /> Templates
        </button>
      </div>
      {tab === "Documents" ? (
        <section className="data-panel">
          <div className="data-toolbar">
            <div>
              <h2>Document vault</h2>
              <p>{filtered.length} generated records</p>
            </div>
            <label className="compact-filter">
              <Filter size={15} />
              <select
                value={status}
                onChange={(event) =>
                  setStatus(
                    event.target.value as DocumentStatus | "All statuses",
                  )
                }
              >
                <option>All statuses</option>
                <option>Draft</option>
                <option>Sent</option>
                <option>Viewed</option>
                <option>Signed</option>
                <option>Signed & Completed</option>
              </select>
            </label>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Document</th>
                  <th>Client / job</th>
                  <th>Template</th>
                  <th>Created</th>
                  <th>Sent</th>
                  <th>Recipient</th>
                  <th>Signature status</th>
                  <th>Last updated</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {filtered.map((document) => (
                  <tr key={document.id} onClick={() => setSelected(document)}>
                    <td>
                      <div className="document-name">
                        <FileText size={16} />
                        <div>
                          <strong>{document.name}</strong>
                          <small>{document.id}</small>
                        </div>
                      </div>
                    </td>
                    <td>
                      <strong>{document.client}</strong>
                      <small>{document.jobId}</small>
                    </td>
                    <td>{document.template}</td>
                    <td>{document.created}</td>
                    <td>{document.sent || "Not sent"}</td>
                    <td>{document.recipient}</td>
                    <td>
                      <DocumentStatusBadge status={document.status} />
                    </td>
                    <td>{document.updated}</td>
                    <td>
                      <ChevronRight size={15} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <TemplatesView
          templates={templates}
          jobs={jobs}
          canEdit={canEditTemplates}
          onSave={onSaveTemplate}
        />
      )}
      {generating && (
        <GenerateDocument
          jobs={jobs}
          templates={templates}
          clients={clients}
          onClose={() => setGenerating(false)}
          onSave={async (document) => {
            const saved = await onSave(document)
            if (!saved) return
            setGenerating(false)
            setSelected(saved)
          }}
        />
      )}
      {selected && (
        <DocumentDrawer
          document={selected}
          onClose={() => setSelected(null)}
          onSend={async () => {
            if (await onStatus(selected.id, "Sent"))
              setSelected({ ...selected, status: "Sent", sent: "Just now" })
          }}
          onSign={() => {
            // Opening a sent document for signing counts as viewed.
            if (selected.status === "Sent") void onStatus(selected.id, "Viewed")
            setSigning({
              ...selected,
              status: selected.status === "Sent" ? "Viewed" : selected.status,
            })
            setSelected(null)
          }}
        />
      )}
      {signing && (
        <SigningPortal
          document={signing}
          onClose={() => setSigning(null)}
          onComplete={() => {
            onStatus(signing.id, "Signed & Completed")
            setSigning(null)
          }}
        />
      )}
    </>
  )
}
