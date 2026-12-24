import { useState } from "react"
import {
  CircleDollarSign,
  FileClock,
  ListChecks,
  Settings,
  SlidersHorizontal,
  UserCog,
} from "lucide-react"
import { AuditHistory } from "@/features/settings/AuditHistory"
import { CustomFieldsSettings } from "@/features/settings/CustomFieldsSettings"
import { PaymentSettings } from "@/features/settings/PaymentSettings"
import { PipelineSettings } from "@/features/settings/PipelineSettings"
import { SystemSettings } from "@/features/settings/SystemSettings"
import { UsersSettings } from "@/features/settings/UsersSettings"
import type { Job } from "@/types/job"
import type { AuditEntry, CustomFieldDefinition } from "@/types/settings"
import { useQueryTab } from "@/lib/router"

const settingsNav = [
  ["Pipeline", ListChecks],
  ["Custom Fields", SlidersHorizontal],
  ["Payment Tiers", CircleDollarSign],
  ["Users & Roles", UserCog],
  ["System", Settings],
  ["Audit History", FileClock],
] as const

export function SettingsModule({
  stages,
  jobs,
  customFields,
  auditEntries,
  onStages,
  onCustomFields,
  onPaymentConfig,
  notify,
}: {
  stages: string[]
  jobs: Job[]
  customFields: CustomFieldDefinition[]
  auditEntries: AuditEntry[]
  onStages: (stages: string[]) => void
  onCustomFields: (fields: CustomFieldDefinition[]) => void
  onPaymentConfig: (percentages: number[]) => Promise<void> | void
  notify: (message: string) => void
}) {
  const [active, setActive] = useQueryTab("section", settingsNav.map(([label]) => label), "Pipeline")
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">Administration</div>
          <h1>Settings</h1>
          <p>
            Configure workflow behavior, custom data, permissions, and system
            defaults.
          </p>
        </div>
      </div>
      <div className="settings-layout">
        <aside className="settings-nav">
          {settingsNav.map(([label, Icon]) => (
            <button
              className={active === label ? "active" : ""}
              key={label}
              onClick={() => setActive(label)}
            >
              <Icon size={16} />
              {label}
            </button>
          ))}
        </aside>
        <section className="settings-content">
          {active === "Pipeline" && (
            <PipelineSettings
              stages={stages}
              jobs={jobs}
              onChange={onStages}
              notify={notify}
            />
          )}
          {active === "Custom Fields" && (
            <CustomFieldsSettings
              fields={customFields}
              onChange={onCustomFields}
              notify={notify}
            />
          )}
          {active === "Payment Tiers" && (
            <PaymentSettings onSave={onPaymentConfig} notify={notify} />
          )}
          {active === "Users & Roles" && <UsersSettings notify={notify} />}
          {active === "System" && <SystemSettings notify={notify} />}
          {active === "Audit History" && (
            <AuditHistory entries={auditEntries} />
          )}
        </section>
      </div>
    </>
  )
}
