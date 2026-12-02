import { Plus } from "lucide-react"
import { SettingsTitle } from "@/features/settings/SettingsTitle"

export function UsersSettings({
  notify,
}: {
  notify: (message: string) => void
}) {
  const users = [
    ["Marcus Reed", "Admin / Management", "Active", "MR"],
    ["Elena Torres", "Office Staff / Project Manager", "Active", "ET"],
    ["Jamie Foster", "Technician / Field Team", "Active", "JF"],
    ["Darius Cole", "Technician / Field Team", "Active", "DC"],
  ]
  return (
    <>
      <SettingsTitle
        title="Users and role access"
        text="Prototype account status and role assignments."
        action={
          <button
            className="button primary"
            onClick={() => notify("Create-user form opened in prototype")}
          >
            <Plus size={15} /> Add User
          </button>
        }
      />
      <div className="user-settings-list">
        {users.map(([name, role, status, initials]) => (
          <div key={name}>
            <div className="client-avatar">{initials}</div>
            <span>
              <strong>{name}</strong>
              <small>{role}</small>
            </span>
            <em>{status}</em>
            <button onClick={() => notify(`${name} access editor opened`)}>
              Edit access
            </button>
          </div>
        ))}
      </div>
      <div className="prototype-notice">
        Role changes in this prototype affect the demo selector. Production
        enforcement requires authenticated backend authorization.
      </div>
    </>
  )
}
