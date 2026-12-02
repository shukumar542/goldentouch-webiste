import { useState } from "react"
import { Save } from "lucide-react"
import { SettingsTitle } from "@/features/settings/SettingsTitle"

export function SystemSettings({
  notify,
}: {
  notify: (message: string) => void
}) {
  const [company, setCompany] = useState("Golden Touch Restoration Specialist")
  const [email, setEmail] = useState("projects@goldentouch.example.com")
  return (
    <>
      <SettingsTitle
        title="System settings"
        text="Company identity, formatting, and notification defaults."
      />
      <div className="system-form">
        <label>
          Company name
          <input
            value={company}
            onChange={(event) => setCompany(event.target.value)}
          />
        </label>
        <label>
          Primary email
          <input
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>
        <label>
          Date format
          <select defaultValue="MM/DD/YYYY">
            <option>MM/DD/YYYY</option>
            <option>YYYY-MM-DD</option>
          </select>
        </label>
        <label>
          Currency
          <select defaultValue="USD">
            <option>USD — US Dollar</option>
          </select>
        </label>
        <label className="checkbox-row">
          <input type="checkbox" defaultChecked /> Email schedule notifications
        </label>
        <label className="checkbox-row">
          <input type="checkbox" defaultChecked /> Email signature reminders
        </label>
      </div>
      <button
        className="button primary"
        onClick={() => notify("System settings saved in prototype")}
      >
        <Save size={15} /> Save Settings
      </button>
    </>
  )
}
