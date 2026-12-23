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
  notifications,
  onReadNotifications,
  onSign,
}: {
  client: Client
  jobs: Job[]
  documents: VaultDocument[]
  onSwitchRole: () => void
  notifications: AppNotification[]
  onReadNotifications: () => void
  onSign: (id: string, status: DocumentStatus, signatureImage?: string | null) => void
}) {
  const [active, setActive] = useState("Documents")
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
                <span />
                <span />
                <span />
                <span />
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
            title="Contact Golden Touch"
            description="Reach the project team with questions about your restoration."
          />
          <div className="contact-options">
            <a href="tel:+14045550100">
              <Phone size={20} />
              <div>
                <strong>Call our office</strong>
                <span>(404) 555-0100</span>
              </div>
            </a>
            <a href="mailto:projects@goldentouch.example.com">
              <Send size={20} />
              <div>
                <strong>Email project support</strong>
                <span>projects@goldentouch.example.com</span>
              </div>
            </a>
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
