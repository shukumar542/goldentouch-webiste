import { useEffect, useState } from "react"
import { Save } from "lucide-react"
import { api, errorMessage } from "@/api/client"
import { SettingsTitle } from "@/features/settings/SettingsTitle"

type System = { companyName: string; primaryEmail: string; phone: string; currency: string; dateFormat: string }

/** Company profile, saved on the server (/settings/system). */
export function SystemSettings({
  notify,
}: {
  notify: (message: string) => void
}) {
  const [form, setForm] = useState<System>({ companyName: "", primaryEmail: "", phone: "", currency: "USD", dateFormat: "MMM D, YYYY" })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    api.get<System>("/settings/system").then(setForm, (error) => notify(errorMessage(error)))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const save = async () => {
    setSaving(true)
    try {
      setForm(await api.put<System>("/settings/system", form))
      notify("System settings saved")
    } catch (error) {
      notify(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }
  const set = (key: keyof System, value: string) => setForm((current) => ({ ...current, [key]: value }))

  return (
    <>
      <SettingsTitle
        title="System settings"
        text="Company identity and formatting."
      />
      <div className="system-form">
        <label>
          Company name
          <input value={form.companyName} onChange={(event) => set("companyName", event.target.value)} />
        </label>
        <label>
          Primary email
          <input type="email" value={form.primaryEmail} onChange={(event) => set("primaryEmail", event.target.value)} />
        </label>
        <label>
          Office phone
          <input value={form.phone ?? ""} onChange={(event) => set("phone", event.target.value)} placeholder="(404) 555-0100" />
        </label>
        <label>
          Date format
          <select value={form.dateFormat} onChange={(event) => set("dateFormat", event.target.value)}>
            <option>MMM D, YYYY</option>
            <option>MM/DD/YYYY</option>
            <option>YYYY-MM-DD</option>
          </select>
        </label>
        <label>
          Currency
          <select value={form.currency} onChange={(event) => set("currency", event.target.value)}>
            <option value="USD">USD — US Dollar</option>
          </select>
        </label>
      </div>
      <p className="settings-note">Email is used for password resets, signing links, estimates and dry log reports. SMS is not connected yet; schedule notifications appear in the app.</p>
      <button className="button primary" disabled={saving || !form.companyName} onClick={save}>
        <Save size={15} /> {saving ? "Saving…" : "Save Settings"}
      </button>
    </>
  )
}
