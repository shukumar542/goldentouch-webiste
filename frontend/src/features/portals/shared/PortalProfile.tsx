import { useState } from "react"
import { Check, KeyRound, LogOut, Pencil } from "lucide-react"
import { InfoRows } from "@/components/ui/InfoRows"
import { PortalHeading } from "@/features/portals/shared/PortalHeading"

export function PortalProfile({
  name,
  role,
  phone,
  email,
  onSwitchRole,
  onSavePhone,
  onChangePassword,
}: {
  name: string
  role: string
  phone: string
  email: string
  onSwitchRole: () => void
  /** Saves a new phone number; resolves to true on success. Without it the phone is read-only. */
  onSavePhone?: (phone: string) => Promise<boolean>
  /** Resolves to true when the password was changed. */
  onChangePassword: (current: string, next: string) => Promise<boolean>
}) {
  const [shownPhone, setShownPhone] = useState(phone)
  const [editingPhone, setEditingPhone] = useState(false)
  const [phoneDraft, setPhoneDraft] = useState(phone)
  const [passwordOpen, setPasswordOpen] = useState(false)
  const [passwords, setPasswords] = useState({ current: "", next: "", confirm: "" })
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  const savePhone = async () => {
    if (!onSavePhone) return
    setBusy(true)
    if (await onSavePhone(phoneDraft.trim())) {
      setShownPhone(phoneDraft.trim())
      setEditingPhone(false)
    }
    setBusy(false)
  }
  const savePassword = async () => {
    if (passwords.next.length < 8) return setError("The new password needs at least 8 characters.")
    if (passwords.next !== passwords.confirm) return setError("The new passwords do not match.")
    setError("")
    setBusy(true)
    if (await onChangePassword(passwords.current, passwords.next)) {
      setPasswords({ current: "", next: "", confirm: "" })
      setPasswordOpen(false)
    }
    setBusy(false)
  }

  return (
    <>
      <PortalHeading
        eyebrow="Account"
        title="Profile"
        description="Review your portal identity, update your phone and change your password."
      />
      <div className="portal-profile-card">
        <div className="portal-profile-avatar">
          {name
            .split(" ")
            .map((word) => word[0])
            .join("")
            .slice(0, 2)}
        </div>
        <h2>{name}</h2>
        <span>{role}</span>
        <InfoRows
          rows={[
            ["Phone", shownPhone || "Not added"],
            ["Email", email],
            ["Access level", `${role} portal`],
          ]}
        />
        {editingPhone && (
          <div className="profile-form">
            <label>
              Phone
              <input
                value={phoneDraft}
                onChange={(event) => setPhoneDraft(event.target.value)}
                placeholder="(404) 555-0100"
              />
            </label>
            <div className="profile-form-actions">
              <button className="button secondary" onClick={() => setEditingPhone(false)}>
                Cancel
              </button>
              <button className="button primary" disabled={busy} onClick={savePhone}>
                <Check size={15} /> Save phone
              </button>
            </div>
          </div>
        )}
        {passwordOpen && (
          <div className="profile-form">
            {error && <div className="form-alert">{error}</div>}
            <label>
              Current password
              <input
                type="password"
                autoComplete="current-password"
                value={passwords.current}
                onChange={(event) => setPasswords({ ...passwords, current: event.target.value })}
              />
            </label>
            <label>
              New password
              <input
                type="password"
                autoComplete="new-password"
                value={passwords.next}
                onChange={(event) => setPasswords({ ...passwords, next: event.target.value })}
              />
            </label>
            <label>
              Repeat new password
              <input
                type="password"
                autoComplete="new-password"
                value={passwords.confirm}
                onChange={(event) => setPasswords({ ...passwords, confirm: event.target.value })}
              />
            </label>
            <div className="profile-form-actions">
              <button className="button secondary" onClick={() => setPasswordOpen(false)}>
                Cancel
              </button>
              <button
                className="button primary"
                disabled={busy || !passwords.current || !passwords.next}
                onClick={savePassword}
              >
                <Check size={15} /> Change password
              </button>
            </div>
          </div>
        )}
        {!editingPhone && !passwordOpen && (
          <div className="profile-actions">
            {onSavePhone && (
              <button
                className="button secondary"
                onClick={() => {
                  setPhoneDraft(shownPhone)
                  setEditingPhone(true)
                }}
              >
                <Pencil size={15} /> Edit phone
              </button>
            )}
            <button className="button secondary" onClick={() => setPasswordOpen(true)}>
              <KeyRound size={15} /> Change password
            </button>
            <button className="button secondary" onClick={onSwitchRole}>
              <LogOut size={15} /> Sign out
            </button>
          </div>
        )}
      </div>
    </>
  )
}
