import type { ReactNode } from "react"
import {
  BriefcaseBusiness,
  Check,
  HardHat,
  ShieldCheck,
  User,
  Users,
  X,
} from "lucide-react"
import type { DemoRole } from "@/types/auth"

const roleCards: {
  role: DemoRole
  icon: ReactNode
  identity: string
  detail: string
  access: string
}[] = [
  {
    role: "Admin / Management",
    icon: <ShieldCheck size={21} />,
    identity: "Marcus Reed",
    detail: "Full internal workspace",
    access: "All modules, financials, and settings",
  },
  {
    role: "Office Staff / Project Manager",
    icon: <BriefcaseBusiness size={21} />,
    identity: "Elena Torres",
    detail: "Operations workspace",
    access: "Jobs, claims, estimates, schedules, and reports",
  },
  {
    role: "Technician / Field Team",
    icon: <HardHat size={21} />,
    identity: "Jamie Foster",
    detail: "Mobile field workspace",
    access: "Assigned jobs, schedule, photos, and progress",
  },
  {
    role: "Subcontractor",
    icon: <Users size={21} />,
    identity: "Peak Roofing",
    detail: "Restricted partner portal",
    access: "Assigned work, contract tiers, and progress",
  },
  {
    role: "Client / Property Owner",
    icon: <User size={21} />,
    identity: "Sarah Mitchell",
    detail: "Secure document portal",
    access: "Own project documents and signature requests",
  },
]

export function RoleChooser({
  current,
  onChoose,
  onClose,
}: {
  current: DemoRole
  onChoose: (role: DemoRole) => void
  onClose: () => void
}) {
  return (
    <div className="modal-layer role-layer">
      <button
        className="modal-scrim"
        aria-label="Close role selector"
        onClick={onClose}
      />
      <div className="role-chooser">
        <div className="role-chooser-head">
          <div>
            <span className="eyebrow">Demo access</span>
            <h2>Preview a role experience</h2>
            <p>
              Each role sees only its authorized navigation, records, and
              actions.
            </p>
          </div>
          <button className="icon-button" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <div className="role-grid">
          {roleCards.map((card) => (
            <button
              className={current === card.role ? "active" : ""}
              key={card.role}
              onClick={() => onChoose(card.role)}
            >
              <div className="role-card-icon">{card.icon}</div>
              <div>
                <strong>{card.role}</strong>
                <span>
                  {card.identity} · {card.detail}
                </span>
                <small>{card.access}</small>
              </div>
              {current === card.role && <Check size={17} />}
            </button>
          ))}
        </div>
        <div className="role-note">
          <ShieldCheck size={16} />
          Role switching is a prototype convenience. Production access control
          requires authenticated backend authorization.
        </div>
      </div>
    </div>
  )
}
