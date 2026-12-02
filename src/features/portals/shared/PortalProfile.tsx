import { LogOut } from "lucide-react"
import { InfoRows } from "@/components/ui/InfoRows"
import { PortalHeading } from "@/features/portals/shared/PortalHeading"

export function PortalProfile({
  name,
  role,
  phone,
  email,
  onSwitchRole,
}: {
  name: string
  role: string
  phone: string
  email: string
  onSwitchRole: () => void
}) {
  return (
    <>
      <PortalHeading
        eyebrow="Account"
        title="Profile"
        description="Review your portal identity and authorized role."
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
            ["Phone", phone],
            ["Email", email],
            ["Access level", `${role} portal`],
          ]}
        />
        <button className="button secondary" onClick={onSwitchRole}>
          <LogOut size={15} /> Switch demo role
        </button>
      </div>
    </>
  )
}
