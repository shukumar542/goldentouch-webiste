import type { DryLogInfo } from "@/types/dryLog"

type TextKey = Exclude<keyof DryLogInfo, "goalMin" | "goalMax">

const fields: { key: TextKey; label: string; type?: string }[] = [
  { key: "insuredName", label: "Insured Name" },
  { key: "claimNumber", label: "Claim Number" },
  { key: "homePhone", label: "Home Phone", type: "tel" },
  { key: "policyNumber", label: "Policy Number" },
  { key: "propertyAddress", label: "Property Address" },
  { key: "leadTechnician", label: "Lead Technician" },
  { key: "mitigationStart", label: "Mitigation Start Date", type: "date" },
  { key: "mitigationEnd", label: "Mitigation End Date", type: "date" },
]

/** Client information block at the top of the dry log (pre-filled from the job, editable). */
export function DryLogInfoForm({
  info,
  onChange,
}: {
  info: DryLogInfo
  onChange: (info: DryLogInfo) => void
}) {
  const set = (key: keyof DryLogInfo, value: string) => onChange({ ...info, [key]: value })
  return (
    <section className="dl-info">
      <h3>Client information</h3>
      <div className="dl-info-grid">
        {fields.map((field) => (
          <label
            key={field.key}
            className={`dl-field ${field.key === "propertyAddress" ? "span-2" : ""}`}
          >
            <span>{field.label}</span>
            <input
              type={field.type ?? "text"}
              value={info[field.key]}
              onChange={(event) => set(field.key, event.target.value)}
            />
          </label>
        ))}
        <div className="dl-field dl-goal">
          <span>Drying Goal (% WME)</span>
          <div>
            <input
              inputMode="decimal"
              value={info.goalMin}
              aria-label="Drying goal from (% WME)"
              onChange={(event) => set("goalMin", event.target.value)}
            />
            <em>to</em>
            <input
              inputMode="decimal"
              value={info.goalMax}
              aria-label="Drying goal to (% WME)"
              onChange={(event) => set("goalMax", event.target.value)}
            />
            <em>% WME</em>
          </div>
        </div>
      </div>
    </section>
  )
}
