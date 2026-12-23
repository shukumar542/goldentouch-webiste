import { MoreHorizontal, ShieldCheck, X } from "lucide-react"
import { BrandLogo } from "@/components/ui/BrandLogo"
import { canSeeNavItem, navItems } from "@/components/layout/navigation"
import type { DemoRole } from "@/types/auth"

export function Sidebar({
  role,
  userName,
  userInitials,
  active,
  open,
  onRole,
  onClose,
  onSelect,
  awaitingSignature,
  connectionProblem,
}: {
  role: DemoRole
  /** Documents sent and not yet signed, shown next to Document Vault. */
  awaitingSignature: number
  /** The last data load failed. */
  connectionProblem: boolean
  userName: string
  userInitials: string
  active: string
  open: boolean
  onRole: () => void
  onClose: () => void
  onSelect: (value: string) => void
}) {
  return (
    <>
      {open && (
        <button
          className="sidebar-scrim"
          aria-label="Close navigation"
          onClick={onClose}
        />
      )}
      <aside className={`sidebar ${open ? "open" : ""}`}>
        <div className="brand">
          <BrandLogo className="brand-logo-sidebar" />
          <div>
            <strong>Golden Touch</strong>
            <span>Restoration Specialist</span>
          </div>
          <button className="icon-button sidebar-close" onClick={onClose}>
            <X size={19} />
          </button>
        </div>
        <nav>
          <span className="nav-label">Workspace</span>
          {navItems
            .filter((item) => canSeeNavItem(item, role))
            .map(({ label, icon: Icon, children = [] }) => (
              <div key={label}>
                <button
                  className={active === label ? "active" : ""}
                  onClick={() => onSelect(label)}
                >
                  <Icon size={18} />
                  <span>{label}</span>
                  {label === "Document Vault & E-Sign" && awaitingSignature > 0 && (
                    <em title="Documents waiting for a signature">{awaitingSignature}</em>
                  )}
                </button>
                {children
                  .filter((child) => canSeeNavItem(child, role))
                  .map(({ label: childLabel, icon: ChildIcon }) => (
                    <button
                      key={childLabel}
                      className={`nav-child ${active === childLabel ? "active" : ""}`}
                      onClick={() => onSelect(childLabel)}
                    >
                      <ChildIcon size={15} />
                      <span>{childLabel}</span>
                    </button>
                  ))}
              </div>
            ))}
        </nav>
        <div className="sidebar-help">
          <div className="help-icon">
            <ShieldCheck size={18} />
          </div>
          <strong>{connectionProblem ? "Connection problem" : "Connected"}</strong>
          <span>
            {connectionProblem
              ? "Some data could not be loaded. Reload the page to try again."
              : "Changes are saved to the server automatically."}
          </span>
          <button onClick={onRole}>Sign out</button>
        </div>
        <div className="sidebar-user">
          <div className="avatar">
            {userInitials}
          </div>
          <div>
            <strong>
              {userName}
            </strong>
            <span>{role}</span>
          </div>
          <MoreHorizontal size={18} />
        </div>
      </aside>
    </>
  )
}
