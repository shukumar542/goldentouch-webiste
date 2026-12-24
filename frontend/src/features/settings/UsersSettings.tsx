import { useEffect, useState } from "react"
import { Plus, X } from "lucide-react"
import { api, errorMessage } from "@/api/client"
import { toRole } from "@/api/adapters"
import type { ApiClient, ApiRole, ApiSubcontractor, ApiUser } from "@/api/types"
import { Skeleton } from "@/components/ui/Skeleton"
import { SettingsTitle } from "@/features/settings/SettingsTitle"

const ROLES: ApiRole[] = ["admin", "office_staff", "technician", "subcontractor", "client"]
const blank = { name: "", email: "", password: "", role: "technician" as ApiRole, clientId: "", subcontractorId: "" }

/** Admin user management (backend /users). Every role change signs that user out. */
export function UsersSettings({ notify }: { notify: (message: string) => void }) {
  const [users, setUsers] = useState<ApiUser[]>([])
  const [editing, setEditing] = useState<ApiUser | "new" | null>(null)
  const [form, setForm] = useState(blank)
  const [clients, setClients] = useState<ApiClient[]>([])
  const [subs, setSubs] = useState<ApiSubcontractor[]>([])
  const [saving, setSaving] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [loadFailed, setLoadFailed] = useState(false)

  const load = () =>
    api
      .all<ApiUser>("/users")
      .then((list) => {
        setUsers(list)
        setLoadFailed(false)
      })
      .catch((error) => {
        setLoadFailed(true)
        notify(errorMessage(error))
      })
      .finally(() => setLoaded(true))

  useEffect(() => {
    void load()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const open = (user: ApiUser | "new") => {
    setEditing(user)
    setForm(
      user === "new"
        ? blank
        : { name: user.name, email: user.email, password: "", role: user.role, clientId: user.client?.id ?? "", subcontractorId: user.subcontractor?.id ?? "" },
    )
    if (!clients.length) api.all<ApiClient>("/clients").then(setClients).catch(() => undefined)
    if (!subs.length) api.get<ApiSubcontractor[]>("/subcontractors").then(setSubs).catch(() => undefined)
  }

  const save = async () => {
    setSaving(true)
    const body = {
      name: form.name,
      email: form.email,
      role: form.role,
      ...(form.password && { password: form.password }),
      clientId: form.role === "client" ? form.clientId || null : null,
      subcontractorId: form.role === "subcontractor" ? form.subcontractorId || null : null,
    }
    try {
      if (editing === "new") await api.post("/users", body)
      else if (editing) await api.patch(`/users/${editing.id}`, body)
      notify(editing === "new" ? "User created" : "User updated")
      setEditing(null)
      await load()
    } catch (error) {
      notify(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  const toggleStatus = async (user: ApiUser) => {
    try {
      await api.patch(`/users/${user.id}`, { status: user.status === "active" ? "inactive" : "active" })
      notify(`${user.name} ${user.status === "active" ? "deactivated" : "activated"}`)
      await load()
    } catch (error) {
      notify(errorMessage(error))
    }
  }

  const set = (key: keyof typeof form, value: string) => setForm((current) => ({ ...current, [key]: value }))

  return (
    <>
      <SettingsTitle
        title="Users and role access"
        text="Who can sign in and what each person can see."
        action={
          <button className="button primary" onClick={() => open("new")}>
            <Plus size={15} /> Add User
          </button>
        }
      />
      {editing && (
        <div className="user-form">
          <div className="user-form-head">
            <strong>{editing === "new" ? "New user" : `Edit ${editing.name}`}</strong>
            <button className="icon-button" onClick={() => setEditing(null)} aria-label="Close">
              <X size={17} />
            </button>
          </div>
          <div className="form-grid">
            <label>
              Name
              <input value={form.name} onChange={(e) => set("name", e.target.value)} />
            </label>
            <label>
              Email
              <input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} />
            </label>
            <label>
              Role
              <select value={form.role} onChange={(e) => set("role", e.target.value)}>
                {ROLES.map((role) => (
                  <option key={role} value={role}>
                    {toRole(role)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {editing === "new" ? "Password" : "New password (optional)"}
              <input type="password" autoComplete="new-password" value={form.password} onChange={(e) => set("password", e.target.value)} placeholder="At least 8 characters" />
            </label>
            {form.role === "client" && (
              <label className="span-2">
                Client record
                <select value={form.clientId} onChange={(e) => set("clientId", e.target.value)}>
                  <option value="">Choose a client…</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} · {c.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {form.role === "subcontractor" && (
              <label className="span-2">
                Subcontractor company
                <select value={form.subcontractorId} onChange={(e) => set("subcontractorId", e.target.value)}>
                  <option value="">Choose a company…</option>
                  {subs.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.code} · {s.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
          <div className="user-form-actions">
            <button className="button secondary" onClick={() => setEditing(null)}>
              Cancel
            </button>
            <button className="button primary" disabled={saving || !form.name || !form.email || (editing === "new" && form.password.length < 8)} onClick={save}>
              {saving ? "Saving…" : "Save user"}
            </button>
          </div>
        </div>
      )}
      <div className="user-settings-list">
        {!loaded &&
          [0, 1, 2, 3].map((row) => (
            <div key={row} aria-hidden="true">
              <Skeleton width={36} height={36} radius={18} />
              <span>
                <Skeleton width={140} height={12} />
                <Skeleton width={220} height={10} />
              </span>
            </div>
          ))}
        {loaded && loadFailed && !users.length && (
          <p className="empty-note">
            Users could not be loaded.{" "}
            <button className="link-button" onClick={() => void load()}>
              Try again
            </button>
          </p>
        )}
        {users.map((user) => (
          <div key={user.id}>
            <div className="client-avatar">{user.initials}</div>
            <span>
              <strong>{user.name}</strong>
              <small>
                {toRole(user.role)} · {user.email}
              </small>
            </span>
            <em className={user.status === "active" ? "" : "inactive"}>{user.status === "active" ? "Active" : "Inactive"}</em>
            <button onClick={() => open(user)}>Edit access</button>
            <button onClick={() => toggleStatus(user)}>{user.status === "active" ? "Deactivate" : "Activate"}</button>
          </div>
        ))}
      </div>
    </>
  )
}
