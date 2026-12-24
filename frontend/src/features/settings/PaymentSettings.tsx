import { useEffect, useState } from "react"
import { AlertTriangle, Check, Save } from "lucide-react"
import { api, errorMessage } from "@/api/client"
import { Skeleton } from "@/components/ui/Skeleton"
import { SettingsTitle } from "@/features/settings/SettingsTitle"

export function PaymentSettings({
  onSave,
  notify,
}: {
  onSave: (percentages: number[]) => Promise<void> | void
  notify: (message: string) => void
}) {
  const [values, setValues] = useState([33.3, 33.3, 33.4])
  // Show the saved split, not a fixed one; Save waits until it has loaded.
  const [loaded, setLoaded] = useState(false)
  const [saving, setSaving] = useState(false)
  useEffect(() => {
    api
      .get<{ percentages: number[] }>("/settings/payment-defaults")
      .then(({ percentages }) => {
        if (percentages?.length === 3) setValues(percentages.map(Number))
        setLoaded(true)
      })
      .catch((error) => notify(errorMessage(error)))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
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
      {!loaded && (
        <div className="default-tiers" aria-hidden="true">
          {[0, 1, 2].map((row) => (
            <label key={row}>
              <Skeleton width={50} height={10} />
              <Skeleton width={90} height={14} />
              <Skeleton height={38} />
            </label>
          ))}
        </div>
      )}
      {loaded && (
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
      )}
      <p className="settings-note">
        Saving also updates the tier percentages of every current subcontractor.
      </p>
      <button
        className="button primary"
        disabled={!loaded || !valid || saving}
        onClick={async () => {
          setSaving(true)
          try {
            await onSave(values)
          } finally {
            setSaving(false)
          }
        }}
      >
        <Save size={15} /> {saving ? "Saving…" : "Save Payment Defaults"}
      </button>
    </>
  )
}
