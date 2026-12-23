import { useState } from "react"
import { Eye, Filter, Pencil, Send } from "lucide-react"
import { ModuleHeader } from "@/components/ui/ModuleHeader"
import { EstimateModal } from "@/features/estimates/EstimateModal"
import { EstimatePreview } from "@/features/estimates/EstimatePreview"
import { EstimateStatusBadge } from "@/features/estimates/EstimateStatusBadge"
import { SendEstimateModal } from "@/features/estimates/SendEstimateModal"
import { displayDay, today } from "@/lib/calendarDates"
import { formatCurrency } from "@/lib/format"
import type { Client } from "@/types/client"
import type { Estimate, EstimateStatus } from "@/types/estimate"
import type { Job } from "@/types/job"
import type { CustomFieldDefinition } from "@/types/settings"
import { plural } from "@/lib/plural"

export function EstimatesModule({
  estimates,
  jobs,
  clients,
  query,
  onSave,
  emailEnabled,
  customFields,
  onSend,
}: {
  customFields: CustomFieldDefinition[]
  estimates: Estimate[]
  jobs: Job[]
  clients: Client[]
  query: string
  onSave: (estimate: Estimate, isNew: boolean) => void
  emailEnabled: boolean
  /** Resolves to true when the server accepted the send. */
  onSend: (id: string, mail: { recipient: string; subject: string; message: string }) => Promise<boolean>
}) {
  const [status, setStatus] = useState<EstimateStatus | "All statuses">(
    "All statuses",
  )
  const [editing, setEditing] = useState<Estimate | null>(null)
  const [preview, setPreview] = useState<Estimate | null>(null)
  const [sending, setSending] = useState<Estimate | null>(null)
  const filtered = estimates.filter(
    (estimate) =>
      [estimate.id, estimate.jobId, estimate.client, estimate.scope].some(
        (value) => value.toLowerCase().includes(query.toLowerCase()),
      ) &&
      (status === "All statuses" || estimate.status === status),
  )
  const total = estimates.reduce((sum, item) => sum + item.amount, 0)
  const collected = estimates.reduce((sum, item) => sum + item.paid, 0)
  const blank: Estimate = {
    id: "",
    jobId: jobs[0]?.id ?? "",
    client: jobs[0]?.client ?? "",
    date: displayDay(today()),
    scope: "",
    amount: 0,
    paid: 0,
    recipient: clients.find((client) => client.name === jobs[0]?.client)?.email ?? "",
    status: "Draft",
    updated: "Just now",
  }
  return (
    <>
      <ModuleHeader
        eyebrow="Financial workspace"
        title="Estimates & Billing"
        description="Prepare estimates, track delivery, and monitor collections without changing job stages."
        action={() => (jobs.length ? setEditing(blank) : undefined)}
        actionLabel="New Estimate"
      />
      <div className="finance-summary">
        <div>
          <span>Total sent value</span>
          <strong>{formatCurrency(total)}</strong>
          <small>{plural(estimates.length, "estimate")}</small>
        </div>
        <div>
          <span>Total collected</span>
          <strong>{formatCurrency(collected)}</strong>
          <small>
            {Math.round((collected / total) * 100)}% collection rate
          </small>
        </div>
        <div>
          <span>Outstanding receivables</span>
          <strong>{formatCurrency(total - collected)}</strong>
          <small>
            {estimates.filter((item) => item.paid < item.amount).length} open
            estimates
          </small>
        </div>
      </div>
      <section className="data-panel">
        <div className="data-toolbar">
          <div>
            <h2>Estimate register</h2>
            <p>{plural(filtered.length, "record")} shown</p>
          </div>
          <label className="compact-filter">
            <Filter size={15} />
            <select
              value={status}
              onChange={(e) =>
                setStatus(e.target.value as EstimateStatus | "All statuses")
              }
            >
              <option>All statuses</option>
              <option>Draft</option>
              <option>Sent to Client/Insurance</option>
              <option>Pending Payment</option>
              <option>Partially Paid</option>
              <option>Paid in Full</option>
            </select>
          </label>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Estimate</th>
                <th>Client / job</th>
                <th>Date sent</th>
                <th>Scope overview</th>
                <th>Amount</th>
                <th>Recipient</th>
                <th>Status</th>
                <th>Last updated</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {filtered.map((estimate) => (
                <tr key={estimate.id} onClick={() => setPreview(estimate)}>
                  <td>
                    <strong className="linkish">{estimate.id}</strong>
                  </td>
                  <td>
                    <strong>{estimate.client}</strong>
                    <small>{estimate.jobId}</small>
                  </td>
                  <td>
                    {estimate.status === "Draft" ? "Not sent" : estimate.date}
                  </td>
                  <td>
                    <span className="scope-cell">{estimate.scope}</span>
                  </td>
                  <td>
                    <strong>{formatCurrency(estimate.amount)}</strong>
                    <small>
                      {estimate.paid
                        ? `${formatCurrency(estimate.paid)} collected`
                        : "No payment"}
                    </small>
                  </td>
                  <td>{estimate.recipient}</td>
                  <td>
                    <EstimateStatusBadge status={estimate.status} />
                  </td>
                  <td>{estimate.updated}</td>
                  <td onClick={(event) => event.stopPropagation()}>
                    <div className="row-actions">
                      <button
                        title="Preview"
                        onClick={() => setPreview(estimate)}
                      >
                        <Eye size={15} />
                      </button>
                      <button title="Edit" onClick={() => setEditing(estimate)}>
                        <Pencil size={15} />
                      </button>
                      <button
                        title="Send"
                        disabled={estimate.status === "Paid in Full"}
                        onClick={() => setSending(estimate)}
                      >
                        <Send size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      {editing && (
        <EstimateModal
          estimate={editing}
          jobs={jobs}
          clients={clients}
          isNew={!estimates.some((item) => item.id === editing.id)}
          customFields={customFields}
          onClose={() => setEditing(null)}
          onSave={(estimate, isNew) => {
            onSave(estimate, isNew)
            setEditing(null)
          }}
          onPreview={setPreview}
        />
      )}
      {preview && (
        <EstimatePreview
          estimate={preview}
          job={jobs.find((job) => job.id === preview.jobId)}
          onClose={() => setPreview(null)}
          onEdit={() => {
            setEditing(preview)
            setPreview(null)
          }}
        />
      )}
      {sending && (
        <SendEstimateModal
          estimate={sending}
          onClose={() => setSending(null)}
          defaultRecipient={
            /\S+@\S+\.\S+/.test(sending.recipient)
              ? sending.recipient
              : clients.find((client) => client.name === sending.client)?.email ?? ""
          }
          emailEnabled={emailEnabled}
          onSend={async (mail) => {
            if (await onSend(sending.id, mail)) setSending(null)
          }}
        />
      )}
    </>
  )
}
