import { useEffect, useState } from "react"
import { Check } from "lucide-react"
import { api, errorMessage } from "@/api/client"
import { ClientSigning } from "@/features/portals/client/ClientSigning"
import type { VaultDocument } from "@/types/document"

type PublicDocument = { code: string; name: string; client: string; content: string; status: string }

/** Opened from the signing email: /sign?token=… — no login needed. */
export function PublicSignScreen({ token }: { token: string }) {
  const [doc, setDoc] = useState<PublicDocument | null>(null)
  const [error, setError] = useState("")
  const [done, setDone] = useState(false)

  useEffect(() => {
    api.get<PublicDocument>(`/sign/${token}`, false).then(setDoc, (failure) => setError(errorMessage(failure)))
  }, [token])

  if (error || done || (doc && doc.status.startsWith("Signed"))) {
    return (
      <div className="app-status">
        <div>
          <strong>{done || doc?.status.startsWith("Signed") ? "Thank you — the document is signed." : "This signing link is not valid"}</strong>
          {done || doc?.status.startsWith("Signed") ? (
            <p>
              <Check size={15} /> Golden Touch Restoration has received your signature.
            </p>
          ) : (
            <p>{error} Ask Golden Touch Restoration to send a new link.</p>
          )}
        </div>
      </div>
    )
  }
  if (!doc) return <div className="app-status">Loading document…</div>

  const document: VaultDocument = {
    id: doc.code,
    name: doc.name,
    client: doc.client,
    jobId: "",
    template: "",
    created: "",
    sent: "",
    recipient: "",
    status: "Viewed",
    content: doc.content,
    updated: "",
  }
  return (
    <ClientSigning
      document={document}
      onClose={() => window.history.back()}
      onComplete={(signatureImage) =>
        api.post(`/sign/${token}`, { signerName: doc.client, signatureImage }, false).then(
          () => setDone(true),
          (failure) => setError(errorMessage(failure)),
        )
      }
    />
  )
}
