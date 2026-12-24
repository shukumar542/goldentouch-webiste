import { useState } from "react"
import {
  FileSignature,
  FileText,
  Home,
  Phone,
  Send,
  ShieldCheck,
  User,
} from "lucide-react"
import { InfoRows } from "@/components/ui/InfoRows"
import { ClientDocumentStatus } from "@/features/portals/client/ClientDocumentStatus"
import { ClientSigning } from "@/features/portals/client/ClientSigning"
import { PortalHeading } from "@/features/portals/shared/PortalHeading"
import { PortalProfile } from "@/features/portals/shared/PortalProfile"
import { PortalShell } from "@/features/portals/shared/PortalShell"
import type { Client } from "@/types/client"
import type { DocumentStatus, VaultDocument } from "@/types/document"
import type { Job } from "@/types/job"
import type { AppNotification } from "@/types/notification"
import { usePathTab } from "@/lib/router"

const clientNav = [
  { label: "Documents", icon: <FileSignature size={18} /> },
  { label: "My Project", icon: <Home size={18} /> },
  { label: "Contact", icon: <Phone size={18} /> },
  { label: "Profile", icon: <User size={18} /> },
]

export function ClientPortal({
  client,
  jobs,
  documents,
  onSwitchRole,
  onChangePassword,
  onSavePhone,
  stages,
  contact,
  notifications,
  onReadNotifications,
  onSign,
}: {
  client: Client
  jobs: Job[]
  documents: VaultDocument[]
  onSwitchRole: () => void
  onChangePassword: (current: string, next: string) => Promise<boolean>
  onSavePhone: (phone: string) => Promise<boolean>
  /** Pipeline stages in order, to show how far the project has come. */
  stages: string[]
  /** Office contact details from Settings → System. */
  contact: { companyName: string; email: string; phone: string } | null
  notifications: AppNotification[]
  onReadNotifications: () => void
  onSign: (id: string, status: DocumentStatus, signatureImage?: string | null) => void
}) {
  /** 1–4 filled steps (Intake → Approved → In progress → Complete) from the stage's place in the pipeline. */
  const progressSteps = (stage: string) => {
    const index = stages.indexOf(stage)
    if (index < 0 || stages.length < 2) return 1
    if (index === stages.length - 1) return 4
    return 1 + Math.min(2, Math.round((index / (stages.length - 1)) * 3))
  }
  // The open tab lives in the address (/schedule, /photos …) so a reload stays on it.
  const [active, setActive] = usePathTab(clientNav.map((item) => item.label), "Documents")
  const [signing, setSigning] = useState<VaultDocument | null>(null)
  const ownJobs = jobs.filter((job) => job.client === client.name)
  const ownDocuments = documents.filter(
    (document) => document.client === client.name,
  )
  return (
    <PortalShell
      role="Client"
      identity={client.name}
      subtitle="Property Owner"
      initials="SM"
      nav={clientNav}
      active={active}
      onNav={setActive}
      onSwitchRole={onSwitchRole}
      notifications={notifications}
      onReadNotifications={onReadNotifications}
    >
      {active === "Documents" && (
        <>
          <PortalHeading
            eyebrow="Document center"
            title="Documents requiring your attention"
            description="Review and sign documents connected to your restoration project."
          />
          <div className="client-security">
            <ShieldCheck size={17} />
            <div>
              <strong>Private client view</strong>
              <span>Only records belonging to {client.name} are visible.</span>
            </div>
          </div>
          <div className="client-document-list">
            {ownDocuments.map((document) => (
              <article key={document.id}>
                <div className="client-doc-icon">
                  <FileText size={20} />
                </div>
                <div>
                  <span>{document.template}</span>
                  <h3>{document.name}</h3>
                  <p>
                    {document.jobId} · Updated {document.updated}
                  </p>
                </div>
                <ClientDocumentStatus status={document.status} />
                {document.status !== "Signed & Completed" && (
                  <button
                    className="button primary"
                    onClick={() => {
                      onSign(document.id, "Viewed")
                      setSigning({ ...document, status: "Viewed" })
                    }}
                  >
                    <FileSignature size={15} /> Review & Sign
                  </button>
                )}
              </article>
            ))}
          </div>
        </>
      )}
      {active === "My Project" && (
        <>
          <PortalHeading
            eyebrow="Project overview"
            title="My restoration project"
            description="A simplified view of your property and current progress."
          />
          {ownJobs.map((job) => (
            <div className="client-project" key={job.id}>
              <div className="client-project-head">
                <div>
                  <span>{job.id}</span>
                  <h2>{job.type} restoration</h2>
                </div>
                <strong>{job.stage}</strong>
              </div>
              <InfoRows
                rows={[
                  ["Property", job.address],
                  ["Scheduled", job.scheduled],
                  ["Project manager", job.manager],
                  ["Scope", job.description],
                ]}
              />
              <div className="client-progress">
                {[0, 1, 2, 3].map((step) => (
                  <span key={step} className={step < progressSteps(job.stage) ? "done" : ""} />
                ))}
                <small>Intake</small>
                <small>Approved</small>
                <small>In progress</small>
                <small>Complete</small>
              </div>
            </div>
          ))}
        </>
      )}
      {active === "Contact" && (
        <>
          <PortalHeading
            eyebrow="Project support"
            title={`Contact ${contact?.companyName || "Golden Touch"}`}
            description="Reach the project team with questions about your restoration."
          />
          <div className="contact-options">
            {contact?.phone && (
              <a href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`}>
                <Phone size={20} />
                <div>
                  <strong>Call our office</strong>
                  <span>{contact.phone}</span>
                </div>
              </a>
            )}
            {contact?.email && (
              <a href={`mailto:${contact.email}`}>
                <Send size={20} />
                <div>
                  <strong>Email project support</strong>
                  <span>{contact.email}</span>
                </div>
              </a>
            )}
            {!contact?.phone && !contact?.email && (
              <p className="portal-empty">
                Contact details have not been added yet. Your project manager will reach out to you.
              </p>
            )}
          </div>
        </>
      )}
      {active === "Profile" && (
        <PortalProfile
          name={client.name}
          role="Property Owner"
          phone={client.phone}
          email={client.email}
          onSwitchRole={onSwitchRole}
          onChangePassword={onChangePassword}
          onSavePhone={onSavePhone}
        />
      )}
      {signing && (
        <ClientSigning
          document={signing}
          onClose={() => setSigning(null)}
          onComplete={(signatureImage) => {
            onSign(signing.id, "Signed & Completed", signatureImage)
            setSigning(null)
          }}
        />
      )}
    </PortalShell>
  )
}
