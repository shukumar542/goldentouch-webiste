import { useState } from "react"
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Filter,
  ShieldCheck,
  Users,
} from "lucide-react"
import { ModuleHeader } from "@/components/ui/ModuleHeader"
import { ModuleStat } from "@/components/ui/ModuleStat"
import { Pagination, usePagination } from "@/components/ui/Pagination"
import { ClientDrawer } from "@/features/clients/ClientDrawer"
import { ClientModal } from "@/features/clients/ClientModal"
import type { Client } from "@/types/client"
import type { Job } from "@/types/job"
import type { CustomFieldDefinition } from "@/types/settings"
import { plural } from "@/lib/plural"

export function ClientsModule({
  clients,
  jobs,
  query,
  finalStage,
  customFields,
  onSave,
}: {
  customFields: CustomFieldDefinition[]
  clients: Client[]
  jobs: Job[]
  query: string
  /** The last pipeline stage (e.g. "Completed / Paid"); jobs there are closed. */
  finalStage: string
  onSave: (client: Client, isNew: boolean) => void
}) {
  const [selected, setSelected] = useState<Client | null>(null)
  const [editing, setEditing] = useState<Client | null>(null)
  const [carrier, setCarrier] = useState("All carriers")
  const filtered = clients.filter(
    (client) =>
      [
        client.name,
        client.phone,
        client.email,
        client.address,
        client.claim,
      ].some((value) => value.toLowerCase().includes(query.toLowerCase())) &&
      (carrier === "All carriers" || client.carrier === carrier),
  )
  const blank: Client = {
    id: "",
    name: "",
    phone: "",
    alternatePhone: "",
    email: "",
    address: "",
    billingAddress: "",
    carrier: "State Farm",
    policy: "",
    claim: "",
    deductible: 0,
    coverage: 0,
    adjuster: "",
    adjusterPhone: "",
    adjusterEmail: "",
    notes: "",
    lastActivity: "Just now",
  }
  const activeJobs = jobs.filter((job) => job.stage !== finalStage)
  const openClaims = new Set(activeJobs.map((job) => job.claim).filter((claim) => claim && claim !== "Claim not entered"))
  const openCarriers = new Set(activeJobs.map((job) => job.carrier).filter(Boolean))
  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000
  const recent = (iso?: string) => !!iso && new Date(iso).getTime() >= weekAgo
  const clientsUpdated = clients.filter((client) => recent(client.updatedAt)).length
  const jobsUpdated = jobs.filter((job) => recent(job.updatedAt)).length
  const paging = usePagination(filtered, 10)
  return (
    <>
      <ModuleHeader
        eyebrow="CRM workspace"
        title="Clients & Claims"
        description="Manage property owners, insurance claims, adjusters, and linked restoration jobs."
        action={() => setEditing(blank)}
        actionLabel="Add Client"
      />
      <div className="module-stat-row">
        <ModuleStat
          icon={<Users size={18} />}
          label="Total clients"
          value={clients.length.toString()}
          note={`${activeJobs.length} active job${activeJobs.length === 1 ? "" : "s"}`}
        />
        <ModuleStat
          icon={<ShieldCheck size={18} />}
          label="Open claims"
          value={openClaims.size.toString()}
          note={`Across ${openCarriers.size} carrier${openCarriers.size === 1 ? "" : "s"}`}
        />
        <ModuleStat
          icon={<CalendarDays size={18} />}
          label="Activity this week"
          value={(clientsUpdated + jobsUpdated).toString()}
          note={`${clientsUpdated} client and ${jobsUpdated} job record${jobsUpdated === 1 ? "" : "s"} updated in 7 days`}
        />
      </div>
      <section className="data-panel">
        <div className="data-toolbar">
          <div>
            <h2>Client directory</h2>
            <p>{plural(filtered.length, "record")} shown</p>
          </div>
          <label className="compact-filter">
            <Filter size={15} />
            <select
              value={carrier}
              onChange={(event) => setCarrier(event.target.value)}
            >
              <option>All carriers</option>
              {[...new Set(clients.map((client) => client.carrier))].map(
                (item) => (
                  <option key={item}>{item}</option>
                ),
              )}
            </select>
          </label>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Client</th>
                <th>Contact</th>
                <th>Property address</th>
                <th>Active jobs</th>
                <th>Insurance / claim</th>
                <th>Last activity</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {paging.rows.map((client) => {
                const linked = jobs.filter((job) => job.client === client.name)
                return (
                  <tr key={client.id} onClick={() => setSelected(client)}>
                    <td>
                      <div className="person-cell">
                        <div className="client-avatar">
                          {client.name
                            .split(" ")
                            .map((word) => word[0])
                            .join("")}
                        </div>
                        <div>
                          <strong>{client.name}</strong>
                          <small>{client.id}</small>
                        </div>
                      </div>
                    </td>
                    <td>
                      <strong>{client.phone}</strong>
                      <small>{client.email}</small>
                    </td>
                    <td>{client.address}</td>
                    <td>
                      <span className="count-pill">
                        {
                          linked.filter(
                            (job) => job.stage !== "Completed / Paid",
                          ).length
                        }
                      </span>
                    </td>
                    <td>
                      <strong>{client.carrier}</strong>
                      <small>{client.claim}</small>
                    </td>
                    <td>{client.lastActivity}</td>
                    <td>
                      <ChevronRight size={16} />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <Pagination
          page={paging.page}
          pages={paging.pages}
          from={paging.from}
          to={paging.to}
          total={paging.total}
          onPage={paging.setPage}
        />
      </section>
      {selected && (
        <ClientDrawer
          client={selected}
          jobs={jobs.filter((job) => job.client === selected.name)}
          customFields={customFields}
          onClose={() => setSelected(null)}
          onEdit={() => {
            setEditing(selected)
            setSelected(null)
          }}
        />
      )}
      {editing && (
        <ClientModal
          client={editing}
          isNew={!clients.some((client) => client.id === editing.id)}
          customFields={customFields}
          onClose={() => setEditing(null)}
          onSave={(client, isNew) => {
            onSave(client, isNew)
            setEditing(null)
          }}
        />
      )}
    </>
  )
}
