import { useEffect, useState } from "react"
import { Save } from "lucide-react"
import { api, errorMessage } from "@/api/client"
import { Skeleton } from "@/components/ui/Skeleton"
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
  // Save stays off until the real values are in, so an early click can't blank them.
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)

  const load = () =>
    api.get<System>("/settings/system").then(
      (system) => {
        setForm(system)
        setFailed(false)
        setLoaded(true)
      },
      (error) => {
        setFailed(true)
        notify(errorMessage(error))
      },
    )

  useEffect(() => {
    void load()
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
      {!loaded && !failed && (
        <div className="system-form" aria-hidden="true">
          {[0, 1, 2, 3, 4].map((row) => (
            <label key={row}>
              <Skeleton width={110} height={10} />
              <Skeleton height={38} />
            </label>
          ))}
        </div>
      )}
      {loaded && (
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
      )}
      {failed && !loaded && (
        <p className="empty-note">
          System settings could not be loaded.{" "}
          <button className="link-button" onClick={() => void load()}>
            Try again
          </button>
        </p>
      )}
      <p className="settings-note">Email is used for password resets, signing links, estimates and dry log reports. SMS is not connected yet; schedule notifications appear in the app.</p>
      <button className="button primary" disabled={!loaded || saving || !form.companyName} onClick={save}>
        <Save size={15} /> {saving ? "Saving…" : "Save Settings"}
      </button>
    </>
  )
}
