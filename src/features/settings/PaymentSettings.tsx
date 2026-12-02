import { useState } from "react"
import { AlertTriangle, Check, Save } from "lucide-react"
import { SettingsTitle } from "@/features/settings/SettingsTitle"

export function PaymentSettings({
  onSave,
  notify,
}: {
  onSave: (percentages: number[]) => void
  notify: (message: string) => void
}) {
  const [values, setValues] = useState([33.3, 33.3, 33.4])
  const total = values.reduce((sum, value) => sum + value, 0)
  const valid = Math.abs(total - 100) < 0.001
  return (
    <>
      <SettingsTitle
        title="Subcontractor payment defaults"
        text="Configure the default three-tier distribution for contracts."
      />
      <div className={`payment-validation ${valid ? "valid" : "invalid"}`}>
        {valid ? <Check size={16} /> : <AlertTriangle size={16} />}
        <div>
          <strong>{total.toFixed(1)}% configured</strong>
          <span>
            {valid
              ? "Tier amounts will reconcile to 100%."
              : "Percentages must total exactly 100% before saving."}
          </span>
        </div>
      </div>
      <div className="default-tiers">
        {["Upfront", "Progress", "Completion"].map((label, index) => (
          <label key={label}>
            <span>Tier {index + 1}</span>
            <strong>{label}</strong>
            <div>
              <input
                type="number"
                step="0.1"
                value={values[index]}
                onChange={(event) =>
                  setValues(
                    values.map((value, valueIndex) =>
                      valueIndex === index ? Number(event.target.value) : value,
                    ),
                  )
                }
              />
              <em>%</em>
            </div>
          </label>
        ))}
      </div>
      <button
        className="button primary"
        disabled={!valid}
        onClick={() => {
          onSave(values)
          notify("Payment tier defaults saved and applied")
        }}
      >
        <Save size={15} /> Save Payment Defaults
      </button>
    </>
  )
}
